"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createEmployee,
  updateEmployee,
  toggleEmployeeStatus,
  recordEmployeeTransfer,
  recordDisciplinaryAction,
} from "./actions";
import {
  UserPlus,
  Edit,
  X,
  AlertTriangle,
  Users,
  ShieldAlert,
  ArrowRightLeft,
  Briefcase,
  GraduationCap,
  CreditCard,
  Building2,
  CheckCircle2,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { EthiopianDatePicker } from "@/components/common/EthiopianDatePicker";

export interface EmployeeModalData {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  gender: string | null;
  department: string;
  position: string;
  basicSalary: number;
  employmentType: string;
  hireDate: string;
  grade: string | null;
  scale: string | null;
  tinNumber: string | null;
  pensionId: string | null;
  bankAccount: string | null;
  educationLevel: string | null;
  fieldOfStudy: string | null;
  emergencyContact: string | null;
  status: string;
}

export function AddEmployeeModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createEmployee(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to onboard employee.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        <UserPlus className="w-4 h-4" />
        Onboard Employee
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Onboard Construction Employee
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Personnel Master, Grade Scale & Statutory Withholding Credentials
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick vs Full Console Callout */}
            <div className="mt-3 p-2.5 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                Need full multi-card registration with live Ethiopian tax calculations?
              </span>
              <Link
                href="/hr/directory/new"
                onClick={() => setIsOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shadow-2xs transition flex items-center gap-1"
              >
                <span>Full Wizard</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Section 1: Basic Identity */}
              <div>
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  1. Personal Identity &amp; Designation
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      First Name *
                    </label>
                    <input
                      type="text"
                      name="firstName"
                      required
                      placeholder="e.g. Almaz"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      name="lastName"
                      required
                      placeholder="e.g. Tesfaye"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Full Name in Amharic
                    </label>
                    <input
                      type="text"
                      name="nameAmharic"
                      placeholder="ምሳሌ፡ አልማዝ ተስፋዬ"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Employee Code *
                    </label>
                    <input
                      type="text"
                      name="employeeCode"
                      required
                      placeholder="e.g. EMP-008"
                      className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 uppercase"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Department *
                    </label>
                    <select
                      name="department"
                      required
                      defaultValue="Engineering & Technical Services"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                    >
                      <option value="Engineering & Technical Services">Engineering &amp; Technical Services (ኢንጂነሪንግ)</option>
                      <option value="Operations & Construction Management">Operations &amp; Construction Management (ኦፕሬሽንስ)</option>
                      <option value="Plant & Equipment Maintenance">Plant &amp; Equipment Maintenance (ፕላንትና መሣሪያዎች)</option>
                      <option value="Finance & Accounts Administration">Finance &amp; Accounts Administration (ፋይናንስ)</option>
                      <option value="Supply Chain & Procurement">Supply Chain &amp; Procurement (አቅርቦትና ግዥ)</option>
                      <option value="Human Resources & Administration">Human Resources &amp; Administration (ሰው ኃይል)</option>
                      <option value="Health, Safety & Environment">Health, Safety &amp; Environment (HSE - ጤናና ደህንነት)</option>
                      <option value="Quality Assurance & Testing">Quality Assurance &amp; Testing (የጥራት ቁጥጥር)</option>
                      <option value="Legal & Contract Administration">Legal &amp; Contract Administration (ሕግና ኮንትራት)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Position / Job Title *
                    </label>
                    <input
                      type="text"
                      name="position"
                      required
                      placeholder="e.g. Structural Site Engineer"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Employment Type
                    </label>
                    <select
                      name="employmentType"
                      defaultValue="PERMANENT"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                    >
                      <option value="PERMANENT">Permanent Staff</option>
                      <option value="TEMPORARY">Temporary Project Contract</option>
                      <option value="APPRENTICE">Graduate Apprentice</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Compensation & Grade */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  2. Remuneration, Grade Scale & Date
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Basic Salary (ETB) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="basicSalary"
                      required
                      placeholder="35000.00"
                      className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Job Grade
                    </label>
                    <input
                      type="text"
                      name="grade"
                      placeholder="e.g. G-6"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Salary Step Scale
                    </label>
                    <input
                      type="text"
                      name="scale"
                      placeholder="e.g. S-3"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="col-span-1 sm:col-span-2">
                    <EthiopianDatePicker
                      name="hireDate"
                      label="Hire Date (የተቀጠረበት ቀን)"
                      required
                      defaultValue={new Date().toISOString().split("T")[0]}
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Statutory Credentials */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  3. Statutory TIN, Pension ID & Bank Account
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      MoREV Tax TIN Number
                    </label>
                    <input
                      type="text"
                      name="tinNumber"
                      placeholder="e.g. TIN-00918294"
                      className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      POEPA Pension Scheme ID
                    </label>
                    <input
                      type="text"
                      name="pensionId"
                      placeholder="e.g. PEN-8829"
                      className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Bank & Account No.
                    </label>
                    <input
                      type="text"
                      name="bankAccount"
                      placeholder="e.g. CBE-10004928172"
                      className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Academic Qualifications & Emergency */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  4. Academic Qualifications & Emergency Contact
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Education Level
                    </label>
                    <input
                      type="text"
                      name="educationLevel"
                      placeholder="e.g. BSc Civil Engineering"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Field of Study
                    </label>
                    <input
                      type="text"
                      name="fieldOfStudy"
                      placeholder="e.g. Construction Technology"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Emergency Contact (Name / Phone)
                    </label>
                    <input
                      type="text"
                      name="emergencyContact"
                      placeholder="e.g. Aster Bekele (0911-223344)"
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Saving Employee..." : "Complete Onboarding"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditEmployeeModal({ employee }: { employee: EmployeeModalData }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateEmployee(employee.id, formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update employee.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        title="Edit Employee Master File"
      >
        <Edit className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Personnel Record: {employee.employeeCode}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {employee.firstName} {employee.lastName} • {employee.department}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    required
                    defaultValue={employee.firstName}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    required
                    defaultValue={employee.lastName}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Department *
                  </label>
                  <select
                    name="department"
                    required
                    defaultValue={employee.department}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Operations">Operations & Plant</option>
                    <option value="Quality & HSE">Quality & HSE</option>
                    <option value="Finance">Finance & Accounting</option>
                    <option value="Logistics">Logistics & Supply Chain</option>
                    <option value="HR & Legal">HR & Legal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Position *
                  </label>
                  <input
                    type="text"
                    name="position"
                    required
                    defaultValue={employee.position}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Employment Type
                  </label>
                  <select
                    name="employmentType"
                    defaultValue={employee.employmentType}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="PERMANENT">Permanent Staff</option>
                    <option value="TEMPORARY">Temporary Project Contract</option>
                    <option value="APPRENTICE">Graduate Apprentice</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Basic Monthly Salary (ETB) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="basicSalary"
                    required
                    defaultValue={employee.basicSalary}
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Job Grade
                  </label>
                  <input
                    type="text"
                    name="grade"
                    defaultValue={employee.grade || ""}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Salary Step Scale
                  </label>
                  <input
                    type="text"
                    name="scale"
                    defaultValue={employee.scale || ""}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    MoREV TIN Number
                  </label>
                  <input
                    type="text"
                    name="tinNumber"
                    defaultValue={employee.tinNumber || ""}
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    POEPA Pension ID
                  </label>
                  <input
                    type="text"
                    name="pensionId"
                    defaultValue={employee.pensionId || ""}
                    className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Bank Account No.
                  </label>
                  <input
                    type="text"
                    name="bankAccount"
                    defaultValue={employee.bankAccount || ""}
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Education Level
                  </label>
                  <input
                    type="text"
                    name="educationLevel"
                    defaultValue={employee.educationLevel || ""}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Emergency Contact
                  </label>
                  <input
                    type="text"
                    name="emergencyContact"
                    defaultValue={employee.emergencyContact || ""}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EmployeeStatusButton({
  employeeId,
  currentStatus,
}: {
  employeeId: string;
  currentStatus: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleStatusChange = (newStatus: string) => {
    if (newStatus === currentStatus) return;
    startTransition(async () => {
      await toggleEmployeeStatus(employeeId, newStatus);
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800";
      case "ON_LEAVE":
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800";
      case "TERMINATED":
        return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
    }
  };

  const getDotColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-emerald-500";
      case "ON_LEAVE":
        return "bg-amber-500";
      case "TERMINATED":
        return "bg-rose-500";
      default:
        return "bg-slate-400";
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border shadow-2xs transition-all ${getStatusColor(
        currentStatus
      )}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${getDotColor(currentStatus)}`} />
      <select
        value={currentStatus}
        disabled={isPending}
        onChange={(e) => handleStatusChange(e.target.value)}
        className="bg-transparent text-xs font-semibold cursor-pointer focus:outline-hidden disabled:opacity-50 py-0.5 pr-1"
      >
        <option value="ACTIVE" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Active</option>
        <option value="ON_LEAVE" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">On Leave</option>
        <option value="TERMINATED" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">Terminated</option>
      </select>
    </div>
  );
}

export function TransferEmployeeModal({
  employeeId,
  employeeName,
  currentDepartment,
}: {
  employeeId: string;
  employeeName: string;
  currentDepartment: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await recordEmployeeTransfer(employeeId, formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to record transfer.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition-colors cursor-pointer"
      >
        <ArrowRightLeft className="w-3.5 h-3.5" />
        Transfer Site / Dept
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Record Site / Department Transfer
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 rounded-lg text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1">
                  Employee: <strong>{employeeName}</strong>
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400 block">
                  Current Department: <strong>{currentDepartment}</strong>
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  New Department / Project Site *
                </label>
                <input
                  type="text"
                  name="newDepartment"
                  required
                  placeholder="e.g. Awash Bridge Site Office"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  New Position (Leave blank if unchanged)
                </label>
                <input
                  type="text"
                  name="newPosition"
                  placeholder="e.g. Resident Section Engineer"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Transfer Rationale / Order Ref
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="e.g. Site mobilization per PM Office Directive"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
                >
                  {isPending ? "Recording..." : "Execute Transfer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DisciplinaryModal({
  employeeId,
  employeeName,
}: {
  employeeId: string;
  employeeName: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await recordDisciplinaryAction(employeeId, formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to record disciplinary action.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 transition-colors cursor-pointer"
      >
        <ShieldAlert className="w-3.5 h-3.5" />
        Record Sanction
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Record Disciplinary Sanction
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 rounded-lg text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1">
                Employee: <strong>{employeeName}</strong>
              </span>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Sanction Classification *
                </label>
                <select
                  name="sanctionType"
                  required
                  defaultValue="Written Reprimand"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                >
                  <option value="Verbal Counseling">Verbal Counseling (Documented)</option>
                  <option value="Written Reprimand">Formal Written Reprimand</option>
                  <option value="Suspension">Temporary Disciplinary Suspension</option>
                  <option value="Final Warning">Final Employment Warning</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Incident Narrative & Policy Citation *
                </label>
                <textarea
                  name="incidentDetails"
                  required
                  rows={3}
                  placeholder="e.g. Failure to enforce PPE standards at excavation zone per Safety Code Article 14"
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50"
                >
                  {isPending ? "Recording..." : "Log Sanction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
