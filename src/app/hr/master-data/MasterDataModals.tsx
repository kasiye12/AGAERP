"use client";

import React, { useState } from "react";
import {
  Plus,
  Trash2,
  X,
  Building2,
  Briefcase,
  Scale,
  MapPin,
  Users,
  FileText,
  AlertTriangle,
  Wrench,
  Edit2,
  Eye,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from "lucide-react";
import {
  createDepartment,
  updateDepartment,
  deleteDepartment,
  createDivision,
  updateDivision,
  deleteDivision,
  createJobPosition,
  updateJobPosition,
  deleteJobPosition,
  createSalaryGrade,
  updateSalaryGrade,
  deleteSalaryGrade,
  createWorkLocation,
  updateWorkLocation,
  deleteWorkLocation,
  createEmployeeGroup,
  updateEmployeeGroup,
  deleteEmployeeGroup,
  createEmployeeDocType,
  updateEmployeeDocType,
  deleteEmployeeDocType,
  createDisciplinaryType,
  updateDisciplinaryType,
  deleteDisciplinaryType,
  createMasterSkill,
  updateMasterSkill,
  deleteMasterSkill,
} from "./actions";

// Types matching master data
export interface MasterDepartment {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  division: string | null;
  headOfDepartment: string | null;
  costCenterCode: string | null;
  description: string | null;
  isActive: boolean;
  positionCount?: number;
}

export interface MasterDivision {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  note: string | null;
  departmentCode: string | null;
  departmentName?: string;
  departmentId: string | null;
  isActive: boolean;
}

export interface MasterPosition {
  id: string;
  code: string;
  title: string;
  titleAmharic: string | null;
  departmentId: string | null;
  departmentName?: string;
  gradeLevel: string | null;
  minSalary: number | null;
  maxSalary: number | null;
  educationRequirement: string | null;
  experienceYears: number | null;
  jobType: string;
  description: string | null;
  isActive: boolean;
}

export interface MasterGrade {
  id: string;
  code: string;
  name: string;
  minBasicSalary: number;
  midBasicSalary: number;
  maxBasicSalary: number;
  transportAllowance: number;
  responsibilityAllowance: number;
  description: string | null;
  isActive: boolean;
}

export interface MasterLocation {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  region: string | null;
  locationType: string;
  siteAllowancePercent: number;
  address: string | null;
  isActive: boolean;
}

export interface MasterGroup {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  pensionApplicable: boolean;
  overtimeApplicable: boolean;
  leaveAccrualApplicable: boolean;
  noticePeriodDays: number;
  isActive: boolean;
}

export interface MasterDocType {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  category: string;
  isMandatory: boolean;
  hasExpiry: boolean;
  isActive: boolean;
}

export interface MasterDisciplinary {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  severity: string;
  labourLawArticle: string | null;
  description: string | null;
  isActive: boolean;
}

export interface MasterSkill {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string | null;
  isActive: boolean;
}

// ==========================================
// 1. DEPARTMENT MODALS (Add, Edit, View)
// ==========================================

export function AddDepartmentModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await createDepartment(fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create department");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add Department</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Create New Department (አዲስ መምሪያ)
                  </h3>
                  <p className="text-xs text-gray-500">Organizational business unit & cost center</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Department Code:
                  </label>
                  <input
                    name="code"
                    required
                    placeholder="e.g. DEP-ENG"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Cost Center Code:
                  </label>
                  <input
                    name="costCenterCode"
                    placeholder="e.g. CC-101"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Department Name (English):
                </label>
                <input
                  name="name"
                  required
                  placeholder="e.g. Civil Engineering & Technical Office"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የመምሪያው ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  placeholder="ምሳሌ: የሲቪል ምህንድስና እና ቴክኒክ መምሪያ"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Corporate Division:
                  </label>
                  <select
                    name="division"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="Operations Division">Operations Division</option>
                    <option value="Corporate Administration Division">Corporate Administration Division</option>
                    <option value="Technical & Logistics Division">Technical & Logistics Division</option>
                    <option value="Executive Office">Executive Office</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Head of Department:
                  </label>
                  <input
                    name="headOfDepartment"
                    placeholder="e.g. Eng. Dawit Tadesse"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Scope & Responsibilities:
                </label>
                <textarea
                  name="description"
                  rows={2}
                  placeholder="Primary functional charter and departmental mandate..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditDepartmentModal({ department }: { department: MasterDepartment }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await updateDepartment(department.id, fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to update department");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit department"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Edit Department: {department.name}
                  </h3>
                  <p className="text-xs text-gray-500">Update code, division, cost center, and head</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Department Code:
                  </label>
                  <input
                    name="code"
                    required
                    defaultValue={department.code}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Cost Center Code:
                  </label>
                  <input
                    name="costCenterCode"
                    defaultValue={department.costCenterCode || ""}
                    placeholder="e.g. CC-101"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Department Name (English):
                </label>
                <input
                  name="name"
                  required
                  defaultValue={department.name}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የመምሪያው ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  defaultValue={department.nameAmharic || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Corporate Division:
                  </label>
                  <select
                    name="division"
                    defaultValue={department.division || "Operations Division"}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="Operations Division">Operations Division</option>
                    <option value="Corporate Administration Division">Corporate Administration Division</option>
                    <option value="Technical & Logistics Division">Technical & Logistics Division</option>
                    <option value="Executive Office">Executive Office</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Head of Department:
                  </label>
                  <input
                    name="headOfDepartment"
                    defaultValue={department.headOfDepartment || ""}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Status:
                  </label>
                  <select
                    name="isActive"
                    defaultValue={department.isActive ? "true" : "false"}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Scope & Responsibilities:
                </label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={department.description || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Update Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewDepartmentModal({ department }: { department: MasterDepartment }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
        title="View department details"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-lg">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Department Master File
                  </h3>
                  <span className="font-mono text-xs font-bold text-blue-600">
                    {department.code}
                  </span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  English Designation
                </span>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  {department.name}
                </div>
                {department.nameAmharic && (
                  <div className="text-xs text-gray-500 font-serif">
                    {department.nameAmharic}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Division</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{department.division || "General"}</span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Cost Center</span>
                  <span className="font-mono font-bold text-purple-600">{department.costCenterCode || "None"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Head of Department</span>
                  <span className="font-medium text-gray-900 dark:text-white">{department.headOfDepartment || "Unassigned"}</span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Status</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block mt-0.5 ${department.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-gray-100 text-gray-600"}`}>
                    {department.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>
              </div>

              {department.description && (
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                    Charter & Responsibilities
                  </span>
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                    {department.description}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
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

// ==========================================
// 1B. DIVISION MODALS (Add, Edit, View)
// ==========================================

export function AddDivisionModal({ departments }: { departments?: { code: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    try {
      await createDivision(formData);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create division");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        Add Division (አዲስ ክፍል)
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                Register New Division (አዲስ የሥራ ክፍል መመዝገቢያ)
              </h3>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Division Code (የክፍል ኮድ) *:
                  </label>
                  <input
                    name="code"
                    required
                    placeholder="e.g. DIV0201"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Parent Department *:
                  </label>
                  <select
                    name="departmentCode"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="">Select Department...</option>
                    {departments?.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Division Name (English) *:
                </label>
                <input
                  name="name"
                  required
                  placeholder="e.g. Project Support and Coordination Division"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የክፍሉ ስም (በአማርኛ) / Note:
                </label>
                <input
                  name="nameAmharic"
                  placeholder="ምሳሌ: የፕሮጀክት ድጋፍ እና ማስተባበሪያ ክፍል"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Operational Scope & Note:
                </label>
                <textarea
                  name="note"
                  rows={2}
                  placeholder="Operational responsibilities, scope, and coordination duties..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Division"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditDivisionModal({
  division,
  departments,
}: {
  division: MasterDivision;
  departments?: { code: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    try {
      await updateDivision(division.id, formData);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to update division");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit Division"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-blue-600" />
                Edit Division: {division.code}
              </h3>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Division Code *:
                  </label>
                  <input
                    name="code"
                    required
                    defaultValue={division.code}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Parent Department:
                  </label>
                  <select
                    name="departmentCode"
                    defaultValue={division.departmentCode || ""}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="">Select Department...</option>
                    {departments?.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Division Name (English) *:
                </label>
                <input
                  name="name"
                  required
                  defaultValue={division.name}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የክፍሉ ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  defaultValue={division.nameAmharic || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Note / Description:
                </label>
                <textarea
                  name="note"
                  rows={2}
                  defaultValue={division.note || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  name="isActive"
                  value="true"
                  defaultChecked={division.isActive}
                  id={`div-active-${division.id}`}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor={`div-active-${division.id}`} className="font-semibold text-gray-700 dark:text-gray-300">
                  Active Operational Division (ንቁ የሥራ ክፍል)
                </label>
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Update Division"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewDivisionModal({ division }: { division: MasterDivision }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
        title="View Division Details"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white">{division.name}</h3>
                  <p className="text-[11px] font-mono text-gray-500">{division.code}</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">Amharic Name:</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{division.nameAmharic || "N/A"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Parent Department:</span>
                  <span className="font-semibold text-blue-600">{division.departmentCode || "N/A"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status:</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${division.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300" : "bg-gray-100 text-gray-600"}`}>
                    {division.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>

              {division.note && (
                <div>
                  <h4 className="font-bold text-gray-700 dark:text-gray-300 mb-1">Operational Scope & Note:</h4>
                  <p className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 italic">
                    {division.note}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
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

// ==========================================
// 2. JOB POSITION MODALS (Add, Edit, View)
// ==========================================

export function AddPositionModal({ departments }: { departments: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await createJobPosition(fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create position");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add Job Position</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Create Job Position / Role (የሥራ መደብ)
                  </h3>
                  <p className="text-xs text-gray-500">Designation, department link, and salary band</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Position Code:
                  </label>
                  <input
                    name="code"
                    required
                    placeholder="e.g. POS-RE"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Assigned Department:
                  </label>
                  <select
                    name="departmentId"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="">-- Select Department --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Job Title (English):
                </label>
                <input
                  name="title"
                  required
                  placeholder="e.g. Resident Project Engineer"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የሥራ መደብ መጠሪያ (በአማርኛ):
                </label>
                <input
                  name="titleAmharic"
                  placeholder="ምሳሌ: ነዋሪ መሐንዲስ"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Grade Level:
                  </label>
                  <input
                    name="gradeLevel"
                    placeholder="e.g. Grade X"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Min Basic (ETB):
                  </label>
                  <input
                    name="minSalary"
                    type="number"
                    step="100"
                    placeholder="45000"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Max Basic (ETB):
                  </label>
                  <input
                    name="maxSalary"
                    type="number"
                    step="100"
                    placeholder="65000"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Min Experience (Years):
                  </label>
                  <input
                    name="experienceYears"
                    type="number"
                    defaultValue={3}
                    min={0}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Job Type:
                  </label>
                  <select
                    name="jobType"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="FULL_TIME">Full Time (ቋሚ)</option>
                    <option value="CONTRACT">Project Contract (ኮንትራት)</option>
                    <option value="CASUAL">Daily Labor (የቀን)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Required Educational Qualification:
                </label>
                <input
                  name="educationRequirement"
                  placeholder="e.g. BSc in Civil Engineering or Construction Technology"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Position"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditPositionModal({
  position,
  departments,
}: {
  position: MasterPosition;
  departments: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await updateJobPosition(position.id, fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to update position");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit job position"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-purple-50 dark:bg-purple-950 text-purple-600 rounded-lg">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Edit Position: {position.title}
                  </h3>
                  <p className="text-xs text-gray-500">Update designation, qualifications, and pay bracket</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Position Code:
                  </label>
                  <input
                    name="code"
                    required
                    defaultValue={position.code}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Assigned Department:
                  </label>
                  <select
                    name="departmentId"
                    defaultValue={position.departmentId || ""}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="">-- Select Department --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Job Title (English):
                </label>
                <input
                  name="title"
                  required
                  defaultValue={position.title}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የሥራ መደብ መጠሪያ (በአማርኛ):
                </label>
                <input
                  name="titleAmharic"
                  defaultValue={position.titleAmharic || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Grade Level:
                  </label>
                  <input
                    name="gradeLevel"
                    defaultValue={position.gradeLevel || ""}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Min Basic (ETB):
                  </label>
                  <input
                    name="minSalary"
                    type="number"
                    step="100"
                    defaultValue={position.minSalary ?? ""}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Max Basic (ETB):
                  </label>
                  <input
                    name="maxSalary"
                    type="number"
                    step="100"
                    defaultValue={position.maxSalary ?? ""}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Min Exp (Yrs):
                  </label>
                  <input
                    name="experienceYears"
                    type="number"
                    defaultValue={position.experienceYears ?? 3}
                    min={0}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Job Type:
                  </label>
                  <select
                    name="jobType"
                    defaultValue={position.jobType}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="FULL_TIME">Full Time</option>
                    <option value="CONTRACT">Project Contract</option>
                    <option value="CASUAL">Daily Labor</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Status:
                  </label>
                  <select
                    name="isActive"
                    defaultValue={position.isActive ? "true" : "false"}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Required Educational Qualification:
                </label>
                <input
                  name="educationRequirement"
                  defaultValue={position.educationRequirement || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Update Position"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewPositionModal({ position }: { position: MasterPosition }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
        title="View position profile"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-purple-50 dark:bg-purple-950 text-purple-600 rounded-lg">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Job Position Profile
                  </h3>
                  <span className="font-mono text-xs font-bold text-purple-600">
                    {position.code}
                  </span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Job Title
                </span>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  {position.title}
                </div>
                {position.titleAmharic && (
                  <div className="text-xs text-gray-500 font-serif">
                    {position.titleAmharic}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Department</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{position.departmentName || "Unassigned"}</span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Grade Level</span>
                  <span className="font-mono font-bold text-blue-600">{position.gradeLevel || "Not Set"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Salary Band</span>
                  <span className="font-mono font-bold text-emerald-600">
                    {position.minSalary ? `${position.minSalary.toLocaleString()} - ${position.maxSalary?.toLocaleString()} ETB` : "Market Standard"}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Min Experience</span>
                  <span className="font-medium text-gray-900 dark:text-white">{position.experienceYears || 0} Years Required</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                  Required Qualification
                </span>
                <p className="text-gray-700 dark:text-gray-300 font-medium">
                  {position.educationRequirement || "Standard Degree / Technical Certification"}
                </p>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-gray-400">Employment Contract: <strong>{position.jobType}</strong></span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${position.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-gray-100 text-gray-600"}`}>
                  {position.isActive ? "ACTIVE" : "INACTIVE"}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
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

// ==========================================
// 3. SALARY GRADE MODALS (Add, Edit, View)
// ==========================================

export function AddGradeModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await createSalaryGrade(fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create grade");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add Salary Grade</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-lg">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Create Pay Grade (የደመወዝ ደረጃ)
                  </h3>
                  <p className="text-xs text-gray-500">Statutory salary band, transport & responsibility allowances</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Grade Code:
                  </label>
                  <input
                    name="code"
                    required
                    placeholder="e.g. GRD-10"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Grade Title:
                  </label>
                  <input
                    name="name"
                    required
                    placeholder="e.g. Grade X - Resident Engineer"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Min Basic:
                  </label>
                  <input
                    name="minBasicSalary"
                    type="number"
                    step="100"
                    required
                    placeholder="48000"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Mid Basic:
                  </label>
                  <input
                    name="midBasicSalary"
                    type="number"
                    step="100"
                    required
                    placeholder="58000"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Max Basic:
                  </label>
                  <input
                    name="maxBasicSalary"
                    type="number"
                    step="100"
                    required
                    placeholder="68000"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Transport Allowance (Exempt):
                  </label>
                  <input
                    name="transportAllowance"
                    type="number"
                    defaultValue={2200}
                    step="50"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Responsibility Allowance (Taxable):
                  </label>
                  <input
                    name="responsibilityAllowance"
                    type="number"
                    defaultValue={0}
                    step="100"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Grade Scope & Description:
                </label>
                <textarea
                  name="description"
                  rows={2}
                  placeholder="Target roles, seniority, and promotion criteria..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Grade"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditGradeModal({ grade }: { grade: MasterGrade }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await updateSalaryGrade(grade.id, fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to update salary grade");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit pay grade"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-lg">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Edit Pay Grade: {grade.code}
                  </h3>
                  <p className="text-xs text-gray-500">Update Min/Mid/Max brackets and allowances</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Grade Code:
                  </label>
                  <input
                    name="code"
                    required
                    defaultValue={grade.code}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Grade Title:
                  </label>
                  <input
                    name="name"
                    required
                    defaultValue={grade.name}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Min Basic:
                  </label>
                  <input
                    name="minBasicSalary"
                    type="number"
                    step="100"
                    required
                    defaultValue={grade.minBasicSalary}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Mid Basic:
                  </label>
                  <input
                    name="midBasicSalary"
                    type="number"
                    step="100"
                    required
                    defaultValue={grade.midBasicSalary}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Max Basic:
                  </label>
                  <input
                    name="maxBasicSalary"
                    type="number"
                    step="100"
                    required
                    defaultValue={grade.maxBasicSalary}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Transport (Exempt):
                  </label>
                  <input
                    name="transportAllowance"
                    type="number"
                    defaultValue={grade.transportAllowance}
                    step="50"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Respo. Allowance:
                  </label>
                  <input
                    name="responsibilityAllowance"
                    type="number"
                    defaultValue={grade.responsibilityAllowance}
                    step="100"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Status:
                  </label>
                  <select
                    name="isActive"
                    defaultValue={grade.isActive ? "true" : "false"}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Grade Scope & Description:
                </label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={grade.description || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Update Grade"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewGradeModal({ grade }: { grade: MasterGrade }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
        title="View grade specification"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-lg">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Salary Grade Scale Specification
                  </h3>
                  <span className="font-mono text-xs font-bold text-emerald-600">
                    {grade.code}
                  </span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Grade Title
                </span>
                <div className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">
                  {grade.name}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Min (Step 1)</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white text-xs mt-1 block">
                    {grade.minBasicSalary.toLocaleString()} ETB
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/40">
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-bold uppercase">Midpoint (100%)</span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 text-xs mt-1 block">
                    {grade.midBasicSalary.toLocaleString()} ETB
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Max (Step 9)</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white text-xs mt-1 block">
                    {grade.maxBasicSalary.toLocaleString()} ETB
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Transport Allowance</span>
                  <span className="font-mono font-bold text-amber-600 text-xs">
                    {grade.transportAllowance.toLocaleString()} ETB
                  </span>
                  <span className="text-[9px] text-emerald-600 block">(&le; 2,200 ETB Tax-Exempt)</span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Responsibility Allow.</span>
                  <span className="font-mono font-bold text-purple-600 text-xs">
                    {grade.responsibilityAllowance.toLocaleString()} ETB
                  </span>
                  <span className="text-[9px] text-gray-400 block">(Fully Taxable at Source)</span>
                </div>
              </div>

              {grade.description && (
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                    Benchmark & Competency Scope
                  </span>
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                    {grade.description}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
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

// ==========================================
// 4. WORK LOCATION MODALS (Add, Edit, View)
// ==========================================

export function AddLocationModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await createWorkLocation(fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create location");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add Work Location</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-50 dark:bg-amber-950 text-amber-600 rounded-lg">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Create Work Location / Site (የሥራ ቦታ)
                  </h3>
                  <p className="text-xs text-gray-500">Project camp, depot, regional hub, or HQ office</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Location Code:
                  </label>
                  <input
                    name="code"
                    required
                    placeholder="e.g. LOC-AWASH"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Location Type:
                  </label>
                  <select
                    name="locationType"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="PROJECT_SITE">Project Site (የሳይት ካምፕ)</option>
                    <option value="HEAD_OFFICE">Head Office (ዋና መ/ቤት)</option>
                    <option value="CENTRAL_WORKSHOP">Central Workshop (ማዕከላዊ ጋራዥ)</option>
                    <option value="REGIONAL_DEPOT">Regional Depot (ክልላዊ ዴፖ)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Location Name (English):
                </label>
                <input
                  name="name"
                  required
                  placeholder="e.g. Awash River Basin Bridge Construction Site"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የሳይቱ ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  placeholder="ምሳሌ: አዋሽ ወንዝ ድልድይ ኮንስትራክሽን ሳይት"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Region / Zone:
                  </label>
                  <input
                    name="region"
                    placeholder="e.g. Afar / Oromia"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Site Hardship Allowance (%):
                  </label>
                  <input
                    name="siteAllowancePercent"
                    type="number"
                    step="0.5"
                    defaultValue={0}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Physical Site Address & Station:
                </label>
                <input
                  name="address"
                  placeholder="e.g. Metehara - Awash Junction Highway, Station 42+500"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Location"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditLocationModal({ location }: { location: MasterLocation }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await updateWorkLocation(location.id, fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to update location");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit work location"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-50 dark:bg-amber-950 text-amber-600 rounded-lg">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Edit Location: {location.name}
                  </h3>
                  <p className="text-xs text-gray-500">Update code, region, type, and site allowance</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Location Code:
                  </label>
                  <input
                    name="code"
                    required
                    defaultValue={location.code}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Location Type:
                  </label>
                  <select
                    name="locationType"
                    defaultValue={location.locationType}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="PROJECT_SITE">Project Site (የሳይት ካምፕ)</option>
                    <option value="HEAD_OFFICE">Head Office (ዋና መ/ቤት)</option>
                    <option value="CENTRAL_WORKSHOP">Central Workshop (ማዕከላዊ ጋራዥ)</option>
                    <option value="REGIONAL_DEPOT">Regional Depot (ክልላዊ ዴፖ)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Location Name (English):
                </label>
                <input
                  name="name"
                  required
                  defaultValue={location.name}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የሳይቱ ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  defaultValue={location.nameAmharic || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Region:
                  </label>
                  <input
                    name="region"
                    defaultValue={location.region || ""}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Hardship %:
                  </label>
                  <input
                    name="siteAllowancePercent"
                    type="number"
                    step="0.5"
                    defaultValue={location.siteAllowancePercent}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Status:
                  </label>
                  <select
                    name="isActive"
                    defaultValue={location.isActive ? "true" : "false"}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Address / Highway Chainage:
                </label>
                <input
                  name="address"
                  defaultValue={location.address || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Update Location"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewLocationModal({ location }: { location: MasterLocation }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
        title="View location details"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-50 dark:bg-amber-950 text-amber-600 rounded-lg">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Work Location Master Profile
                  </h3>
                  <span className="font-mono text-xs font-bold text-amber-600">
                    {location.code}
                  </span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Location / Camp Name
                </span>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  {location.name}
                </div>
                {location.nameAmharic && (
                  <div className="text-xs text-gray-500 font-serif">
                    {location.nameAmharic}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Deployment Type</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{location.locationType}</span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Region / State</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{location.region || "Unspecified"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Site Hardship Allowance</span>
                  <span className="font-mono font-bold text-emerald-600">+{location.siteAllowancePercent}% on Basic</span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Operational Status</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block mt-0.5 ${location.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-gray-100 text-gray-600"}`}>
                    {location.isActive ? "OPERATIONAL" : "DECOMMISSIONED"}
                  </span>
                </div>
              </div>

              {location.address && (
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                    Station Address & Chainage
                  </span>
                  <p className="text-gray-700 dark:text-gray-300">
                    {location.address}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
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

// ==========================================
// 5. EMPLOYEE GROUP MODALS (Add, Edit, View)
// ==========================================

export function AddGroupModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await createEmployeeGroup(fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create employee group");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add Employee Group</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-lg">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Create Employee Group (የሠራተኛ ምድብ)
                  </h3>
                  <p className="text-xs text-gray-500">Statutory benefits, POEPA pension, and notice rules</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Group Code:
                  </label>
                  <input
                    name="code"
                    required
                    placeholder="e.g. GRP-PERM"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Notice Period (Days):
                  </label>
                  <input
                    name="noticePeriodDays"
                    type="number"
                    defaultValue={30}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Group Name (English):
                </label>
                <input
                  name="name"
                  required
                  placeholder="e.g. Permanent Staff (POEPA Pensionable)"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የምድቡ ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  placeholder="ምሳሌ: ቋሚ ሠራተኛ (የጡረታ መዋጮ ያለው)"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="pensionApplicable" defaultChecked value="true" className="rounded text-blue-600" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">POEPA Pension</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="overtimeApplicable" defaultChecked value="true" className="rounded text-blue-600" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">Overtime Pay</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="leaveAccrualApplicable" defaultChecked value="true" className="rounded text-blue-600" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">Leave Accrual</span>
                </label>
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Group"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditGroupModal({ group }: { group: MasterGroup }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await updateEmployeeGroup(group.id, fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to update employee group");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit employee group"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-lg">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Edit Employee Group: {group.name}
                  </h3>
                  <p className="text-xs text-gray-500">Update pension, overtime eligibility, and notice period</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Group Code:
                  </label>
                  <input
                    name="code"
                    required
                    defaultValue={group.code}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Notice Period (Days):
                  </label>
                  <input
                    name="noticePeriodDays"
                    type="number"
                    defaultValue={group.noticePeriodDays}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Group Name (English):
                </label>
                <input
                  name="name"
                  required
                  defaultValue={group.name}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የምድቡ ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  defaultValue={group.nameAmharic || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="pensionApplicable" defaultChecked={group.pensionApplicable} value="true" className="rounded text-blue-600" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">POEPA Pension</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="overtimeApplicable" defaultChecked={group.overtimeApplicable} value="true" className="rounded text-blue-600" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">Overtime Pay</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="leaveAccrualApplicable" defaultChecked={group.leaveAccrualApplicable} value="true" className="rounded text-blue-600" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">Leave Accrual</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Status:
                  </label>
                  <select
                    name="isActive"
                    defaultValue={group.isActive ? "true" : "false"}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Update Group"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewGroupModal({ group }: { group: MasterGroup }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
        title="View group details"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-lg">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Employee Group Specification
                  </h3>
                  <span className="font-mono text-xs font-bold text-indigo-600">
                    {group.code}
                  </span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Group Title
                </span>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  {group.name}
                </div>
                {group.nameAmharic && (
                  <div className="text-xs text-gray-500 font-serif">
                    {group.nameAmharic}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">POEPA Pension</span>
                  <span className={`font-bold text-xs mt-1 block ${group.pensionApplicable ? "text-emerald-600" : "text-gray-400"}`}>
                    {group.pensionApplicable ? "Eligible (7%+11%)" : "Exempt"}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Overtime (OT)</span>
                  <span className={`font-bold text-xs mt-1 block ${group.overtimeApplicable ? "text-blue-600" : "text-gray-400"}`}>
                    {group.overtimeApplicable ? "Eligible (1.5x-2.5x)" : "Exempt"}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Leave Accrual</span>
                  <span className={`font-bold text-xs mt-1 block ${group.leaveAccrualApplicable ? "text-purple-600" : "text-gray-400"}`}>
                    {group.leaveAccrualApplicable ? "16+ Days" : "Non-accruing"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Statutory Notice</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white text-xs">
                    {group.noticePeriodDays} Days
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Status</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block mt-0.5 ${group.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-gray-100 text-gray-600"}`}>
                    {group.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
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

// ==========================================
// 6. EMPLOYEE DOC TYPE MODALS (Add, Edit, View)
// ==========================================

export function AddDocTypeModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await createEmployeeDocType(fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create document type");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add Document Type</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Create Document Type (የሰነድ ዓይነት)
                  </h3>
                  <p className="text-xs text-gray-500">Employee dossier checklist, mandatory status, expiry</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Doc Type Code:
                  </label>
                  <input
                    name="code"
                    required
                    placeholder="e.g. DOC-NATID"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Category:
                  </label>
                  <select
                    name="category"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="IDENTIFICATION">Identification (መታወቂያ)</option>
                    <option value="EDUCATIONAL">Educational Qualification (ትምህርት)</option>
                    <option value="EXPERIENCE">Work Experience (የሥራ ልምድ)</option>
                    <option value="CONTRACT">Employment Contract (ውል)</option>
                    <option value="MEDICAL">Medical & Fitness (የጤና)</option>
                    <option value="OTHER">Other Dossier (ሌሎች)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Document Title (English):
                </label>
                <input
                  name="name"
                  required
                  placeholder="e.g. National ID / Fayda / Kebele Card"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የሰነዱ ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  placeholder="ምሳሌ: ብሔራዊ መታወቂያ / ፋይዳ / የቀበሌ መታወቂያ"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="isMandatory" value="true" className="rounded text-blue-600" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">Mandatory for Onboarding</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="hasExpiry" value="true" className="rounded text-blue-600" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">Requires Expiry Date Tracking</span>
                </label>
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Doc Type"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditDocTypeModal({ docType }: { docType: MasterDocType }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await updateEmployeeDocType(docType.id, fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to update document type");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit document type"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Edit Doc Type: {docType.name}
                  </h3>
                  <p className="text-xs text-gray-500">Update code, category, mandatory, and expiry status</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Doc Type Code:
                  </label>
                  <input
                    name="code"
                    required
                    defaultValue={docType.code}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Category:
                  </label>
                  <select
                    name="category"
                    defaultValue={docType.category}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="IDENTIFICATION">Identification (መታወቂያ)</option>
                    <option value="EDUCATIONAL">Educational Qualification (ትምህርት)</option>
                    <option value="EXPERIENCE">Work Experience (የሥራ ልምድ)</option>
                    <option value="CONTRACT">Employment Contract (ውል)</option>
                    <option value="MEDICAL">Medical & Fitness (የጤና)</option>
                    <option value="OTHER">Other Dossier (ሌሎች)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Document Title (English):
                </label>
                <input
                  name="name"
                  required
                  defaultValue={docType.name}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የሰነዱ ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  defaultValue={docType.nameAmharic || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="isMandatory" defaultChecked={docType.isMandatory} value="true" className="rounded text-blue-600" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">Mandatory for Onboarding</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="hasExpiry" defaultChecked={docType.hasExpiry} value="true" className="rounded text-blue-600" />
                  <span className="font-semibold text-gray-800 dark:text-gray-200">Requires Expiry Tracking</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Status:
                  </label>
                  <select
                    name="isActive"
                    defaultValue={docType.isActive ? "true" : "false"}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Update Doc Type"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewDocTypeModal({ docType }: { docType: MasterDocType }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
        title="View document type specifications"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Employee Document Specification
                  </h3>
                  <span className="font-mono text-xs font-bold text-blue-600">
                    {docType.code}
                  </span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Document Title
                </span>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  {docType.name}
                </div>
                {docType.nameAmharic && (
                  <div className="text-xs text-gray-500 font-serif">
                    {docType.nameAmharic}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Classification</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{docType.category}</span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Onboarding Requirement</span>
                  <span className={`font-bold text-xs ${docType.isMandatory ? "text-rose-600" : "text-gray-500"}`}>
                    {docType.isMandatory ? "Mandatory Document" : "Optional / Supporting"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Expiry Monitoring</span>
                  <span className={`font-bold text-xs ${docType.hasExpiry ? "text-amber-600" : "text-gray-500"}`}>
                    {docType.hasExpiry ? "Expiry Date Monitored" : "No Expiry Tracked"}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Status</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block mt-0.5 ${docType.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-gray-100 text-gray-600"}`}>
                    {docType.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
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

// ==========================================
// 7. DISCIPLINARY TYPE MODALS (Add, Edit, View)
// ==========================================

export function AddDisciplinaryModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await createDisciplinaryType(fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create disciplinary violation type");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add Disciplinary Type</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-rose-50 dark:bg-rose-950 text-rose-600 rounded-lg">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Create Disciplinary Type (የዲሲፕሊን ጥሰት)
                  </h3>
                  <p className="text-xs text-gray-500">Ethiopian Labour Proclamation No. 1156/2019 infraction</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Violation Code:
                  </label>
                  <input
                    name="code"
                    required
                    placeholder="e.g. DISC-ABSENT"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Severity Level:
                  </label>
                  <select
                    name="severity"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
                  >
                    <option value="LOW">Low (የቃል ማስጠንቀቂያ)</option>
                    <option value="MEDIUM">Medium (የጽሁፍ ማስጠንቀቂያ)</option>
                    <option value="HIGH">High (የደመወዝ ቅጣት / እገዳ)</option>
                    <option value="CRITICAL">Critical (ከሥራ ማሰናበት - Art. 27)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Violation Name (English):
                </label>
                <input
                  name="name"
                  required
                  placeholder="e.g. Unauthorized Consecutive Absence (> 5 Days)"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የጥሰቱ ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  placeholder="ምሳሌ: ያለፈቃድ ከ 5 ቀናት በላይ በተከታታይ ከሥራ መቅረት"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Labour Law Article Reference:
                </label>
                <input
                  name="labourLawArticle"
                  placeholder="e.g. Labour Proclamation No. 1156/2019 Art. 27(1)(a)"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Sanction & Consequences Description:
                </label>
                <textarea
                  name="description"
                  rows={2}
                  placeholder="Statutory prescribed disciplinary sanction, hearings, and termination rights..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Disciplinary Type"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditDisciplinaryModal({ disciplinary }: { disciplinary: MasterDisciplinary }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await updateDisciplinaryType(disciplinary.id, fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to update disciplinary type");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit disciplinary type"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-rose-50 dark:bg-rose-950 text-rose-600 rounded-lg">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Edit Disciplinary Type: {disciplinary.name}
                  </h3>
                  <p className="text-xs text-gray-500">Update severity, labor law article, and description</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Violation Code:
                  </label>
                  <input
                    name="code"
                    required
                    defaultValue={disciplinary.code}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Severity:
                  </label>
                  <select
                    name="severity"
                    defaultValue={disciplinary.severity}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Violation Name (English):
                </label>
                <input
                  name="name"
                  required
                  defaultValue={disciplinary.name}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  የጥሰቱ ስም (በአማርኛ):
                </label>
                <input
                  name="nameAmharic"
                  defaultValue={disciplinary.nameAmharic || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Labour Law Reference:
                  </label>
                  <input
                    name="labourLawArticle"
                    defaultValue={disciplinary.labourLawArticle || ""}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Status:
                  </label>
                  <select
                    name="isActive"
                    defaultValue={disciplinary.isActive ? "true" : "false"}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Description:
                </label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={disciplinary.description || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Update Type"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewDisciplinaryModal({ disciplinary }: { disciplinary: MasterDisciplinary }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
        title="View disciplinary violation details"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-rose-50 dark:bg-rose-950 text-rose-600 rounded-lg">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Disciplinary Violation Specification
                  </h3>
                  <span className="font-mono text-xs font-bold text-rose-600">
                    {disciplinary.code}
                  </span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Violation Characterization
                </span>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  {disciplinary.name}
                </div>
                {disciplinary.nameAmharic && (
                  <div className="text-xs text-gray-500 font-serif">
                    {disciplinary.nameAmharic}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Severity Classification</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block mt-0.5 ${disciplinary.severity === "CRITICAL" ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" : disciplinary.severity === "HIGH" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>
                    {disciplinary.severity}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Labour Proclamation Art.</span>
                  <span className="font-mono font-bold text-gray-800 dark:text-gray-200">
                    {disciplinary.labourLawArticle || "Company Internal Bye-law"}
                  </span>
                </div>
              </div>

              {disciplinary.description && (
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                    Sanctions & Prescribed Hearing Procedure
                  </span>
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                    {disciplinary.description}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-gray-400">Status:</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${disciplinary.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-gray-100 text-gray-600"}`}>
                  {disciplinary.isActive ? "ACTIVE" : "INACTIVE"}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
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

// ==========================================
// 8. MASTER SKILL MODALS (Add, Edit, View)
// ==========================================

export function AddSkillModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await createMasterSkill(fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to create skill");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Add Master Skill</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-teal-50 dark:bg-teal-950 text-teal-600 rounded-lg">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Create Master Skill / Competency (ሙያና ብቃት)
                  </h3>
                  <p className="text-xs text-gray-500">Technical certification, machinery operator, safety license</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Skill Code:
                  </label>
                  <input
                    name="code"
                    required
                    placeholder="e.g. SKL-EXCAV"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Category:
                  </label>
                  <select
                    name="category"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="TECHNICAL">Technical Engineering (ቴክኒካል)</option>
                    <option value="OPERATIONAL">Heavy Plant & Machinery (ማሽነሪ)</option>
                    <option value="SAFETY">OSH & Safety Certification (ደህንነት)</option>
                    <option value="LEADERSHIP">Project Leadership (አመራር)</option>
                    <option value="TRADES">Skilled Trades / Artisan (ሙያ)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Skill / License Name:
                </label>
                <input
                  name="name"
                  required
                  placeholder="e.g. Hydraulic Excavator Operator License (4th Grade)"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Skill Proficiency Description:
                </label>
                <textarea
                  name="description"
                  rows={2}
                  placeholder="Competency criteria, certification authority (e.g. ERA / TVET), and testing rules..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Skill"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditSkillModal({ skill }: { skill: MasterSkill }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await updateMasterSkill(skill.id, fd);
      setOpen(false);
    } catch (err: any) {
      alert(err.message || "Failed to update skill");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
        title="Edit skill"
      >
        <Edit2 className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-teal-50 dark:bg-teal-950 text-teal-600 rounded-lg">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Edit Skill: {skill.name}
                  </h3>
                  <p className="text-xs text-gray-500">Update code, category, and competency criteria</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Skill Code:
                  </label>
                  <input
                    name="code"
                    required
                    defaultValue={skill.code}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Category:
                  </label>
                  <select
                    name="category"
                    defaultValue={skill.category}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                  >
                    <option value="TECHNICAL">Technical Engineering</option>
                    <option value="OPERATIONAL">Heavy Plant & Machinery</option>
                    <option value="SAFETY">OSH & Safety Certification</option>
                    <option value="LEADERSHIP">Project Leadership</option>
                    <option value="TRADES">Skilled Trades / Artisan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Skill / License Name:
                </label>
                <input
                  name="name"
                  required
                  defaultValue={skill.name}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Status:
                  </label>
                  <select
                    name="isActive"
                    defaultValue={skill.isActive ? "true" : "false"}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-medium"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Skill Proficiency Description:
                </label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={skill.description || ""}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Update Skill"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewSkillModal({ skill }: { skill: MasterSkill }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
        title="View skill details"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-teal-50 dark:bg-teal-950 text-teal-600 rounded-lg">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    Master Skill / Competency Profile
                  </h3>
                  <span className="font-mono text-xs font-bold text-teal-600">
                    {skill.code}
                  </span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Skill / Competency Designation
                </span>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  {skill.name}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Classification</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{skill.category}</span>
                </div>
                <div className="p-2.5 rounded-lg border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] text-gray-400 block font-bold uppercase">Status</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block mt-0.5 ${skill.isActive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-gray-100 text-gray-600"}`}>
                    {skill.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>
              </div>

              {skill.description && (
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                    Proficiency Criteria & Licensing
                  </span>
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                    {skill.description}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl cursor-pointer"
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

// ==========================================
// 9. GENERIC DELETE ITEM BUTTON
// ==========================================

export function DeleteMasterItemButton({
  id,
  type,
  itemName,
}: {
  id: string;
  type:
    | "department"
    | "division"
    | "position"
    | "grade"
    | "location"
    | "group"
    | "docType"
    | "disciplinary"
    | "skill";
  itemName: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${itemName}"? This action cannot be undone.`)) return;
    setLoading(true);
    try {
      if (type === "department") await deleteDepartment(id);
      if (type === "division") await deleteDivision(id);
      if (type === "position") await deleteJobPosition(id);
      if (type === "grade") await deleteSalaryGrade(id);
      if (type === "location") await deleteWorkLocation(id);
      if (type === "group") await deleteEmployeeGroup(id);
      if (type === "docType") await deleteEmployeeDocType(id);
      if (type === "disciplinary") await deleteDisciplinaryType(id);
      if (type === "skill") await deleteMasterSkill(id);
    } catch (err: any) {
      alert(err.message || "Failed to delete item");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-50"
      title={`Delete ${type}: ${itemName}`}
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}
