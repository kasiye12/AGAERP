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
  Edit,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { DocumentSecuritySeal } from "@/components/common/DocumentSecuritySeal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createQualityInspection,
  updateQualityInspection,
  resolveNonConformance,
  deleteQualityInspection,
} from "./actions";

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

// -------------------------------------------------------------
// 1. REGISTER NEW QUALITY / LAB TEST INSPECTION MODAL
// -------------------------------------------------------------
export function NewInspectionModal({
  isOpen,
  onClose,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [inspectionType, setInspectionType] = useState<string>("CONCRETE_CUBE");
  const [result, setResult] = useState<string>("PASS");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createQualityInspection(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to register inspection test.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 border border-blue-200 dark:border-blue-800">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Register Quality & Material Lab Test (Model QC-01)
              </h3>
              <p className="text-xs text-slate-500">
                Official RFI & Field Inspection Form OF/AGA/QC/071 • የጥራት ቁጥጥር ሰነድ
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
          {/* Project & Inspection Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project Site *
              </label>
              <select
                name="projectId"
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Test / Inspection Category *
              </label>
              <select
                name="inspectionType"
                required
                value={inspectionType}
                onChange={(e) => setInspectionType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="CONCRETE_CUBE">Concrete Cube Compressive Strength (7d/28d)</option>
                <option value="COMPACTION_TEST">Soil & Aggregate Compaction Field Density (FDT)</option>
                <option value="ASPHALT_MARSHALL">Asphalt Concrete Marshall Stability & Flow</option>
                <option value="MATERIAL_INSPECTION">Incoming Raw Material Verification (Cement/Steel/Bitumen)</option>
                <option value="PRE_CONCRETE">Pre-Pour Formwork & Rebar Checklist</option>
              </select>
            </div>
          </div>

          {/* RFI Reference & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                RFI Reference No.
              </label>
              <input
                type="text"
                name="rfiNumber"
                placeholder="e.g. RFI-MODJO-0120"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Chainage / Physical Location *
              </label>
              <input
                type="text"
                name="chainageLocation"
                required
                placeholder="e.g. Km 18+240 (Awash River Bridge) / Km 14+100 RHS"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Structural Element / Course Description *
            </label>
            <input
              type="text"
              name="structureElement"
              required
              placeholder="e.g. Pier P-03 Superstructure Cross Beam Concrete / Sub-base Layer 2"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
            />
          </div>

          {/* Laboratory Test Specifications & Measured Values */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white">
              Laboratory Measurements & Technical Criteria
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Specification Criteria *
                </label>
                <input
                  type="text"
                  name="targetSpecification"
                  required
                  defaultValue={
                    inspectionType === "CONCRETE_CUBE"
                      ? "C-25 Concrete (fc >= 25.0 MPa @ 28d)"
                      : inspectionType === "COMPACTION_TEST"
                      ? "Compaction >= 98.0% Maximum Dry Density (MDD)"
                      : inspectionType === "ASPHALT_MARSHALL"
                      ? "Marshall Stability >= 9.0 kN, Flow 2-4 mm"
                      : "Standard Project Technical Specifications"
                  }
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Measured Test Outcome *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="measuredValue"
                  required
                  placeholder="e.g. 28.5 (MPa) or 98.6 (%)"
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
                />
              </div>
            </div>

            {inspectionType === "CONCRETE_CUBE" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Concrete Slump (mm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="slumpMm"
                    defaultValue="80"
                    placeholder="e.g. 75 mm"
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Curing Sample Age (Days)
                  </label>
                  <select
                    name="sampleAgeDays"
                    defaultValue="28"
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  >
                    <option value="7">7 Days (Early Strength ~65-70%)</option>
                    <option value="14">14 Days (~85-90%)</option>
                    <option value="28">28 Days (Design Characteristic Strength 100%)</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Test Date & Outcome */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Inspection Date *
              </label>
              <input
                type="date"
                name="date"
                required
                defaultValue={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ethiopian Date String
              </label>
              <input
                type="text"
                name="dateEth"
                placeholder="e.g. 21/01/2017 ዓ.ም"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Test Result Verdict *
              </label>
              <select
                name="result"
                required
                value={result}
                onChange={(e) => setResult(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border font-bold ${
                  result === "PASS"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                    : result === "FAIL"
                    ? "border-red-500 bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-200"
                    : "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                }`}
              >
                <option value="PASS">PASS (Complies with Specification)</option>
                <option value="FAIL">FAIL (Non-Conformance Triggered)</option>
                <option value="REWORK_REQUIRED">REWORK REQUIRED (Re-compact / Scarify)</option>
                <option value="CONDITIONAL_PASS">CONDITIONAL PASS</option>
              </select>
            </div>
          </div>

          {/* Consultant Sign-off & Personnel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Supervising Consultant Firm
              </label>
              <input
                type="text"
                name="supervisingConsultant"
                defaultValue="Core Consulting Engineers Plc"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Consultant Materials Engineer
              </label>
              <input
                type="text"
                name="consultantEngineerName"
                placeholder="e.g. Eng. Petros Hailu"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Field Technician Remarks & Lab Findings
            </label>
            <textarea
              name="remarks"
              rows={2}
              placeholder="e.g. Slump within specified limits, surface finish smooth, no honeycombing observed."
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
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
            >
              {isPending ? "Recording..." : "Record Inspection Test"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 1b. EDIT QUALITY / LAB TEST INSPECTION MODAL
// -------------------------------------------------------------
export function EditQualityInspectionModal({
  isOpen,
  onClose,
  inspection,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  inspection: any;
  projects: ProjectOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [inspectionType, setInspectionType] = useState<string>(
    inspection?.inspectionType || "CONCRETE_CUBE"
  );
  const [result, setResult] = useState<string>(inspection?.result || "PASS");

  if (!isOpen || !inspection) return null;

  const dateFormatted = inspection.date
    ? new Date(inspection.date).toISOString().split("T")[0]
    : "";

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateQualityInspection(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update inspection test.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 border border-amber-200 dark:border-amber-800">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Quality & Material Lab Test: {inspection.inspectionNo}
              </h3>
              <p className="text-xs text-slate-500">
                Official RFI & Field Inspection Form OF/AGA/QC/071 • የጥራት ቁጥጥር ሰነድ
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
          <input type="hidden" name="id" value={inspection.id} />

          {/* Project & Inspection Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project Site *
              </label>
              <select
                name="projectId"
                required
                defaultValue={inspection.projectId}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Test / Inspection Category *
              </label>
              <select
                name="inspectionType"
                required
                value={inspectionType}
                onChange={(e) => setInspectionType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="CONCRETE_CUBE">Concrete Cube Compressive Strength (7d/28d)</option>
                <option value="COMPACTION_TEST">Soil & Aggregate Compaction Field Density (FDT)</option>
                <option value="ASPHALT_MARSHALL">Asphalt Concrete Marshall Stability & Flow</option>
                <option value="MATERIAL_INSPECTION">Incoming Raw Material Verification (Cement/Steel/Bitumen)</option>
                <option value="PRE_CONCRETE">Pre-Pour Formwork & Rebar Checklist</option>
              </select>
            </div>
          </div>

          {/* RFI Reference & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                RFI Reference No.
              </label>
              <input
                type="text"
                name="rfiNumber"
                defaultValue={inspection.rfiNumber || ""}
                placeholder="e.g. RFI-MODJO-0120"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Chainage / Physical Location *
              </label>
              <input
                type="text"
                name="chainageLocation"
                required
                defaultValue={inspection.chainageLocation || ""}
                placeholder="e.g. Km 18+240 (Awash River Bridge) / Km 14+100 RHS"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Structural Element / Course Description *
            </label>
            <input
              type="text"
              name="structureElement"
              required
              defaultValue={inspection.structureElement || ""}
              placeholder="e.g. Pier P-03 Superstructure Cross Beam Concrete / Sub-base Layer 2"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
            />
          </div>

          {/* Laboratory Test Specifications & Measured Values */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white">
              Laboratory Measurements & Technical Criteria
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Specification Criteria *
                </label>
                <input
                  type="text"
                  name="targetSpecification"
                  required
                  defaultValue={inspection.targetSpecification || ""}
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Measured Test Outcome *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="measuredValue"
                  required
                  defaultValue={inspection.measuredValue ? Number(inspection.measuredValue) : ""}
                  placeholder="e.g. 28.5 (MPa) or 98.6 (%)"
                  className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
                />
              </div>
            </div>

            {inspectionType === "CONCRETE_CUBE" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Concrete Slump (mm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="slumpMm"
                    defaultValue={inspection.slumpMm ? Number(inspection.slumpMm) : "80"}
                    placeholder="e.g. 75 mm"
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Curing Sample Age (Days)
                  </label>
                  <select
                    name="sampleAgeDays"
                    defaultValue={inspection.sampleAgeDays ? String(inspection.sampleAgeDays) : "28"}
                    className="w-full px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  >
                    <option value="7">7 Days (Early Strength ~65-70%)</option>
                    <option value="14">14 Days (~85-90%)</option>
                    <option value="28">28 Days (Design Characteristic Strength 100%)</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Test Date & Outcome */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Inspection Date *
              </label>
              <input
                type="date"
                name="date"
                required
                defaultValue={dateFormatted}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ethiopian Date String
              </label>
              <input
                type="text"
                name="dateEth"
                defaultValue={inspection.dateEth || ""}
                placeholder="e.g. 21/01/2017 ዓ.ም"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Test Result Verdict *
              </label>
              <select
                name="result"
                required
                value={result}
                onChange={(e) => setResult(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border font-bold ${
                  result === "PASS"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                    : result === "FAIL"
                    ? "border-red-500 bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-200"
                    : "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                }`}
              >
                <option value="PASS">PASS (Complies with Specification)</option>
                <option value="FAIL">FAIL (Non-Conformance Triggered)</option>
                <option value="REWORK_REQUIRED">REWORK REQUIRED (Re-compact / Scarify)</option>
                <option value="CONDITIONAL_PASS">CONDITIONAL PASS</option>
              </select>
            </div>
          </div>

          {/* Consultant Sign-off & Personnel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Supervising Consultant Firm
              </label>
              <input
                type="text"
                name="supervisingConsultant"
                defaultValue={inspection.supervisingConsultant || "Core Consulting Engineers Plc"}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Consultant Materials Engineer
              </label>
              <input
                type="text"
                name="consultantEngineerName"
                defaultValue={inspection.consultantEngineerName || ""}
                placeholder="e.g. Eng. Petros Hailu"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Field Technician Remarks & Lab Findings
            </label>
            <textarea
              name="remarks"
              rows={2}
              defaultValue={inspection.remarks || ""}
              placeholder="e.g. Slump within specified limits, surface finish smooth, no honeycombing observed."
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
              className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold disabled:opacity-50"
            >
              {isPending ? "Updating..." : "Update Inspection Record"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 2. RESOLVE NON-CONFORMANCE REPORT (NCR) MODAL
// -------------------------------------------------------------
export function ResolveNcrModal({
  isOpen,
  onClose,
  inspection,
}: {
  isOpen: boolean;
  onClose: () => void;
  inspection: any;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !inspection) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.append("id", inspection.id);

    startTransition(async () => {
      const res = await resolveNonConformance(formData);
      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to resolve NCR.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 border border-amber-200 dark:border-amber-800">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Resolve Non-Conformance Report (NCR)
              </h3>
              <p className="text-xs text-slate-500">
                NCR Ref: <span className="font-mono font-bold text-red-600">{inspection.ncrNumber || inspection.inspectionNo}</span>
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
          <div className="p-3 bg-red-50 dark:bg-red-950/40 rounded-xl border border-red-200 dark:border-red-900 space-y-1">
            <div className="font-bold text-red-900 dark:text-red-200">
              Non-Conformance Issue:
            </div>
            <div className="text-slate-700 dark:text-slate-300">
              {inspection.structureElement} • {inspection.targetSpecification} (Tested: {inspection.measuredValue})
            </div>
            {inspection.remarks && (
              <div className="text-[11px] text-slate-500 italic mt-1">
                "{inspection.remarks}"
              </div>
            )}
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Corrective Action & Technical Resolution *
            </label>
            <textarea
              name="ncrResolution"
              required
              rows={4}
              placeholder="e.g. Non-destructive core extraction performed; consultant approved structural strengthening collar at contractor cost."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Updated Inspection Verdict *
            </label>
            <select
              name="result"
              defaultValue="CONDITIONAL_PASS"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
            >
              <option value="CONDITIONAL_PASS">CONDITIONAL PASS (Approved with rectification)</option>
              <option value="PASS">PASS (Re-tested and verified conforming)</option>
              <option value="REWORK_REQUIRED">REWORK IN PROGRESS</option>
            </select>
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
              {isPending ? "Submitting..." : "Close & Resolve NCR"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 3. OFFICIAL QUALITY CONTROL & LAB TEST SHEET (FORM MODEL QC-01) PRINT MODAL
// -------------------------------------------------------------
export function OfficialQualityPrintModal({
  isOpen,
  onClose,
  inspection,
}: {
  isOpen: boolean;
  onClose: () => void;
  inspection: any;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !inspection) return null;

  const handlePrint = () => {
    window.print();
  };

  const isPassed = inspection.result === "PASS" || inspection.result === "CONDITIONAL_PASS";

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-8 max-h-[92vh] overflow-y-auto">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 rounded font-mono text-xs font-bold">
              {inspection.formCode} • {inspection.inspectionNo}
            </span>
            <span className="text-xs text-slate-500">Official Quality Control Sheet</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print Form Model QC-01</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Official Document Container */}
        <div className="print-area bg-white text-slate-950 p-6 sm:p-8 mt-2 space-y-6">
          {/* Header with Dynamic Company Logo */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-4">
              <CompanyLogo size={64} className="rounded object-contain" />
              <div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 uppercase">
                  {settings.companyNameEn}
                </h1>
                <p className="text-xs font-bold text-slate-700 font-serif">
                  {settings.companyNameAm} • Quality Assurance &amp; Materials Testing Directorate
                </p>
                <p className="text-[11px] text-slate-500">
                  {settings.address} • Tel: {settings.phone} • TIN: {settings.tinNumber}
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="inline-block border border-slate-900 px-3 py-1 font-mono text-xs font-black uppercase tracking-wider bg-slate-50">
                {inspection.formCode}
              </div>
              <div className="text-[11px] text-slate-600 mt-1">Doc Ref: {inspection.docRef}</div>
              <div className="text-[11px] text-slate-600">Issue: {inspection.issueNo}</div>
            </div>
          </div>

          {/* Bilingual Title Header */}
          <div className="text-center py-2 border-b border-slate-300">
            <h2 className="text-lg font-black tracking-wide uppercase text-slate-900">
              SITE QUALITY CONTROL & MATERIAL TESTING CERTIFICATE
            </h2>
            <h3 className="text-sm font-bold text-slate-700">
              የስራ ቦታ ጥራት ቁጥጥር እና የላቦራቶሪ ፍተሻ ማረጋገጫ ሰነድ
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 font-medium">
              Inspection Ref / የፍተሻ ቁጥር: <span className="font-bold text-slate-900 font-mono">{inspection.inspectionNo}</span> • Test Date: {formatDeterministicDate(inspection.date)}
            </p>
          </div>

          {/* Project & Inspection Credentials Matrix */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 border border-slate-300 p-3 rounded">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Project Site</span>
              <span className="font-bold text-slate-900">[{inspection.project?.code}] {inspection.project?.name}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">RFI Number</span>
              <span className="font-mono font-bold text-blue-900">{inspection.rfiNumber || "Direct Inspection"}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Chainage / Station</span>
              <span className="font-semibold text-slate-800">{inspection.chainageLocation || "General Site"}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Supervising Consultant</span>
              <span className="font-semibold text-slate-800">{inspection.supervisingConsultant || "Lead Consultant"}</span>
            </div>
          </div>

          {/* Structural Element & Test Details */}
          <div className="border border-slate-300 rounded overflow-hidden text-xs">
            <div className="bg-slate-100 p-2 font-bold text-slate-900 border-b border-slate-300 uppercase">
              Field Inspection & Technical Measurements
            </div>
            <div className="p-4 space-y-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Structural Element / Course</span>
                <span className="font-bold text-slate-900 text-sm">{inspection.structureElement}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
                <div className="p-2.5 bg-slate-50 border rounded">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Target Standard</span>
                  <span className="font-bold text-slate-900">{inspection.targetSpecification}</span>
                </div>

                <div className="p-2.5 bg-slate-50 border rounded">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Measured Value</span>
                  <span className="font-mono font-bold text-blue-900 text-sm">
                    {inspection.measuredValue ? Number(inspection.measuredValue).toLocaleString() : "N/A"}
                  </span>
                </div>

                <div className="p-2.5 bg-slate-50 border rounded">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Slump / Age</span>
                  <span className="font-semibold text-slate-800">
                    {inspection.slumpMm ? `${Number(inspection.slumpMm)} mm Slump` : "N/A"}
                    {inspection.sampleAgeDays ? ` • ${inspection.sampleAgeDays} Days Cured` : ""}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Test Verdict & Compliance Status */}
          <div
            className={`p-3 rounded border text-xs flex items-center justify-between font-bold ${
              isPassed
                ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                : "bg-red-50 border-red-400 text-red-950"
            }`}
          >
            <div>
              <span className="uppercase tracking-wide font-black block">
                {isPassed
                  ? `✓ TEST RESULT VERDICT: ${inspection.result} (MEETS ERA / FIDIC TECHNICAL SPECIFICATION)`
                  : `⚠ TEST RESULT VERDICT: ${inspection.result} (NON-CONFORMANCE REPORT ISSUED)`}
              </span>
              <span className="font-normal text-[11px] text-slate-600">
                Conducted according to ASTM / AASHTO / Ethiopian Standard Agency (ESA) laboratory protocols.
              </span>
            </div>
            <div className="text-right font-mono text-sm font-black">
              {inspection.result}
            </div>
          </div>

          {/* Remarks & NCR Resolution */}
          {inspection.remarks && (
            <div className="text-xs space-y-1">
              <h4 className="font-bold text-slate-900 uppercase">Field Observations & Remarks:</h4>
              <p className="p-3 border border-slate-300 rounded bg-slate-50 text-slate-800 leading-relaxed">
                {inspection.remarks}
              </p>
            </div>
          )}

          {inspection.ncrIssued && inspection.ncrResolution && (
            <div className="p-3 border-2 border-emerald-600 rounded bg-emerald-50/60 text-xs space-y-1">
              <h4 className="font-bold text-emerald-950 uppercase flex items-center justify-between">
                <span>Non-Conformance Report Resolution:</span>
                <span className="font-mono text-emerald-700">{inspection.ncrNumber}</span>
              </h4>
              <p className="text-slate-800 leading-relaxed">
                {inspection.ncrResolution}
              </p>
            </div>
          )}

          {/* Joint 3-Tier Sign-off Matrix */}
          <div className="pt-4 border-t-2 border-slate-900">
            <h4 className="text-[11px] font-bold text-slate-900 uppercase mb-3 text-center tracking-wider">
              OFFICIAL TRI-PARTITE QUALITY CONTROL ENDORSEMENT
            </h4>

            <div className="grid grid-cols-3 gap-4 text-xs">
              <div className="p-3 border border-slate-300 rounded bg-slate-50 text-center">
                <div className="text-[10px] font-bold uppercase text-slate-500">Conducted By (የላቦራቶሪ ባለሙያ)</div>
                <div className="font-bold text-slate-900 mt-1">{inspection.inspector}</div>
                <div className="text-[10px] text-slate-600">Lead QA/QC Materials Technician</div>
                <div className="mt-4 pt-2 border-t border-slate-300 text-[10px] text-slate-400">
                  Signature & Date
                </div>
              </div>

              <div className="p-3 border border-slate-300 rounded bg-slate-50 text-center">
                <div className="text-[10px] font-bold uppercase text-slate-500">Supervising Consultant (አማካሪ መሐንዲስ)</div>
                <div className="font-bold text-slate-900 mt-1">
                  {inspection.consultantEngineerName || "Resident Materials Engineer"}
                </div>
                <div className="text-[10px] text-slate-600">{inspection.supervisingConsultant || "Consulting Engineers"}</div>
                <div className="mt-4 pt-2 border-t border-slate-300 text-[10px] text-slate-400">
                  Signature & Date
                </div>
              </div>

              <div className="p-3 border border-slate-300 rounded bg-slate-50 text-center">
                <div className="text-[10px] font-bold uppercase text-slate-500">Project Directorate (የስራ አስኪያጅ)</div>
                <div className="font-bold text-slate-900 mt-1">{inspection.qaQcManager}</div>
                <div className="text-[10px] text-slate-600">Resident Project Manager</div>
                <div className="mt-4 pt-2 border-t border-slate-300 text-[10px] text-slate-400">
                  Signature & Date
                </div>
              </div>
            </div>
          </div>

          {/* Digital Security Validation Seal & Audit QR */}
          <div className="mt-4">
            <DocumentSecuritySeal
              documentRef={inspection.inspectionNo}
              documentType="FORM MODEL QC-01 (OF/AGA/QC/071)"
              issueDate={inspection.date}
              securityHash={inspection.securityHash}
            />
          </div>

          {/* Statutory Verification & Platform Notice */}
          <div className="pt-2 border-t border-slate-200 text-center text-[10px] text-slate-500">
            Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
          </div>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// 4. DELETE INSPECTION MODAL
// -------------------------------------------------------------
export function DeleteInspectionModal({
  isOpen,
  onClose,
  inspectionId,
  inspectionNo,
}: {
  isOpen: boolean;
  onClose: () => void;
  inspectionId: string;
  inspectionNo: string;
}) {
  const [isPending, startTransition] = useTransition();

  if (!isOpen) return null;

  const handleDelete = () => {
    startTransition(async () => {
      await deleteQualityInspection(inspectionId);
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
              Delete Quality Inspection Record
            </h3>
            <p className="text-xs text-slate-500">Laboratory registry cleanup</p>
          </div>
        </div>

        <p className="text-slate-600 dark:text-slate-400 mb-4">
          Are you sure you want to permanently delete inspection record{" "}
          <strong className="font-mono text-blue-700">{inspectionNo}</strong>?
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
