"use client";

import React, { useState } from "react";
import {
  X,
  Building2,
  DollarSign,
  Award,
  Layers,
  Users,
  Edit2,
  Eye,
  Trash2,
  Scale,
  AlertTriangle,
} from "lucide-react";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  createOrganizationUnit,
  updateOrganizationUnit,
  deleteOrganizationUnit,
  createSalaryGradeScale,
  updateSalaryGradeScale,
  deleteSalaryGradeScale,
} from "./actions";

// ==========================================
// 1. ORGANIZATION UNIT MODALS (Create, Edit, View, Delete)
// ==========================================

export function NewOrgUnitModal({
  parentUnits,
  onClose,
}: {
  parentUnits: { id: string; name: string; code: string }[];
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [unitType, setUnitType] = useState("DEPARTMENT");
  const [parentId, setParentId] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const result = await createOrganizationUnit(formData);
    if (result.success) {
      onClose();
    } else {
      alert(result.error);
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Add Organization Unit / Department (HR-OM-001)
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Unit Code *</label>
              <input type="text" name="code" required placeholder="DEP-FIN" className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Unit Type *</label>
              <SearchableSelect
                name="unitType"
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search unit type..."
                value={unitType}
                onChange={setUnitType}
                options={[
                  { value: "DIVISION", label: "Division (መምሪያ)" },
                  { value: "DEPARTMENT", label: "Department (ክፍል)" },
                  { value: "PROJECT_SITE", label: "Project Site (ሳይት)" },
                  { value: "SECTION", label: "Section (ቡድን)" },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">English Name *</label>
            <input type="text" name="name" required placeholder="Financial Accounting Department" className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Amharic Name *</label>
            <input type="text" name="nameAmharic" required placeholder="የፋይናንስ ሂሳብ ክፍል" className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Parent Division</label>
            <SearchableSelect
              name="parentId"
              size="sm"
              clearable
              allowCustom={false}
              placeholder="-- Top-level / Division --"
              searchPlaceholder="Search parent unit or code..."
              value={parentId}
              onChange={setParentId}
              options={[
                { value: "", label: "-- Top-level / Division --" },
                ...parentUnits.map((u) => ({
                  value: u.id,
                  label: `${u.name} (${u.code})`,
                })),
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Head Position *</label>
              <input type="text" name="headPosition" required placeholder="Department Manager" className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Head Employee Name</label>
              <input type="text" name="headEmployeeName" placeholder="Ato Solomon Kebede" className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Staff Count Estimate</label>
            <input type="number" name="totalStaffCount" defaultValue="10" className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">Cancel</button>
            <button type="submit" disabled={submitting} className="px-3 py-1.5 text-xs rounded-xl bg-blue-600 text-white font-bold disabled:opacity-50">
              {submitting ? "Saving..." : "Create Unit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditOrgUnitModal({
  unit,
}: {
  unit: any;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const result = await updateOrganizationUnit(unit.id, formData);
    if (result.success) {
      setOpen(false);
    } else {
      alert(result.error || "Failed to update unit");
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit organization unit"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs text-left">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Edit Unit: {unit.name} ({unit.code})
              </h3>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1 text-gray-700 dark:text-gray-300">English Name *</label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={unit.name}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-gray-700 dark:text-gray-300">Amharic Name *</label>
                <input
                  type="text"
                  name="nameAmharic"
                  required
                  defaultValue={unit.nameAmharic || ""}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1 text-gray-700 dark:text-gray-300">Head Position *</label>
                  <input
                    type="text"
                    name="headPosition"
                    required
                    defaultValue={unit.headPosition || ""}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-gray-700 dark:text-gray-300">Head Officer Name</label>
                  <input
                    type="text"
                    name="headEmployeeName"
                    defaultValue={unit.headEmployeeName || ""}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-gray-700 dark:text-gray-300">Planned Staff Capacity</label>
                <input
                  type="number"
                  name="totalStaffCount"
                  defaultValue={unit.totalStaffCount || 0}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent text-gray-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-gray-700 dark:text-gray-300">Description</label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={unit.description || ""}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Saving..." : "Update Unit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewOrgUnitModal({ unit }: { unit: any }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
        title="View unit details"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs text-left">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-xl">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Organization Unit Profile
                  </h3>
                  <span className="font-mono text-xs font-bold text-blue-600">{unit.code}</span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl space-y-1">
                <span className="text-[10px] text-gray-400 font-bold uppercase">Unit Title</span>
                <div className="font-bold text-sm text-gray-900 dark:text-white">{unit.name}</div>
                {unit.nameAmharic && (
                  <div className="text-xs text-gray-500 font-serif">{unit.nameAmharic}</div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Classification</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{unit.unitType}</span>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Planned Staff</span>
                  <span className="font-mono font-bold text-emerald-600">{unit.totalStaffCount} members</span>
                </div>
              </div>

              <div className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                <span className="text-[10px] text-gray-400 block font-bold uppercase">Leadership</span>
                <span className="font-bold text-gray-900 dark:text-white">{unit.headPosition}</span>
                {unit.headEmployeeName && (
                  <span className="text-blue-600 dark:text-blue-400 block mt-0.5 font-medium">({unit.headEmployeeName})</span>
                )}
              </div>

              {unit.description && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase mb-1">Functional Mandate</span>
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{unit.description}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteOrgUnitButton({ id, unitName }: { id: string; unitName: string }) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete organization unit "${unitName}"? This action cannot be undone.`)) return;
    setLoading(true);
    try {
      const res = await deleteOrganizationUnit(id);
      if (!res.success) {
        alert(res.error || "Failed to delete unit");
      }
    } catch (err: any) {
      alert(err.message || "Failed to delete unit");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-50"
      title={`Delete unit: ${unitName}`}
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}

// ==========================================
// 2. SALARY GRADE SCALE MODALS (Create, Edit, View, Delete)
// ==========================================

export function NewSalaryGradeModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const result = await createSalaryGradeScale(formData);
    if (result.success) {
      onClose();
    } else {
      alert(result.error);
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs text-left">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Add Salary Grade Band (HR-OM-014)
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold mb-1">Grade Code *</label>
              <input type="text" name="gradeCode" required placeholder="GRADE-XI" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
            </div>
            <div>
              <label className="block font-bold mb-1">Min Experience (Yrs)</label>
              <input type="number" name="minExperienceYears" defaultValue="5" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1">Grade Name *</label>
            <input type="text" name="gradeName" required placeholder="Grade XI - Principal Consultant" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
          </div>

          <div>
            <label className="block font-bold mb-1">Amharic Name *</label>
            <input type="text" name="gradeNameAmharic" required placeholder="ደረጃ 11 - ዋና አማካሪ" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-bold mb-1">Min Salary *</label>
              <input type="number" step="0.01" name="minimumSalary" required placeholder="60000" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono" />
            </div>
            <div>
              <label className="block font-bold mb-1">Midpoint *</label>
              <input type="number" step="0.01" name="midpointSalary" required placeholder="75000" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono" />
            </div>
            <div>
              <label className="block font-bold mb-1">Max Salary *</label>
              <input type="number" step="0.01" name="maximumSalary" required placeholder="95000" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-bold mb-1">Transport Allow</label>
              <input type="number" step="0.01" name="transportAllowance" defaultValue="5000" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono" />
            </div>
            <div>
              <label className="block font-bold mb-1">Housing Allow</label>
              <input type="number" step="0.01" name="housingAllowance" defaultValue="10000" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono" />
            </div>
            <div>
              <label className="block font-bold mb-1">Telecom Allow</label>
              <input type="number" step="0.01" name="communicationAllowance" defaultValue="2000" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono" />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1">Minimum Education *</label>
            <input type="text" name="minimumEducation" required placeholder="BSc / MSc in Engineering" className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent" />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">Cancel</button>
            <button type="submit" disabled={submitting} className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold disabled:opacity-50">
              {submitting ? "Saving..." : "Create Grade Scale"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditSalaryGradeModal({
  grade,
}: {
  grade: any;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const result = await updateSalaryGradeScale(grade.id, formData);
    if (result.success) {
      setOpen(false);
    } else {
      alert(result.error || "Failed to update salary grade");
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit grade band"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs text-left">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Edit Pay Scale: {grade.gradeCode} ({grade.gradeName})
              </h3>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">Min Salary (ETB) *</label>
                  <input
                    type="number"
                    step="0.01"
                    name="minimumSalary"
                    required
                    defaultValue={Number(grade.minimumSalary)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Midpoint (ETB) *</label>
                  <input
                    type="number"
                    step="0.01"
                    name="midpointSalary"
                    required
                    defaultValue={Number(grade.midpointSalary)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Max Salary (ETB) *</label>
                  <input
                    type="number"
                    step="0.01"
                    name="maximumSalary"
                    required
                    defaultValue={Number(grade.maximumSalary)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">Transport Allow</label>
                  <input
                    type="number"
                    step="0.01"
                    name="transportAllowance"
                    defaultValue={Number(grade.transportAllowance || 0)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Housing Allow</label>
                  <input
                    type="number"
                    step="0.01"
                    name="housingAllowance"
                    defaultValue={Number(grade.housingAllowance || 0)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Telecom Allow</label>
                  <input
                    type="number"
                    step="0.01"
                    name="communicationAllowance"
                    defaultValue={Number(grade.communicationAllowance || 0)}
                    className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Competency Profile & Criteria</label>
                <textarea
                  name="competencyProfile"
                  rows={2}
                  defaultValue={grade.competencyProfile || ""}
                  className="w-full rounded-xl border border-gray-300 dark:border-slate-700 p-2 bg-transparent"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Saving..." : "Update Scale"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewSalaryGradeModal({ grade }: { grade: any }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
        title="View grade details"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs text-left">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-xl">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Salary Scale Matrix Card
                  </h3>
                  <span className="font-mono text-xs font-bold text-emerald-600">{grade.gradeCode}</span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl space-y-1">
                <span className="text-[10px] text-gray-400 font-bold uppercase">Grade Title</span>
                <div className="font-bold text-sm text-gray-900 dark:text-white">{grade.gradeName}</div>
                {grade.gradeNameAmharic && (
                  <div className="text-xs text-gray-500 font-serif">{grade.gradeNameAmharic}</div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Min (Step 1)</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white text-xs mt-1 block">
                    {Number(grade.minimumSalary).toLocaleString()} ETB
                  </span>
                </div>
                <div className="p-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/40">
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-bold uppercase">Midpoint (100%)</span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 text-xs mt-1 block">
                    {Number(grade.midpointSalary).toLocaleString()} ETB
                  </span>
                </div>
                <div className="p-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Max (Step 9)</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white text-xs mt-1 block">
                    {Number(grade.maximumSalary).toLocaleString()} ETB
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Transport</span>
                  <span className="font-mono font-bold text-amber-600 text-xs mt-0.5 block">
                    {Number(grade.transportAllowance).toLocaleString()} ETB
                  </span>
                </div>
                <div className="p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Housing</span>
                  <span className="font-mono font-bold text-purple-600 text-xs mt-0.5 block">
                    {Number(grade.housingAllowance).toLocaleString()} ETB
                  </span>
                </div>
                <div className="p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Telecom</span>
                  <span className="font-mono font-bold text-blue-600 text-xs mt-0.5 block">
                    {Number(grade.communicationAllowance).toLocaleString()} ETB
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Education Req.</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{grade.minimumEducation}</span>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Min Experience</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">{grade.minExperienceYears} Years</span>
                </div>
              </div>

              {grade.competencyProfile && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase mb-1">Competency Benchmark</span>
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{grade.competencyProfile}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteSalaryGradeScaleButton({ id, gradeName }: { id: string; gradeName: string }) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete salary grade scale "${gradeName}"? This action cannot be undone.`)) return;
    setLoading(true);
    try {
      const res = await deleteSalaryGradeScale(id);
      if (!res.success) {
        alert(res.error || "Failed to delete salary grade scale");
      }
    } catch (err: any) {
      alert(err.message || "Failed to delete salary grade scale");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-50"
      title={`Delete salary grade: ${gradeName}`}
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}
