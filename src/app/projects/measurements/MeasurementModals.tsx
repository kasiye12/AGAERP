"use client";

import React, { useState, useTransition } from "react";
import {
  X,
  Plus,
  AlertTriangle,
  Building2,
  ClipboardCheck,
  CheckCircle2,
  Calendar,
  FileText,
  Layers,
  Scale,
  Award,
  Printer,
  TrendingUp,
  Clock,
  Trash2,
  ShieldCheck,
  Check,
  MapPin,
  Calculator,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { DocumentSecuritySeal } from "@/components/common/DocumentSecuritySeal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createSiteMeasurementSheet,
  updateMeasurementStatus,
  deleteSiteMeasurementSheet,
} from "./actions";

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

export interface SubcontractorOption {
  id: string;
  name: string;
  trade: string;
  projectId: string;
}

interface TakeOffRow {
  id: string;
  locationStation: string;
  description: string;
  numberOfUnits: number;
  lengthM: number;
  widthM: number;
  heightDepthM: number;
  deductionQuantity: number;
  computedQuantity: number;
  unit: string;
  remarks: string;
}

// -------------------------------------------------------------
// 1. REGISTER NEW JOINT MEASUREMENT SHEET MODAL
// -------------------------------------------------------------
export function NewMeasurementSheetModal({
  isOpen,
  onClose,
  projects,
  subcontractors,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectOption[];
  subcontractors: SubcontractorOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || "");
  const [unitOfMeasure, setUnitOfMeasure] = useState<string>("m³");
  const [contractRate, setContractRate] = useState<number>(0);

  // Take-off dynamic rows
  const [rows, setRows] = useState<TakeOffRow[]>([
    {
      id: "row-1",
      locationStation: "",
      description: "",
      numberOfUnits: 1,
      lengthM: 0,
      widthM: 0,
      heightDepthM: 0,
      deductionQuantity: 0,
      computedQuantity: 0,
      unit: "m³",
      remarks: "",
    },
  ]);

  if (!isOpen) return null;

  const filteredSubs = subcontractors.filter((s) => s.projectId === selectedProjectId);

  const calculateRowQuantity = (row: TakeOffRow, uom: string) => {
    const no = Number(row.numberOfUnits) || 1;
    const l = Number(row.lengthM) || 0;
    const w = Number(row.widthM) || 0;
    const h = Number(row.heightDepthM) || 0;
    const ded = Number(row.deductionQuantity) || 0;

    let qty = 0;
    if (uom === "m³") {
      qty = no * l * w * h - ded;
    } else if (uom === "m²") {
      qty = no * l * (w || 1) - ded;
    } else if (uom === "m") {
      qty = no * l - ded;
    } else {
      qty = no * (l || 1) - ded;
    }
    return Math.max(0, Math.round(qty * 100) / 100);
  };

  const handleRowChange = (id: string, field: keyof TakeOffRow, val: any) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const updated = { ...r, [field]: val };
        updated.computedQuantity = calculateRowQuantity(updated, unitOfMeasure);
        return updated;
      })
    );
  };

  const addRow = () => {
    const newId = `row-${Date.now()}`;
    setRows((prev) => [
      ...prev,
      {
        id: newId,
        locationStation: "",
        description: "",
        numberOfUnits: 1,
        lengthM: 0,
        widthM: 0,
        heightDepthM: 0,
        deductionQuantity: 0,
        computedQuantity: 0,
        unit: unitOfMeasure,
        remarks: "",
      },
    ]);
  };

  const removeRow = (id: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const totalCalculatedQuantity = rows.reduce(
    (acc, r) => acc + (Number(r.computedQuantity) || 0),
    0
  );
  const totalValuation = Math.round(totalCalculatedQuantity * contractRate * 100) / 100;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("unitOfMeasure", unitOfMeasure);
    formData.append("totalMeasuredQuantity", totalCalculatedQuantity.toString());
    formData.append("itemsJson", JSON.stringify(rows));

    startTransition(async () => {
      const res = await createSiteMeasurementSheet(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to create measurement sheet.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 border border-blue-200 dark:border-blue-800">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                New Joint Site Measurement Sheet (Model MS-01)
              </h3>
              <p className="text-xs text-slate-500">
                Form OF/TNT/CON/035 • የጋራ ልኬት እና የስራ አፈፃፀም ማረጋገጫ ሰነድ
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

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* Row 1: Project & Subcontractor */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project *
              </label>
              <select
                name="projectId"
                required
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subcontractor (Optional / Direct Force Account)
              </label>
              <select
                name="subcontractorId"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">-- Direct TNT Force Account --</option>
                {filteredSubs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.trade})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Dates & Chainage */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Measurement Date *
              </label>
              <input
                type="date"
                name="date"
                required
                defaultValue={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
              </input>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Date (Ethiopian Calendar)
              </label>
              <input
                type="text"
                name="dateEth"
                placeholder="e.g. መስከረም 27, 2018"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Chainage / Stationing *
              </label>
              <input
                type="text"
                name="chainageStation"
                required
                placeholder="e.g. Km 14+250 - Km 14+750"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {/* Row 3: Structure Element & BOQ Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Structure Element / Activity *
              </label>
              <input
                type="text"
                name="structureElement"
                required
                placeholder="e.g. Roadbed Cut to Spoil / Pier Stem Casting"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                BOQ Item Reference *
              </label>
              <input
                type="text"
                name="boqItemRef"
                required
                placeholder="e.g. Item 2.01(b) / Item 5.02"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Unit of Measure *
              </label>
              <select
                value={unitOfMeasure}
                onChange={(e) => {
                  setUnitOfMeasure(e.target.value);
                  setRows((prev) =>
                    prev.map((r) => ({
                      ...r,
                      unit: e.target.value,
                      computedQuantity: calculateRowQuantity(r, e.target.value),
                    }))
                  );
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
              >
                <option value="m³">m³ (Cubic Meters)</option>
                <option value="m²">m² (Square Meters)</option>
                <option value="m">m (Linear Meters)</option>
                <option value="ton">ton (Metric Tons)</option>
                <option value="kg">kg (Kilograms)</option>
                <option value="Nr">Nr (Number / Pcs)</option>
                <option value="LS">LS (Lump Sum)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              BOQ Technical Description *
            </label>
            <input
              type="text"
              name="itemDescription"
              required
              placeholder="e.g. Excavation in common material to spoil within 5km freehaul as per specification section 2100"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {/* Row 4: Applied Contract Rate & Initial Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Contract Unit Rate (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="contractRate"
                value={contractRate || ""}
                onChange={(e) => setContractRate(parseFloat(e.target.value) || 0)}
                placeholder="e.g. 245.00"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Verification Status
              </label>
              <select
                name="status"
                defaultValue="JOINT_VERIFICATION"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                <option value="JOINT_VERIFICATION">JOINT VERIFICATION (In Progress)</option>
                <option value="CONSULTANT_APPROVED">CONSULTANT APPROVED (Jointly Signed)</option>
                <option value="INCORPORATED_IN_IPC">INCORPORATED IN IPC (Certified)</option>
                <option value="DRAFT">DRAFT</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                IPC Reference (If Certified)
              </label>
              <input
                type="text"
                name="ipcRef"
                placeholder="e.g. IPC-008"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {/* TAKE-OFF DETAILED ITEMS MATRIX */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>Take-Off Cross-Section Dimensions Breakdown</span>
                </h4>
                <p className="text-[10px] text-slate-500">
                  L x W x H dimension calculation with deduction deductions
                </p>
              </div>
              <button
                type="button"
                onClick={addRow}
                className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 text-[11px] font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Cross-Section
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-bold text-[9px]">
                  <tr>
                    <th className="px-2 py-2">Station / Location</th>
                    <th className="px-2 py-2">Part Description</th>
                    <th className="px-2 py-2 text-center">No.</th>
                    <th className="px-2 py-2 text-right">Length (m)</th>
                    <th className="px-2 py-2 text-right">Width (m)</th>
                    <th className="px-2 py-2 text-right">Height (m)</th>
                    <th className="px-2 py-2 text-right">Deduction</th>
                    <th className="px-2 py-2 text-right">Computed Qty</th>
                    <th className="px-2 py-2 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {rows.map((r, idx) => (
                    <tr key={r.id}>
                      <td className="p-1">
                        <input
                          type="text"
                          value={r.locationStation}
                          onChange={(e) => handleRowChange(r.id, "locationStation", e.target.value)}
                          placeholder="e.g. Km 14+250"
                          className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[10px]"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="text"
                          value={r.description}
                          onChange={(e) => handleRowChange(r.id, "description", e.target.value)}
                          placeholder="e.g. Hillside cut"
                          className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px]"
                        />
                      </td>
                      <td className="p-1 w-12 text-center">
                        <input
                          type="number"
                          step="0.1"
                          value={r.numberOfUnits}
                          onChange={(e) => handleRowChange(r.id, "numberOfUnits", parseFloat(e.target.value) || 1)}
                          className="w-full text-center px-1 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px]"
                        />
                      </td>
                      <td className="p-1 w-16">
                        <input
                          type="number"
                          step="0.01"
                          value={r.lengthM || ""}
                          onChange={(e) => handleRowChange(r.id, "lengthM", parseFloat(e.target.value) || 0)}
                          placeholder="L"
                          className="w-full text-right px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px]"
                        />
                      </td>
                      <td className="p-1 w-16">
                        <input
                          type="number"
                          step="0.01"
                          value={r.widthM || ""}
                          onChange={(e) => handleRowChange(r.id, "widthM", parseFloat(e.target.value) || 0)}
                          placeholder="W"
                          className="w-full text-right px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px]"
                        />
                      </td>
                      <td className="p-1 w-16">
                        <input
                          type="number"
                          step="0.01"
                          value={r.heightDepthM || ""}
                          onChange={(e) => handleRowChange(r.id, "heightDepthM", parseFloat(e.target.value) || 0)}
                          placeholder="H"
                          className="w-full text-right px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px]"
                        />
                      </td>
                      <td className="p-1 w-16">
                        <input
                          type="number"
                          step="0.01"
                          value={r.deductionQuantity || ""}
                          onChange={(e) => handleRowChange(r.id, "deductionQuantity", parseFloat(e.target.value) || 0)}
                          placeholder="Ded"
                          className="w-full text-right px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] text-red-600"
                        />
                      </td>
                      <td className="p-1 w-20 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {r.computedQuantity} {unitOfMeasure}
                      </td>
                      <td className="p-1 w-10 text-center">
                        <button
                          type="button"
                          onClick={() => removeRow(r.id)}
                          disabled={rows.length <= 1}
                          className="p-1 rounded text-slate-400 hover:text-red-600 disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Total Recap Banner */}
            <div className="mt-3 p-3 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[11px] text-blue-700 dark:text-blue-300 font-semibold">
                  Total Certified Executed Quantity:
                </span>
                <span className="ml-2 font-mono font-black text-sm text-slate-900 dark:text-white">
                  {totalCalculatedQuantity.toLocaleString()} {unitOfMeasure}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-blue-700 dark:text-blue-300 font-semibold">
                  Computed Executed Valuation:
                </span>
                <span className="ml-2 font-mono font-black text-sm text-emerald-600 dark:text-emerald-400">
                  {totalValuation.toLocaleString()} ETB
                </span>
              </div>
            </div>
          </div>

          {/* Tri-Partite Endorsement Names */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Contractor Site QS
              </label>
              <input
                type="text"
                name="contractorQuantitySurveyor"
                defaultValue="Eng. Dawit Tadesse (Lead Site QS)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Consultant Resident Engineer
              </label>
              <input
                type="text"
                name="consultantEngineerName"
                placeholder="e.g. Eng. Fikru Haile"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Consultant Engineering Firm
              </label>
              <input
                type="text"
                name="consultantFirm"
                placeholder="e.g. Associated Engineering Consultants (AEC)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              General Remarks / Notes
            </label>
            <input
              type="text"
              name="remarks"
              placeholder="e.g. Cross-sections verified with total station survey coordinates; tested under QC-01."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
            >
              {isPending ? "Generating Sheet..." : "Save Joint Measurement Sheet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. UPDATE MEASUREMENT STATUS / CERTIFY MODAL
// -------------------------------------------------------------
export function UpdateMeasurementStatusModal({
  isOpen,
  onClose,
  sheet,
}: {
  isOpen: boolean;
  onClose: () => void;
  sheet: any;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>(sheet?.status || "CONSULTANT_APPROVED");

  if (!isOpen || !sheet) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("id", sheet.id);

    startTransition(async () => {
      const res = await updateMeasurementStatus(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update measurement status.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-emerald-600 border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Certify & Endorse Joint Measurement
              </h3>
              <p className="text-xs text-slate-500">
                Sheet Ref: <span className="font-mono font-bold text-blue-600">{sheet.sheetNo}</span>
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

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1">
            <div className="font-bold text-slate-900 dark:text-white">
              {sheet.structureElement} • {sheet.boqItemRef}
            </div>
            <div className="text-slate-600 dark:text-slate-400">
              Station: {sheet.chainageStation}
            </div>
            <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-1">
              {Number(sheet.totalMeasuredQuantity).toLocaleString()} {sheet.unitOfMeasure} @ {sheet.contractRate} ETB = {Number(sheet.totalValuationEtb).toLocaleString()} ETB
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Status *
            </label>
            <select
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
            >
              <option value="CONSULTANT_APPROVED">CONSULTANT APPROVED (Jointly Signed)</option>
              <option value="INCORPORATED_IN_IPC">INCORPORATED IN IPC (Certified for Payment)</option>
              <option value="JOINT_VERIFICATION">JOINT VERIFICATION (Pending Inspection)</option>
              <option value="REJECTED">REJECTED (Requires Re-survey)</option>
            </select>
          </div>

          {status === "INCORPORATED_IN_IPC" && (
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Interim Payment Certificate (IPC) Reference *
              </label>
              <input
                type="text"
                name="ipcRef"
                required
                defaultValue={sheet.ipcRef || "IPC-009"}
                placeholder="e.g. IPC-009"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
              />
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Consultant Engineer Endorsement
            </label>
            <input
              type="text"
              name="consultantEngineerName"
              defaultValue={sheet.consultantEngineerName || ""}
              placeholder="e.g. Eng. Fikru Haile (Resident Consultant)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Endorsement Remarks
            </label>
            <textarea
              name="remarks"
              rows={2}
              defaultValue={sheet.remarks || ""}
              placeholder="e.g. Measurements cross-checked against as-built levels."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
            >
              {isPending ? "Updating..." : "Confirm Status Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. OFFICIAL JOINT SITE MEASUREMENT SHEET PRINT MODAL (FORM MODEL MS-01)
// -------------------------------------------------------------
export function OfficialMeasurementPrintModal({
  isOpen,
  onClose,
  sheet,
}: {
  isOpen: boolean;
  onClose: () => void;
  sheet: any;
}) {
  if (!isOpen || !sheet) return null;

  const handlePrint = () => {
    window.print();
  };

  const items = sheet.items || [];
  const totalQty = Number(sheet.totalMeasuredQuantity || 0);
  const rate = Number(sheet.contractRate || 0);
  const totalValuation = Number(sheet.totalValuationEtb || 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-300 my-6 overflow-hidden">
        {/* Modal Controls (Hidden during print) */}
        <div className="print:hidden flex items-center justify-between p-4 bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-blue-400" />
            <h3 className="font-bold text-sm">
              Print Official Form Model MS-01 (OF/TNT/CON/035)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-4 h-4" /> Print Document
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* PRINTABLE DOCUMENT BODY */}
        <div className="p-8 bg-white text-slate-900 font-sans print:p-0 print:m-0">
          {/* Header Bounded Box */}
          <div className="border-2 border-slate-900 rounded-lg p-4 mb-4">
            <div className="grid grid-cols-12 items-center gap-4">
              <div className="col-span-3 flex flex-col items-center justify-center border-r-2 border-slate-900 pr-3">
                <CompanyLogo size={64} className="h-16 w-auto object-contain" />
                <span className="text-[10px] font-black tracking-widest text-slate-800 mt-1 uppercase">
                  TNT CONSTRUCTION
                </span>
              </div>

              <div className="col-span-6 text-center px-2">
                <div className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ
                </div>
                <div className="text-xs font-bold text-slate-700 uppercase">
                  TNT Construction & Trading
                </div>
                <div className="text-xs font-black text-slate-900 uppercase mt-1 border-y border-slate-900 py-0.5">
                  የጋራ ልኬት እና የስራ አፈፃፀም ማረጋገጫ ሰነድ
                </div>
                <div className="text-[11px] font-bold text-slate-800 uppercase tracking-tight">
                  JOINT SITE MEASUREMENT & TAKE-OFF SHEET
                </div>
              </div>

              <div className="col-span-3 border-l-2 border-slate-900 pl-3 text-[10px] space-y-1">
                <div>
                  <span className="font-bold">Form Code:</span> MODEL MS-01
                </div>
                <div>
                  <span className="font-bold">Doc Ref:</span> {sheet.docRef || "OF/TNT/CON/035"}
                </div>
                <div>
                  <span className="font-bold">Issue No:</span> {sheet.issueNo || "02 • 2026"}
                </div>
                <div>
                  <span className="font-bold">Sheet No:</span>{" "}
                  <span className="font-mono font-bold text-blue-700">{sheet.sheetNo}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Project & Activity Metadata Banner */}
          <div className="border border-slate-900 rounded-lg p-3 mb-4 text-[11px] grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/50">
            <div>
              <span className="text-slate-500 block">Project Name:</span>
              <span className="font-bold text-slate-900">
                {sheet.project?.name || "Corridor Development Project"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Project Code:</span>
              <span className="font-mono font-bold text-slate-900">
                {sheet.project?.code || "TNT-AACD"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Chainage / Station:</span>
              <span className="font-mono font-bold text-slate-900">
                {sheet.chainageStation}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Date & Eth Date:</span>
              <span className="font-bold text-slate-900">
                {formatDeterministicDate(sheet.date)}{" "}
                {sheet.dateEth && `(${sheet.dateEth})`}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block">Structure Element:</span>
              <span className="font-bold text-slate-900">
                {sheet.structureElement}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">BOQ Item Reference:</span>
              <span className="font-mono font-bold text-blue-800">
                {sheet.boqItemRef}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Subcontractor:</span>
              <span className="font-semibold text-slate-900">
                {sheet.subcontractor?.name || "Direct Force Account"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">IPC Status:</span>
              <span className="font-mono font-bold text-emerald-700">
                {sheet.ipcRef ? `Incorporated in ${sheet.ipcRef}` : sheet.status.replace("_", " ")}
              </span>
            </div>
          </div>

          {/* BOQ Description */}
          <div className="mb-4 p-2.5 bg-slate-100/60 rounded border border-slate-300 text-xs">
            <span className="font-bold text-slate-700">BOQ Item Specification: </span>
            <span className="text-slate-900">{sheet.itemDescription}</span>
          </div>

          {/* Take-Off Detailed Calculation Table */}
          <div className="mb-4">
            <div className="font-bold text-xs uppercase tracking-wider text-slate-800 mb-1 flex items-center justify-between">
              <span>Detailed Cross-Section Take-Off Computations</span>
              <span className="font-normal text-[10px] text-slate-500">
                Unit of Measurement: {sheet.unitOfMeasure}
              </span>
            </div>
            <table className="w-full border-collapse border border-slate-900 text-[10px]">
              <thead className="bg-slate-200 text-slate-900 font-bold uppercase">
                <tr>
                  <th className="border border-slate-900 p-1.5 text-center w-8">S/N</th>
                  <th className="border border-slate-900 p-1.5 text-left">Location / Station</th>
                  <th className="border border-slate-900 p-1.5 text-left">Cross-Section Part Description</th>
                  <th className="border border-slate-900 p-1.5 text-center w-12">Times</th>
                  <th className="border border-slate-900 p-1.5 text-right w-16">Length (m)</th>
                  <th className="border border-slate-900 p-1.5 text-right w-16">Width (m)</th>
                  <th className="border border-slate-900 p-1.5 text-right w-16">Height (m)</th>
                  <th className="border border-slate-900 p-1.5 text-right w-16">Deduction</th>
                  <th className="border border-slate-900 p-1.5 text-right w-24">Computed Qty</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="border border-slate-900 p-3 text-center text-slate-500">
                      Direct bulk measurement without cross-sectional subdivision.
                    </td>
                  </tr>
                ) : (
                  items.map((it: any, i: number) => (
                    <tr key={it.id || i} className="hover:bg-slate-50">
                      <td className="border border-slate-900 p-1.5 text-center font-mono">{i + 1}</td>
                      <td className="border border-slate-900 p-1.5 font-mono">{it.locationStation}</td>
                      <td className="border border-slate-900 p-1.5">
                        {it.description}
                        {it.remarks && (
                          <span className="text-[9px] text-slate-500 italic block">{it.remarks}</span>
                        )}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-center font-mono">{Number(it.numberOfUnits || 1)}</td>
                      <td className="border border-slate-900 p-1.5 text-right font-mono">
                        {Number(it.lengthM || 0).toFixed(2)}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-right font-mono">
                        {Number(it.widthM || 0).toFixed(2)}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-right font-mono">
                        {Number(it.heightDepthM || 0).toFixed(2)}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-right font-mono text-red-600">
                        {Number(it.deductionQuantity || 0) > 0 ? `-${Number(it.deductionQuantity).toFixed(2)}` : "-"}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-right font-mono font-bold">
                        {Number(it.computedQuantity || 0).toLocaleString()} {it.unit || sheet.unitOfMeasure}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-slate-100 font-bold">
                <tr>
                  <td colSpan={8} className="border border-slate-900 p-2 text-right uppercase">
                    Total Executed & Certified Quantity:
                  </td>
                  <td className="border border-slate-900 p-2 text-right font-mono text-sm font-black text-blue-900">
                    {totalQty.toLocaleString()} {sheet.unitOfMeasure}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Financial Recapitulation Box & Seal */}
          <div className="grid grid-cols-12 gap-4 mb-6">
            <div className="col-span-8 border border-slate-900 rounded-lg p-3 bg-slate-50 text-[11px] space-y-1.5">
              <div className="font-bold uppercase text-slate-800 border-b border-slate-300 pb-1">
                Financial Valuation Recapitulation (ETB)
              </div>
              <div className="flex justify-between">
                <span>Total Jointly Measured Quantity:</span>
                <span className="font-mono font-bold">{totalQty.toLocaleString()} {sheet.unitOfMeasure}</span>
              </div>
              <div className="flex justify-between">
                <span>Contract BOQ Unit Rate:</span>
                <span className="font-mono font-bold">{rate.toLocaleString()} ETB / {sheet.unitOfMeasure}</span>
              </div>
              <div className="flex justify-between text-xs pt-1 border-t border-slate-300 font-bold">
                <span className="text-slate-900">Total Certified Amount (Excl. VAT):</span>
                <span className="font-mono font-black text-emerald-800">
                  {totalValuation.toLocaleString()} ETB
                </span>
              </div>
              {sheet.remarks && (
                <div className="text-[10px] text-slate-600 italic pt-1">
                  Note: "{sheet.remarks}"
                </div>
              )}
            </div>

            {/* Circular Verification Seal */}
            <div className="col-span-4 flex items-center justify-center">
              <div className="relative w-28 h-28 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-28 h-28 text-blue-800 stroke-current fill-none">
                  <circle cx="50" cy="50" r="46" strokeWidth="2" strokeDasharray="3 2" />
                  <circle cx="50" cy="50" r="42" strokeWidth="1.5" />
                  <path id="circleText" d="M 50 8 A 42 42 0 1 1 49.9 8" fill="none" />
                  <text className="text-[6.5px] uppercase font-bold tracking-widest fill-blue-900">
                    <textPath href="#circleText" startOffset="50%" textAnchor="middle">
                      ★ TNT QUANTITY SURVEYING ★ JOINT MEASUREMENT
                    </textPath>
                  </text>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[9px] font-black text-blue-900 uppercase">MODEL MS-01</span>
                  <span className="text-[7.5px] font-bold text-slate-700">OF/TNT/CON/035</span>
                  <span className="text-[7px] font-mono text-emerald-700 mt-0.5">VERIFIED</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tri-Partite Joint Measurement Sign-Off Matrix */}
          <div className="border border-slate-900 rounded-lg p-3 text-[10px]">
            <div className="font-bold uppercase tracking-wider text-slate-800 mb-2 border-b border-slate-300 pb-1">
              Tri-Partite Joint Verification & Certification Sign-Off Matrix
            </div>
            <div className="grid grid-cols-3 gap-4 text-center">
              {/* Party 1: Contractor QS */}
              <div className="space-y-6">
                <div>
                  <div className="font-bold text-slate-900">Contractor Site QS</div>
                  <div className="text-slate-600">{sheet.contractorQuantitySurveyor || "Lead Site Quantity Surveyor"}</div>
                  <div className="text-slate-500 font-semibold">TNT Construction & Trading</div>
                </div>
                <div className="border-t border-slate-400 pt-1 text-slate-500">
                  Signature & Date
                </div>
              </div>

              {/* Party 2: Consultant Engineer */}
              <div className="space-y-6 border-x border-slate-300 px-2">
                <div>
                  <div className="font-bold text-slate-900">Supervising Consultant Engineer</div>
                  <div className="text-slate-600">{sheet.consultantEngineerName || "Resident Measurement Engineer"}</div>
                  <div className="text-slate-500 font-semibold">{sheet.consultantFirm || "Supervising Engineering Unit"}</div>
                </div>
                <div className="border-t border-slate-400 pt-1 text-slate-500">
                  Signature & Seal / Date
                </div>
              </div>

              {/* Party 3: Subcontractor or PM */}
              <div className="space-y-6">
                <div>
                  <div className="font-bold text-slate-900">
                    {sheet.subcontractor ? "Subcontractor Authorized Rep" : "TNT Project Manager"}
                  </div>
                  <div className="text-slate-600">
                    {sheet.subcontractorRepresentative || sheet.projectManager || "Project Manager"}
                  </div>
                  <div className="text-slate-500 font-semibold">
                    {sheet.subcontractor?.name || "TNT Executive Management"}
                  </div>
                </div>
                <div className="border-t border-slate-400 pt-1 text-slate-500">
                  Signature & Date
                </div>
              </div>
            </div>
          </div>

          {/* Digital Security Validation Seal & Audit QR */}
          <div className="mt-4">
            <DocumentSecuritySeal
              documentRef={sheet.sheetNo}
              documentType="FORM MODEL MS-01 (OF/TNT/CON/035)"
              issueDate={sheet.date}
              securityHash={sheet.securityHash}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. DELETE MEASUREMENT SHEET MODAL
// -------------------------------------------------------------
export function DeleteMeasurementModal({
  isOpen,
  onClose,
  sheetId,
  sheetNo,
}: {
  isOpen: boolean;
  onClose: () => void;
  sheetId: string;
  sheetNo: string;
}) {
  const [isPending, startTransition] = useTransition();

  if (!isOpen) return null;

  const handleDelete = () => {
    startTransition(async () => {
      await deleteSiteMeasurementSheet(sheetId);
      onClose();
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 text-xs">
        <div className="flex items-center gap-3 mb-3 text-red-600">
          <div className="p-2.5 bg-red-50 dark:bg-red-950/60 rounded-xl border border-red-200 dark:border-red-900">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Delete Joint Measurement Sheet
            </h3>
            <p className="text-xs text-slate-500">Take-off ledger cleanup</p>
          </div>
        </div>

        <p className="text-slate-600 dark:text-slate-400 mb-4">
          Are you sure you want to permanently delete measurement record{" "}
          <strong className="font-mono text-blue-700">{sheetNo}</strong> and all associated cross-section items?
        </p>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={isPending}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-50"
          >
            {isPending ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
