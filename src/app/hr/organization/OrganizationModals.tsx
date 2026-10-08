"use client";

import React, { useState } from "react";
import { X, Building2, DollarSign, Award, Layers, Users } from "lucide-react";
import {
  createOrganizationUnit,
  createSalaryGradeScale,
} from "./actions";

export function NewOrgUnitModal({
  parentUnits,
  onClose,
}: {
  parentUnits: { id: string; name: string; code: string }[];
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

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
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Unit Code *</label>
              <input type="text" name="code" required placeholder="DEP-FIN" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Unit Type *</label>
              <select name="unitType" defaultValue="DEPARTMENT" className="w-full text-xs rounded border p-2 bg-transparent">
                <option value="DIVISION">Division (መምሪያ)</option>
                <option value="DEPARTMENT">Department (ክፍል)</option>
                <option value="PROJECT_SITE">Project Site (ሳይት)</option>
                <option value="SECTION">Section (ቡድን)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">English Name *</label>
            <input type="text" name="name" required placeholder="Financial Accounting Department" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Amharic Name *</label>
            <input type="text" name="nameAmharic" required placeholder="የፋይናንስ ሂሳብ ክፍል" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Parent Division</label>
            <select name="parentId" className="w-full text-xs rounded border p-2 bg-transparent">
              <option value="">-- Top-level / Division --</option>
              {parentUnits.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.code})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Head Position *</label>
              <input type="text" name="headPosition" required placeholder="Department Manager" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Head Employee Name</label>
              <input type="text" name="headEmployeeName" placeholder="Ato Solomon Kebede" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Staff Count Estimate</label>
            <input type="number" name="totalStaffCount" defaultValue="10" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting} className="px-3 py-1.5 text-xs rounded bg-blue-600 text-white font-bold">
              {submitting ? "Saving..." : "Create Unit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Add Salary Grade Band (HR-OM-014)
          </h3>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Grade Code *</label>
              <input type="text" name="gradeCode" required placeholder="GRADE-XI" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Min Experience (Yrs)</label>
              <input type="number" name="minExperienceYears" defaultValue="5" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Grade Name *</label>
            <input type="text" name="gradeName" required placeholder="Grade XI - Principal Consultant" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Amharic Name *</label>
            <input type="text" name="gradeNameAmharic" required placeholder="ደረጃ 11 - ዋና አማካሪ" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Min Salary *</label>
              <input type="number" step="0.01" name="minimumSalary" required placeholder="60000" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Midpoint *</label>
              <input type="number" step="0.01" name="midpointSalary" required placeholder="75000" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Max Salary *</label>
              <input type="number" step="0.01" name="maximumSalary" required placeholder="95000" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Transport Allow</label>
              <input type="number" step="0.01" name="transportAllowance" defaultValue="5000" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Housing Allow</label>
              <input type="number" step="0.01" name="housingAllowance" defaultValue="10000" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Telecom Allow</label>
              <input type="number" step="0.01" name="communicationAllowance" defaultValue="2000" className="w-full text-xs rounded border p-2 bg-transparent" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Minimum Education *</label>
            <input type="text" name="minimumEducation" required placeholder="BSc / MSc in Engineering" className="w-full text-xs rounded border p-2 bg-transparent" />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded bg-slate-100">Cancel</button>
            <button type="submit" disabled={submitting} className="px-3 py-1.5 text-xs rounded bg-blue-600 text-white font-bold">
              {submitting ? "Saving..." : "Create Grade Scale"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
