"use client";

import React, { useState, useTransition, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createEmployee,
  updateEmployee,
  deleteEmployee,
  toggleEmployeeStatus,
  recordEmployeeTransfer,
  recordDisciplinaryAction,
} from "./actions";
import {
  UserPlus,
  Edit,
  Trash2,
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
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { EmployeePhotoUploader } from "@/components/hr/EmployeePhotoUploader";
import { calculateRetirementInfo } from "@/lib/ethiopianPayrollTax";

export interface EmployeeModalData {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  nameAmharic?: string | null;
  photoUrl?: string | null;
  gender: string | null;
  division?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  basicSalary: number;
  employmentType: string;
  hireDate: string;
  dateOfBirth?: string | null;
  maritalStatus?: string | null;
  grade: string | null;
  scale: string | null;
  tinNumber: string | null;
  pensionId: string | null;
  bankAccount: string | null;
  educationLevel: string | null;
  fieldOfStudy: string | null;
  emergencyContact: string | null;
  status: string;
  isPensionExempt?: boolean;
  pensionExemptReason?: string | null;
  hasOtherCompanyPension?: boolean;
  employeePensionRate?: number;
  employerPensionRate?: number;
  retirementAge?: number;
  currentAge?: number | null;
  retirementDate?: string | null;
  daysUntilRetirement?: number | null;
  isRetirementReached?: boolean;
  isApproachingRetirement?: boolean;
}

export const CANONICAL_DIVISIONS = [
  "General Manager Office",
  "Project Support and Coordination Division",
  "Finance Department Division Head",
  "Contract Administration Division",
  "Technical Audit & Supervision Division",
  "Equipment Administration Division",
  "Equipment Maintenance Division",
  "Human Resource Management Division",
  "Human Resource Development Division",
  "Disbursement Division",
  "General Accounts Division",
  "Purchasing Division",
  "Supply Division",
  "Property Administration Division",
  "Legal Service Division",
  "Software and System Administration Division",
  "Hardware and Network Administration Division",
  "Internal Audit Division",
];

export const CANONICAL_DEPARTMENTS = [
  { code: "DEP001", name: "General Manager Office", division: "General Manager Office", nameAmharic: "ዋና ሥራ አስኪያጅ ቢሮ" },
  { code: "DEP002", name: "Engineering Department", division: "Project Support and Coordination Division", nameAmharic: "የምህንድስና መምሪያ" },
  { code: "DEP003", name: "Contract Administration Department", division: "Contract Administration Division", nameAmharic: "የኮንትራት አስተዳደር  መምሪያ" },
  { code: "DEP004", name: "Technical Audit and Supervision Department", division: "Technical Audit & Supervision Division", nameAmharic: "የቴክኒክ ኦዲት እና ቁጥጥር መምሪያ" },
  { code: "DEP005", name: "Equipment Administration and Maintenance Department", division: "Equipment Maintenance Division", nameAmharic: "የመሳሪያዎች አስተዳደር እና ጥገና መምሪያ" },
  { code: "DEP006", name: "Human Resource Development and Administration Department", division: "Human Resource Management Division", nameAmharic: "የሰው ሀብት ልማትና አስተዳደር መምሪያ" },
  { code: "DEP007", name: "Finance Department", division: "General Accounts Division", nameAmharic: "የፋይናንስ መምሪያ" },
  { code: "DEP008", name: "Procurement  Department", division: "Purchasing Division", nameAmharic: "የግዥ መምሪያ" },
  { code: "DEP009", name: "Supply & Property Administration Department", division: "Supply Division", nameAmharic: "አቅርቦት እና ንብረት አስተዳደር መምሪያ" },
  { code: "DEP010", name: "Import and Export Department", division: "Purchasing Division", nameAmharic: "አስመጪ እና ላኪ መምሪያ" },
  { code: "DEP011", name: "Legal Service Department", division: "Legal Service Division", nameAmharic: "የህግ አገልግሎት መምሪያ" },
  { code: "DEP012", name: "Information Technology Department", division: "Software and System Administration Division", nameAmharic: "ኢንፎርሜሽን ቴክኖሎጅ መምሪያ" },
  { code: "DEP013", name: "Mining and Industrial Sector Department", division: "Project Support and Coordination Division", nameAmharic: "የማዕድን እና የኢንዱስትሪ ዘርፍ መምሪያ" },
  { code: "DEP015", name: "Internal Audit Department Manager", division: "Internal Audit Division", nameAmharic: "የውስጥ ኦዲት መምሪያ ሥራ አስኪያጅ" },
  { code: "DEP016", name: "Foreign Purchaser Department Manager", division: "Purchasing Division", nameAmharic: "የውጭ ግዥ መምሪያ ሥራ አስኪያጅ" },
];

export const CANONICAL_GRADES = [
  { code: "GRADE-X", label: "Grade X - Executive Leadership & C-Suite", min: 110000, mid: 140000, max: 175000 },
  { code: "GRADE-IX", label: "Grade IX - Senior Project Managers & Chief Specialists", min: 75000, mid: 95000, max: 120000 },
  { code: "GRADE-VIII", label: "Grade VIII - Resident Engineers & Department Heads", min: 55000, mid: 70000, max: 88000 },
  { code: "GRADE-VII", label: "Grade VII - Senior Site Engineers & Plant Superintendents", min: 40000, mid: 52000, max: 65000 },
  { code: "GRADE-VI", label: "Grade VI - Quantity Surveyors, Senior Accountants", min: 30000, mid: 38000, max: 48000 },
  { code: "GRADE-V", label: "Grade V - Junior Engineers, Surveyors & Storekeepers", min: 20000, mid: 26000, max: 33000 },
  { code: "GRADE-IV", label: "Grade IV - Master Mechanics & Heavy Machinery Operators", min: 14000, mid: 18000, max: 23000 },
  { code: "GRADE-III", label: "Grade III - Heavy Tipper Drivers, Logistics Clerks", min: 9000, mid: 12000, max: 15000 },
  { code: "GRADE-II", label: "Grade II - Security Guards, Camp Staff & Tradesmen", min: 6000, mid: 8000, max: 10500 },
  { code: "GRADE-I", label: "Grade I - Entry Site Operatives & General Labor", min: 4500, mid: 5500, max: 7000 },
];

export const CANONICAL_STEPS = [
  { step: "Step 1", label: "Step 1 - Base / Entry" },
  { step: "Step 2", label: "Step 2 - Progression (+2.5%)" },
  { step: "Step 3", label: "Step 3 - Progression (+5.0%)" },
  { step: "Step 4", label: "Step 4 - Progression (+7.5%)" },
  { step: "Step 5", label: "Step 5 - Midpoint Band (+10.0%)" },
  { step: "Step 6", label: "Step 6 - Seniority (+12.5%)" },
  { step: "Step 7", label: "Step 7 - Seniority (+15.0%)" },
  { step: "Step 8", label: "Step 8 - Seniority (+17.5%)" },
  { step: "Step 9", label: "Step 9 - Merit Ceiling (+20.0%)" },
];

export function AddEmployeeModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [division, setDivision] = useState("Engineering & Project Delivery Division");
  const [department, setDepartment] = useState("Civil Engineering & Technical Office");
  const [employmentType, setEmploymentType] = useState("PERMANENT");
  const [grade, setGrade] = useState("GRADE-VII");
  const [scale, setScale] = useState("Step 1");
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

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Corporate Division *
                    </label>
                    <SearchableSelect
                      name="division"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      required
                      searchPlaceholder="Search division..."
                      value={division}
                      onChange={setDivision}
                      options={CANONICAL_DIVISIONS.map((div) => ({
                        value: div,
                        label: div,
                      }))}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Department *
                    </label>
                    <SearchableSelect
                      name="department"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      required
                      searchPlaceholder="Search department..."
                      value={department}
                      onChange={setDepartment}
                      options={CANONICAL_DEPARTMENTS.map((dept) => ({
                        value: dept.name,
                        label: `${dept.code} • ${dept.name}`,
                      }))}
                    />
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
                    <SearchableSelect
                      name="employmentType"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      searchPlaceholder="Search employment type..."
                      value={employmentType}
                      onChange={setEmploymentType}
                      options={[
                        { value: "PERMANENT", label: "Permanent Staff" },
                        { value: "TEMPORARY", label: "Temporary Project Contract" },
                        { value: "APPRENTICE", label: "Graduate Apprentice" },
                      ]}
                    />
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
                      Job Grade Band
                    </label>
                    <SearchableSelect
                      name="grade"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      searchPlaceholder="Search grade..."
                      value={grade}
                      onChange={setGrade}
                      options={CANONICAL_GRADES.map((g) => ({
                        value: g.code,
                        label: `${g.code} (${g.min.toLocaleString()} - ${g.max.toLocaleString()} ETB)`,
                      }))}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Salary Step Scale
                    </label>
                    <SearchableSelect
                      name="scale"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      searchPlaceholder="Search step..."
                      value={scale}
                      onChange={setScale}
                      options={CANONICAL_STEPS.map((s) => ({
                        value: s.step,
                        label: s.label,
                      }))}
                    />
                  </div>

                  <div className="col-span-1 sm:col-span-1">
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
  const [selectedDivision, setSelectedDivision] = useState<string>(
    employee.division || "Engineering & Project Delivery Division"
  );
  const [selectedDept, setSelectedDept] = useState<string>(employee.department);
  const [selectedEmpType, setSelectedEmpType] = useState<string>(employee.employmentType || "PERMANENT");
  const [selectedStatus, setSelectedStatus] = useState<string>(employee.status || "ACTIVE");
  const [selectedGrade, setSelectedGrade] = useState<string>(employee.grade || "GRADE-VII");
  const [selectedScale, setSelectedScale] = useState<string>(employee.scale || "Step 1");
  const [dobInput, setDobInput] = useState<string>(
    employee.dateOfBirth ? employee.dateOfBirth.split("T")[0] : ""
  );
  const [retirementAgeInput, setRetirementAgeInput] = useState<number>(
    employee.retirementAge ?? 60
  );
  const [pensionEnabled, setPensionEnabled] = useState<boolean>(
    !employee.isPensionExempt
  );
  const [empPensionRateInput, setEmpPensionRateInput] = useState<number>(
    employee.employeePensionRate ?? 7
  );
  const [orgPensionRateInput, setOrgPensionRateInput] = useState<number>(
    employee.employerPensionRate ?? 11
  );
  const [otherCompanyPension, setOtherCompanyPension] = useState<boolean>(
    Boolean(employee.hasOtherCompanyPension)
  );
  const router = useRouter();

  // Synchronize state when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setSelectedDivision(employee.division || "Engineering & Project Delivery Division");
      setSelectedDept(employee.department);
      setSelectedEmpType(employee.employmentType || "PERMANENT");
      setSelectedStatus(employee.status || "ACTIVE");
      setSelectedGrade(employee.grade || "GRADE-VII");
      setSelectedScale(employee.scale || "Step 1");
      setDobInput(employee.dateOfBirth ? employee.dateOfBirth.split("T")[0] : "");
      setRetirementAgeInput(employee.retirementAge ?? 60);
      setPensionEnabled(!employee.isPensionExempt);
      setEmpPensionRateInput(employee.employeePensionRate ?? 7);
      setOrgPensionRateInput(employee.employerPensionRate ?? 11);
      setOtherCompanyPension(Boolean(employee.hasOtherCompanyPension));
      setError(null);
    }
  }, [isOpen, employee]);

  const retirementInfo = useMemo(
    () => calculateRetirementInfo(dobInput || null, retirementAgeInput || 60),
    [dobInput, retirementAgeInput]
  );
  const isOverRetirementAge = retirementInfo.isRetirementReached;
  const effectivePensionExempt = isOverRetirementAge || !pensionEnabled || otherCompanyPension;

  const availableDepts = useMemo(() => {
    const matched = CANONICAL_DEPARTMENTS.filter((d) => d.division === selectedDivision);
    return matched.length > 0 ? matched : CANONICAL_DEPARTMENTS;
  }, [selectedDivision]);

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
              <div className="flex items-center gap-3">
                <EmployeePhotoUploader
                  employeeId={employee.id}
                  employeeCode={employee.employeeCode}
                  firstName={employee.firstName}
                  lastName={employee.lastName}
                  initialPhotoUrl={employee.photoUrl}
                  size="md"
                />
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Personnel Record: {employee.employeeCode}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {employee.firstName} {employee.lastName} {employee.nameAmharic ? `(${employee.nameAmharic})` : ""} • {employee.department}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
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
              {/* Section 1: Basic Identity & Names */}
              <div>
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  1. Personal Identity &amp; Demographic Profile
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Full Name in Amharic (የሙሉ ስም)
                    </label>
                    <input
                      type="text"
                      name="nameAmharic"
                      placeholder="e.g. አበበ ከበደ ታደሰ"
                      defaultValue={employee.nameAmharic || ""}
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Gender
                    </label>
                    <select
                      name="gender"
                      defaultValue={employee.gender || "MALE"}
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="MALE">Male (ወንድ)</option>
                      <option value="FEMALE">Female (ሴት)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Marital Status
                    </label>
                    <select
                      name="maritalStatus"
                      defaultValue={employee.maritalStatus || "SINGLE"}
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="SINGLE">Single (ያላገባ/ች)</option>
                      <option value="MARRIED">Married (ያገባ/ች)</option>
                      <option value="DIVORCED">Divorced (የተፋታ/ች)</option>
                      <option value="WIDOWED">Widowed (የሞተበት/ባት)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      name="dateOfBirth"
                      value={dobInput}
                      onChange={(e) => setDobInput(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Organizational Placement */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  2. Corporate Organization &amp; Placement
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Corporate Division *
                    </label>
                    <SearchableSelect
                      name="division"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      required
                      searchPlaceholder="Search division..."
                      value={selectedDivision}
                      onChange={(newDiv) => {
                        setSelectedDivision(newDiv);
                        const deptsForNewDiv = CANONICAL_DEPARTMENTS.filter((d) => d.division === newDiv);
                        if (deptsForNewDiv.length > 0) {
                          setSelectedDept(deptsForNewDiv[0].name);
                        }
                      }}
                      options={CANONICAL_DIVISIONS.map((div) => ({
                        value: div,
                        label: div,
                      }))}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Department *
                    </label>
                    <SearchableSelect
                      name="department"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      required
                      searchPlaceholder="Search department..."
                      value={selectedDept}
                      onChange={setSelectedDept}
                      options={[
                        ...(!availableDepts.some((d) => d.name === selectedDept) && selectedDept
                          ? [{ value: selectedDept, label: selectedDept }]
                          : []),
                        ...availableDepts.map((dept) => ({
                          value: dept.name,
                          label: `${dept.code} • ${dept.name}`,
                        })),
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Position / Role *
                    </label>
                    <input
                      type="text"
                      name="position"
                      required
                      defaultValue={employee.position}
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Employment Basis
                    </label>
                    <SearchableSelect
                      name="employmentType"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      searchPlaceholder="Search employment basis..."
                      value={selectedEmpType}
                      onChange={setSelectedEmpType}
                      options={[
                        { value: "PERMANENT", label: "Permanent Staff (ቋሚ ሰራተኛ)" },
                        { value: "CONTRACT", label: "Project Contract (የኮንትራት ሰራተኛ)" },
                        { value: "TEMPORARY", label: "Temporary Operative (ጊዜያዊ ሰራተኛ)" },
                        { value: "DAILY_LABORER", label: "Daily Laborer (የቀን ሰራተኛ)" },
                        { value: "APPRENTICE", label: "Graduate Apprentice (ተለማማጅ)" },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Active Status
                    </label>
                    <SearchableSelect
                      name="status"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      searchPlaceholder="Search status..."
                      value={selectedStatus}
                      onChange={setSelectedStatus}
                      options={[
                        { value: "ACTIVE", label: "ACTIVE (ንቁ)" },
                        { value: "ON_LEAVE", label: "ON_LEAVE (በእረፍት ላይ)" },
                        { value: "SUSPENDED", label: "SUSPENDED (የታገደ)" },
                        { value: "TRANSFERRED", label: "TRANSFERRED (የተዛወረ)" },
                        { value: "TERMINATED", label: "TERMINATED (የተሰናበተ)" },
                      ]}
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Compensation, Salary Scale & Hire Date */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  3. Compensation, Grade Band &amp; Hire Date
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
                      defaultValue={employee.basicSalary}
                      className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Job Grade Band
                    </label>
                    <SearchableSelect
                      name="grade"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      searchPlaceholder="Search grade..."
                      value={selectedGrade}
                      onChange={setSelectedGrade}
                      options={[
                        ...(employee.grade && !CANONICAL_GRADES.some((g) => g.code === employee.grade)
                          ? [{ value: employee.grade, label: `${employee.grade} (Custom)` }]
                          : []),
                        ...CANONICAL_GRADES.map((g) => ({
                          value: g.code,
                          label: `${g.code} (${g.min.toLocaleString()} - ${g.max.toLocaleString()} ETB)`,
                        })),
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Step Scale
                    </label>
                    <SearchableSelect
                      name="scale"
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      searchPlaceholder="Search step..."
                      value={selectedScale}
                      onChange={setSelectedScale}
                      options={[
                        ...(employee.scale && !CANONICAL_STEPS.some((s) => s.step === employee.scale)
                          ? [{ value: employee.scale, label: `${employee.scale} (Custom)` }]
                          : []),
                        ...CANONICAL_STEPS.map((s) => ({
                          value: s.step,
                          label: s.label,
                        })),
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Date of Hire
                    </label>
                    <input
                      type="date"
                      name="hireDate"
                      defaultValue={employee.hireDate ? employee.hireDate.split("T")[0] : ""}
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Statutory & Banking Credentials */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  4. Statutory Compliance &amp; Banking Credentials
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      MoREV TIN Number
                    </label>
                    <input
                      type="text"
                      name="tinNumber"
                      placeholder="e.g. 0091829421"
                      defaultValue={employee.tinNumber || ""}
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
                      defaultValue={employee.pensionId || ""}
                      className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Bank &amp; Account No.
                    </label>
                    <input
                      type="text"
                      name="bankAccount"
                      placeholder="e.g. CBE-10004928172"
                      defaultValue={employee.bankAccount || ""}
                      className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Flexible Pension & Retirement Configuration */}
                <div className="mt-3 p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider">
                      Flexible Pension &amp; Retirement Eligibility Configuration
                    </span>
                    {retirementInfo.currentAge !== null && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          isOverRetirementAge
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200"
                            : retirementInfo.isApproachingRetirement
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200"
                        }`}
                      >
                        Age: {retirementInfo.currentAge} yrs
                        {retirementInfo.retirementDate
                          ? ` • Retires: ${retirementInfo.retirementDate.split("T")[0]}`
                          : ""}
                      </span>
                    )}
                  </div>

                  <input
                    type="hidden"
                    name="isPensionExempt"
                    value={String(effectivePensionExempt)}
                  />
                  <input
                    type="hidden"
                    name="hasOtherCompanyPension"
                    value={String(otherCompanyPension)}
                  />
                  <input
                    type="hidden"
                    name="pensionExemptReason"
                    value={
                      isOverRetirementAge
                        ? "OVER_60"
                        : otherCompanyPension
                        ? "OTHER_COMPANY_PENSION"
                        : !pensionEnabled
                        ? "MANUAL_DISABLED"
                        : ""
                    }
                  />

                  {isOverRetirementAge ? (
                    <div className="space-y-1.5">
                      <input type="hidden" name="employeePensionRate" value="0" />
                      <input type="hidden" name="employerPensionRate" value="0" />
                      <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-800 dark:text-rose-200 font-medium">
                        <strong>Automatic Retirement Exemption Active (Age ≥ {retirementAgeInput}):</strong>{" "}
                        Employees reaching retirement age are automatically excluded from pension deductions (0% Employee / 0% Company) regardless of individual settings.
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                          Pension Deduction
                        </label>
                        <button
                          type="button"
                          onClick={() => setPensionEnabled((v) => !v)}
                          className={`w-full px-2.5 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                            pensionEnabled && !otherCompanyPension
                              ? "bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300"
                              : "bg-slate-100 border-slate-300 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {pensionEnabled && !otherCompanyPension ? "Enabled" : "Disabled (0%)"}
                        </button>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                          Employee Rate (%)
                        </label>
                        <input
                          type="number"
                          name="employeePensionRate"
                          step="0.5"
                          min="0"
                          max="30"
                          value={effectivePensionExempt ? 0 : empPensionRateInput}
                          onChange={(e) =>
                            setEmpPensionRateInput(
                              Math.max(0, Math.min(30, parseFloat(e.target.value) || 0))
                            )
                          }
                          disabled={effectivePensionExempt}
                          className="w-full px-2.5 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white disabled:opacity-50"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                          Company Rate (%)
                        </label>
                        <input
                          type="number"
                          name="employerPensionRate"
                          step="0.5"
                          min="0"
                          max="30"
                          value={effectivePensionExempt ? 0 : orgPensionRateInput}
                          onChange={(e) =>
                            setOrgPensionRateInput(
                              Math.max(0, Math.min(30, parseFloat(e.target.value) || 0))
                            )
                          }
                          disabled={effectivePensionExempt}
                          className="w-full px-2.5 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white disabled:opacity-50"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                          Retirement Age
                        </label>
                        <input
                          type="number"
                          name="retirementAge"
                          min="50"
                          max="75"
                          value={retirementAgeInput}
                          onChange={(e) =>
                            setRetirementAgeInput(
                              Math.max(50, Math.min(75, parseInt(e.target.value, 10) || 60))
                            )
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                        />
                      </div>
                    </div>
                  )}

                  {isOverRetirementAge && (
                    <input type="hidden" name="retirementAge" value={String(retirementAgeInput)} />
                  )}

                  {!isOverRetirementAge && (
                    <label className="flex items-center gap-2 text-[11px] text-gray-600 dark:text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={otherCompanyPension}
                        onChange={(e) => setOtherCompanyPension(e.target.checked)}
                        className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                      />
                      <span>Pension handled at another employer (exempt both Employee &amp; Company)</span>
                    </label>
                  )}
                </div>
              </div>

              {/* Section 5: Academic Qualifications & Emergency */}
              <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-2">
                  5. Education &amp; Emergency Contact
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
                      defaultValue={employee.educationLevel || ""}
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
                      defaultValue={employee.fieldOfStudy || ""}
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
                      placeholder="e.g. Aster Bekele (0911-223344)"
                      defaultValue={employee.emergencyContact || ""}
                      className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
                >
                  {isPending ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteEmployeeModal({
  employeeId,
  employeeCode,
  employeeName,
  currentStatus = "ACTIVE",
  redirectOnDelete = false,
}: {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  currentStatus?: string;
  redirectOnDelete?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [permanent, setPermanent] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteEmployee(employeeId, permanent);
      if (res.success) {
        setIsOpen(false);
        if (redirectOnDelete) {
          router.push("/hr/directory");
        } else {
          router.refresh();
        }
      } else {
        setError(res.message || "Failed to delete employee.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
        title={`Delete / Archive Employee (${employeeCode})`}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-red-50 dark:bg-red-950 text-red-600 rounded-xl">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Delete Employee Record
                  </h3>
                  <p className="text-xs text-gray-500">
                    {employeeName} ({employeeCode})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-4 space-y-3 text-xs text-gray-600 dark:text-gray-300">
              <p>
                Are you sure you want to remove <strong>{employeeName}</strong> (Code:{" "}
                <span className="font-mono font-bold text-blue-600">{employeeCode}</span>)?
              </p>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl space-y-1 text-amber-800 dark:text-amber-300">
                <span className="font-bold block">Statutory Audit Protection:</span>
                <p className="text-[11px] leading-relaxed">
                  By default, employees with linked payroll records, timesheets, or leave requests are safely set to{" "}
                  <strong>TERMINATED</strong> to preserve labor and tax compliance history.
                </p>
              </div>

              <label className="flex items-start gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={permanent}
                  onChange={(e) => setPermanent(e.target.checked)}
                  className="rounded border-gray-300 text-red-600 focus:ring-red-500 mt-0.5"
                />
                <span className="text-[11px] text-gray-500 dark:text-gray-400">
                  Permanent Purge: Completely remove this employee and all linked records from the database.
                </span>
              </label>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleDelete}
                className="px-4 py-2 text-xs font-bold rounded-xl text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
              >
                {isPending ? "Processing..." : permanent ? "Permanently Delete" : "Confirm Archive / Remove"}
              </button>
            </div>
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
