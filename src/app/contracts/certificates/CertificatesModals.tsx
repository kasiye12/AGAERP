"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  X,
  Plus,
  AlertTriangle,
  Building2,
  Calculator,
  ShieldCheck,
  Percent,
  CheckCircle2,
  Calendar,
  FileText,
  DollarSign,
  Receipt,
  Layers,
} from "lucide-react";
import { createSubcontractorIpc, deleteIpc, updateIpcStatus } from "./actions";

export interface SubcontractorOption {
  id: string;
  name: string;
  trade: string;
  agreementNo: string | null;
  contractSum: number | null;
  advancePayment: number;
  advanceRecoveryRate: number;
  recoveredAdvance: number;
  retentionRate: number;
  cumulativeRetention: number;
  projectId: string;
  project?: {
    id: string;
    code: string;
    name: string;
  };
}

export interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

// -------------------------------------------------------------
// 1. NEW INTERIM PAYMENT CERTIFICATE MODAL
// -------------------------------------------------------------
export function NewIpcModal({
  isOpen,
  onClose,
  subcontractors,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  subcontractors: SubcontractorOption[];
  projects: ProjectOption[];
}) {
  const [selectedSubId, setSelectedSubId] = useState<string>(
    subcontractors[0]?.id || ""
  );
  const [certificateNo, setCertificateNo] = useState("");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState("M3");
  const [rate, setRate] = useState<number | "">(1250);
  const [previousQty, setPreviousQty] = useState<number | "">(0);
  const [currentQty, setCurrentQty] = useState<number | "">(100);
  const [materialFuelDeduction, setMaterialFuelDeduction] = useState<number | "">(0);
  const [otherDeductions, setOtherDeductions] = useState<number | "">(0);
  const [status, setStatus] = useState<string>("APPROVED");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const selectedSub = useMemo(() => {
    return subcontractors.find((s) => s.id === selectedSubId) || subcontractors[0];
  }, [subcontractors, selectedSubId]);

  // Calculations in real-time
  const curQtyNum = typeof currentQty === "number" ? currentQty : 0;
  const rateNum = typeof rate === "number" ? rate : 0;
  const grossAmount = Math.round(curQtyNum * rateNum * 100) / 100;

  const totalAdvance = Number(selectedSub?.advancePayment || 0);
  const recoveredSoFar = Number(selectedSub?.recoveredAdvance || 0);
  const remainingAdvance = Math.max(0, totalAdvance - recoveredSoFar);

  const recoveryRate = Number(selectedSub?.advanceRecoveryRate || 20.0);
  const advanceDeduction = Math.min(
    Math.round(grossAmount * (recoveryRate / 100) * 100) / 100,
    remainingAdvance
  );

  const retentionRate = Number(selectedSub?.retentionRate || 5.0);
  const retentionDeduction = Math.round(grossAmount * (retentionRate / 100) * 100) / 100;

  const vatAmount = Math.round(grossAmount * 0.15 * 100) / 100;
  const whtAmount = Math.round(grossAmount * 0.02 * 100) / 100;

  const contraDeduction = typeof materialFuelDeduction === "number" ? materialFuelDeduction : 0;
  const otherDeductionNum = typeof otherDeductions === "number" ? otherDeductions : 0;

  const totalDeductions =
    advanceDeduction +
    retentionDeduction +
    contraDeduction +
    otherDeductionNum +
    whtAmount;

  const totalGrossWithVat = grossAmount + vatAmount;
  const netPayable = Math.max(0, Math.round((totalGrossWithVat - totalDeductions) * 100) / 100);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");

    const formData = new FormData();
    formData.append("subContractorId", selectedSubId);
    if (certificateNo) formData.append("certificateNo", certificateNo);
    formData.append("description", description);
    formData.append("unit", unit);
    formData.append("rate", String(rateNum));
    formData.append("previousQty", String(typeof previousQty === "number" ? previousQty : 0));
    formData.append("currentQty", String(curQtyNum));
    formData.append("materialFuelDeduction", String(contraDeduction));
    formData.append("otherDeductions", String(otherDeductionNum));
    formData.append("status", status);

    const res = await createSubcontractorIpc(formData);
    setLoading(false);

    if (!res.success) {
      setErrorMessage(res.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800 bg-linear-to-r from-blue-700 to-indigo-800 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 backdrop-blur-xs rounded-xl border border-white/20">
              <Calculator className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                New Interim Payment Certificate (IPC)
              </h2>
              <p className="text-xs text-blue-100 font-medium mt-0.5">
                Form OF-060 • FIDIC Cl. 14 / Ethiopian MoWUD & FPPA Standard Valuation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errorMessage && (
            <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Subcontractor & Project Picker */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Subcontractor Partner *
              </label>
              <select
                value={selectedSubId}
                onChange={(e) => setSelectedSubId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                {subcontractors.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} ({sub.trade}) — {sub.project?.name || "Site"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                IPC Certificate Number
              </label>
              <input
                type="text"
                placeholder="Auto-generated (e.g. IPC-001)"
                value={certificateNo}
                onChange={(e) => setCertificateNo(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Leave blank to auto-sequence under subcontractor history
              </p>
            </div>

            {selectedSub && (
              <div className="md:col-span-2 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    Need multi-item <strong>Subcontract Payment Summary</strong> tied directly to Project BOQ costing?
                  </span>
                </div>
                <Link
                  href={`/projects/${selectedSub.projectId}/subcontractors/new-cert?subContractorId=${selectedSub.id}`}
                  className="font-bold underline text-blue-700 dark:text-blue-300 hover:text-blue-800 shrink-0"
                >
                  Open Full BOQ Payment Builder &rarr;
                </Link>
              </div>
            )}
          </div>

          {/* Description of Executed Works */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Description of Executed Work / Valuation Scope *
            </label>
            <textarea
              rows={2}
              required
              placeholder="e.g. Substructure reinforced concrete works, footing casting, and Grade-Beam reinforcement as per site joint measurement"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          {/* Measurement & Valuation Inputs */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" /> Measurement & Contract Rate
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Unit of Measure
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
                >
                  <option value="M3">M³ (Cubic Meters)</option>
                  <option value="M2">M² (Square Meters)</option>
                  <option value="LM">LM (Linear Meters)</option>
                  <option value="KG">KG (Kilograms)</option>
                  <option value="TON">TON (Metric Tons)</option>
                  <option value="LS">LS (Lump Sum)</option>
                  <option value="PCS">PCS (Pieces)</option>
                  <option value="HRS">HRS (Machine Hours)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Current Certified Qty
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={currentQty}
                  onChange={(e) => setCurrentQty(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Contract Unit Rate (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={rate}
                  onChange={(e) => setRate(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Previous Qty Certified
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={previousQty}
                  onChange={(e) => setPreviousQty(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm"
                />
              </div>
            </div>
          </div>

          {/* Deductions Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Material / Fuel Contra-Charge Debit (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                value={materialFuelDeduction}
                onChange={(e) => setMaterialFuelDeduction(e.target.value === "" ? "" : parseFloat(e.target.value))}
                placeholder="0.00"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1">Form OF-056 site debits & fuel requisitions</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Other Deductions / Delay LD (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                value={otherDeductions}
                onChange={(e) => setOtherDeductions(e.target.value === "" ? "" : parseFloat(e.target.value))}
                placeholder="0.00"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1">Form OF-058 liquidated damages & safety penalties</p>
            </div>
          </div>

          {/* Live Valuation Summary Card */}
          <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-900/60 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-indigo-950 dark:text-indigo-200 font-bold uppercase tracking-wider pb-1.5 border-b border-indigo-200/60 dark:border-indigo-900">
              <span>Automated Financial Valuation Preview</span>
              <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-normal">FIDIC Cl. 14 Rules</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-2 text-xs">
              <div>
                <span className="text-slate-600 dark:text-slate-400">Gross Valuation:</span>
                <p className="font-semibold text-slate-900 dark:text-white">ETB {grossAmount.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-600 dark:text-slate-400">VAT (15%):</span>
                <p className="font-semibold text-slate-900 dark:text-white">+ ETB {vatAmount.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-600 dark:text-slate-400">Total Invoice (Inc. VAT):</span>
                <p className="font-semibold text-blue-700 dark:text-blue-400">ETB {totalGrossWithVat.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-600 dark:text-slate-400">Advance Amortization ({recoveryRate}%):</span>
                <p className="font-semibold text-amber-700 dark:text-amber-400">- ETB {advanceDeduction.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-600 dark:text-slate-400">Retention ({retentionRate}%):</span>
                <p className="font-semibold text-purple-700 dark:text-purple-400">- ETB {retentionDeduction.toLocaleString()}</p>
              </div>

              <div>
                <span className="text-slate-600 dark:text-slate-400">Withholding Tax (2%):</span>
                <p className="font-semibold text-red-700 dark:text-red-400">- ETB {whtAmount.toLocaleString()}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-indigo-200 dark:border-indigo-900/80 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Net Certified Payable to Subcontractor:
              </span>
              <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                ETB {netPayable.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Status option */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Initial Status:</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="APPROVED">APPROVED (Auto-generate AP Payment Voucher)</option>
                <option value="PENDING">PENDING (Site Review & Certification)</option>
              </select>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-2"
            >
              {loading ? (
                <span>Generating Certificate...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Certify & Issue IPC (OF-060)</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. DELETE IPC MODAL
// -------------------------------------------------------------
export function DeleteIpcModal({
  isOpen,
  onClose,
  ipc,
}: {
  isOpen: boolean;
  onClose: () => void;
  ipc: any | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !ipc) return null;

  async function handleDelete() {
    setLoading(true);
    setError("");
    const res = await deleteIpc(ipc.id);
    setLoading(false);

    if (!res.success) {
      setError(res.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="p-3 bg-red-100 dark:bg-red-950/60 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Interim Certificate</h3>
            <p className="text-xs text-slate-500">{ipc.certificateNo}</p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950 p-2.5 rounded-lg border border-red-200 dark:border-red-900">
            {error}
          </p>
        )}

        <p className="text-sm text-slate-600 dark:text-slate-400">
          Are you sure you want to delete certificate{" "}
          <strong className="text-slate-900 dark:text-white">{ipc.certificateNo}</strong> for{" "}
          <strong className="text-slate-900 dark:text-white">{ipc.subContractor?.name}</strong>?
          If approved, this will automatically reverse recovered advance deductions and retention reserves.
        </p>

        <div className="flex items-center justify-end gap-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl shadow transition-colors"
          >
            {loading ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. STATUS UPDATE MODAL
// -------------------------------------------------------------
export function StatusUpdateModal({
  isOpen,
  onClose,
  ipc,
}: {
  isOpen: boolean;
  onClose: () => void;
  ipc: any | null;
}) {
  const [loading, setLoading] = useState(false);
  const [targetStatus, setTargetStatus] = useState<string>("APPROVED");
  const [error, setError] = useState("");

  if (!isOpen || !ipc) return null;

  async function handleUpdate() {
    setLoading(true);
    setError("");
    const res = await updateIpcStatus(ipc.id, targetStatus);
    setLoading(false);

    if (!res.success) {
      setError(res.message);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-3 text-blue-600">
          <div className="p-3 bg-blue-100 dark:bg-blue-950/60 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Update Certificate Status</h3>
            <p className="text-xs text-slate-500">{ipc.certificateNo} • Current: {ipc.status}</p>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950 p-2.5 rounded-lg border border-red-200 dark:border-red-900">
            {error}
          </p>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
            Select New Status
          </label>
          <select
            value={targetStatus}
            onChange={(e) => setTargetStatus(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
          >
            <option value="APPROVED">APPROVED (Commit to Accounts Payable)</option>
            <option value="PAID">PAID (Payment Settled via Treasury)</option>
            <option value="PENDING">PENDING (Site Review)</option>
          </select>
          <p className="text-[11px] text-slate-500 mt-1">
            Setting status to APPROVED automatically provisions a Model PV-01 voucher in Accounts Payable.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleUpdate}
            disabled={loading}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow transition-colors"
          >
            {loading ? "Updating..." : "Update Status"}
          </button>
        </div>
      </div>
    </div>
  );
}
