"use client";

import React, { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  ArrowLeft,
  Building2,
  Briefcase,
  CreditCard,
  GraduationCap,
  ShieldCheck,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Calculator,
  Phone,
  Mail,
  MapPin,
  FileText,
  BadgeCheck,
  ChevronRight,
  TrendingUp,
  Layers,
  Scale,
} from "lucide-react";
import { EthiopianDatePicker } from "@/components/common/EthiopianDatePicker";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { createEmployee } from "../actions";

export const STEP_SCALE_OPTIONS = [
  { step: "Step 1", label: "Step 1 - Base / Entry (0% Range)", multiplier: 0.0 },
  { step: "Step 2", label: "Step 2 (+2.5%)", multiplier: 0.125 },
  { step: "Step 3", label: "Step 3 (+5.0%)", multiplier: 0.25 },
  { step: "Step 4", label: "Step 4 (+7.5%)", multiplier: 0.375 },
  { step: "Step 5", label: "Step 5 (Midpoint Band, +10%)", multiplier: 0.5 },
  { step: "Step 6", label: "Step 6 (+12.5%)", multiplier: 0.625 },
  { step: "Step 7", label: "Step 7 (+15.0%)", multiplier: 0.75 },
  { step: "Step 8", label: "Step 8 (+17.5%)", multiplier: 0.875 },
  { step: "Step 9", label: "Step 9 (Merit Ceiling, +20%)", multiplier: 1.0 },
];

export interface MasterDepartment {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  division: string | null;
}

export interface MasterDivision {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  departmentCode: string | null;
}

export interface MasterPosition {
  id: string;
  code: string;
  title: string;
  titleAmharic: string | null;
  departmentId: string | null;
  gradeLevel: string | null;
  minSalary: number | null;
  maxSalary: number | null;
}

export interface MasterGrade {
  id: string;
  code: string;
  name: string;
  minBasicSalary: number;
  midBasicSalary: number;
  maxBasicSalary: number;
  transportAllowance: number;
}

export interface MasterLocation {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  region: string | null;
  locationType: string;
}

export interface MasterGroup {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
}

interface NewEmployeeClientViewProps {
  departments: MasterDepartment[];
  divisions?: MasterDivision[];
  positions: MasterPosition[];
  salaryGrades: MasterGrade[];
  workLocations: MasterLocation[];
  employeeGroups: MasterGroup[];
  suggestedCode: string;
}

export function NewEmployeeClientView({
  departments,
  divisions = [],
  positions,
  salaryGrades,
  workLocations,
  employeeGroups,
  suggestedCode,
}: NewEmployeeClientViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form State
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [nameAmharic, setNameAmharic] = useState("");
  const [employeeCode, setEmployeeCode] = useState(suggestedCode);
  const [gender, setGender] = useState("MALE");
  const [maritalStatus, setMaritalStatus] = useState("SINGLE");
  const [dateOfBirth, setDateOfBirth] = useState("1995-01-01");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  // Organizational State
  const availableDivisions = useMemo(() => {
    if (divisions && divisions.length > 0) {
      return divisions.map((d) => ({
        code: d.code,
        name: d.name,
        nameAmharic: d.nameAmharic,
        departmentCode: d.departmentCode,
      }));
    }
    const set = new Set<string>();
    departments.forEach((d) => {
      if (d.division) set.add(d.division);
    });
    return Array.from(set).map((name) => ({
      code: "",
      name,
      nameAmharic: null,
      departmentCode: null,
    }));
  }, [divisions, departments]);

  const [selectedDivision, setSelectedDivision] = useState<string>(
    divisions[0]?.name || departments[0]?.division || "Project Support and Coordination Division"
  );
  const [selectedDeptId, setSelectedDeptId] = useState(departments[0]?.id || "");
  const [selectedPositionId, setSelectedPositionId] = useState(positions[0]?.id || "");
  const [selectedGradeCode, setSelectedGradeCode] = useState(salaryGrades[0]?.code || "GRADE-VII");
  const [selectedScale, setSelectedScale] = useState<string>("Step 1");
  const [employmentType, setEmploymentType] = useState("PERMANENT");
  const [hireDate, setHireDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedLocation, setSelectedLocation] = useState(workLocations[0]?.name || "Addis Ababa Headquarters");

  const [basicSalary, setBasicSalary] = useState<number>(35000);
  const [transportAllowance, setTransportAllowance] = useState<number>(2200);
  const [siteAllowance, setSiteAllowance] = useState<number>(0);
  const [responsibilityAllowance, setResponsibilityAllowance] = useState<number>(0);

  const [tinNumber, setTinNumber] = useState("");
  const [pensionId, setPensionId] = useState("");
  const [pensionEnabled, setPensionEnabled] = useState(true);
  const [employeePensionRate, setEmployeePensionRate] = useState<number>(7);
  const [employerPensionRate, setEmployerPensionRate] = useState<number>(11);
  const [retirementAge, setRetirementAge] = useState<number>(60);
  const [bankName, setBankName] = useState("Commercial Bank of Ethiopia (CBE)");
  const [bankAccount, setBankAccount] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");

  const [educationLevel, setEducationLevel] = useState("BSc Degree");
  const [fieldOfStudy, setFieldOfStudy] = useState("Civil Engineering");
  const [licenseNumber, setLicenseNumber] = useState("");

  // Filter departments by selected division
  const filteredDepartments = useMemo(() => {
    if (!selectedDivision || selectedDivision === "ALL") return departments;
    const divObj = availableDivisions.find((d) => d.name === selectedDivision);
    if (divObj?.departmentCode) {
      const match = departments.filter((d) => d.code.toLowerCase() === divObj.departmentCode?.toLowerCase());
      if (match.length > 0) return match;
    }
    const direct = departments.filter((d) => d.division === selectedDivision);
    return direct.length > 0 ? direct : departments;
  }, [departments, selectedDivision, availableDivisions]);

  // Handle Division Change
  const handleDivisionChange = (divName: string) => {
    setSelectedDivision(divName);
    const divObj = availableDivisions.find((d) => d.name === divName);
    if (divObj?.departmentCode) {
      const match = departments.find(
        (d) => d.code.toLowerCase() === divObj.departmentCode?.toLowerCase()
      );
      if (match) {
        setSelectedDeptId(match.id);
        const deptPositions = positions.filter((p) => p.departmentId === match.id);
        if (deptPositions.length > 0) {
          setSelectedPositionId(deptPositions[0].id);
        }
      }
    }
  };

  // Handle Department Change
  const handleDeptChange = (deptId: string) => {
    setSelectedDeptId(deptId);
    const dept = departments.find((d) => d.id === deptId);
    if (dept) {
      const matchingDiv = availableDivisions.find(
        (div) =>
          (div.departmentCode && div.departmentCode.toLowerCase() === dept.code.toLowerCase()) ||
          (dept.division && div.name.toLowerCase() === dept.division.toLowerCase())
      );
      if (matchingDiv) {
        setSelectedDivision(matchingDiv.name);
      }
    }
    const deptPositions = positions.filter((p) => p.departmentId === deptId);
    if (deptPositions.length > 0) {
      setSelectedPositionId(deptPositions[0].id);
    }
  };

  // Filter positions for selected department
  const filteredPositions = useMemo(() => {
    if (!selectedDeptId) return positions;
    const direct = positions.filter((p) => p.departmentId === selectedDeptId);
    return direct.length > 0 ? direct : positions;
  }, [positions, selectedDeptId]);

  // Selected Department Details
  const activeDepartment = useMemo(() => {
    return departments.find((d) => d.id === selectedDeptId) || departments[0];
  }, [departments, selectedDeptId]);

  // Selected Position Details
  const activePosition = useMemo(() => {
    return positions.find((p) => p.id === selectedPositionId) || positions[0];
  }, [positions, selectedPositionId]);

  // Active Salary Grade Details
  const activeGrade = useMemo(() => {
    return (
      salaryGrades.find((g) => g.code === selectedGradeCode) ||
      salaryGrades[0] || {
        id: "default",
        code: selectedGradeCode,
        name: "Canonical Grade",
        minBasicSalary: 20000,
        midBasicSalary: 30000,
        maxBasicSalary: 45000,
        transportAllowance: 2200,
      }
    );
  }, [salaryGrades, selectedGradeCode]);

  // Compa-Ratio % (Live benchmark vs Grade Midpoint)
  const compaRatio = useMemo(() => {
    if (!activeGrade || !activeGrade.midBasicSalary || activeGrade.midBasicSalary <= 0) return 100;
    return Math.round(((Number(basicSalary) || 0) / activeGrade.midBasicSalary) * 1000) / 10;
  }, [basicSalary, activeGrade]);

  // Step Benchmark Calculated Salary
  const stepBenchmarkSalary = useMemo(() => {
    if (!activeGrade) return Number(basicSalary) || 0;
    const opt = STEP_SCALE_OPTIONS.find((s) => s.step === selectedScale) || STEP_SCALE_OPTIONS[0];
    const min = activeGrade.minBasicSalary || 0;
    const max = activeGrade.maxBasicSalary || min;
    return Math.round(min + (max - min) * opt.multiplier);
  }, [activeGrade, selectedScale, basicSalary]);

  // When position changes, auto-recommend grade and salary if defined
  const handlePositionChange = (posId: string) => {
    setSelectedPositionId(posId);
    const pos = positions.find((p) => p.id === posId);
    if (pos) {
      if (pos.gradeLevel) {
        setSelectedGradeCode(pos.gradeLevel);
        const matchedGrade = salaryGrades.find((g) => g.code === pos.gradeLevel);
        if (matchedGrade && matchedGrade.transportAllowance) {
          setTransportAllowance(matchedGrade.transportAllowance);
        }
      }
      if (pos.minSalary && pos.minSalary > 0) setBasicSalary(pos.minSalary);
    }
  };

  // When grade band changes, optionally update transport allowance default
  const handleGradeChange = (code: string) => {
    setSelectedGradeCode(code);
    const g = salaryGrades.find((gr) => gr.code === code);
    if (g) {
      if (g.transportAllowance > 0) setTransportAllowance(g.transportAllowance);
      // Auto-set basic salary to match the currently selected step in this grade
      const opt = STEP_SCALE_OPTIONS.find((s) => s.step === selectedScale) || STEP_SCALE_OPTIONS[0];
      const newSalary = Math.round(g.minBasicSalary + (g.maxBasicSalary - g.minBasicSalary) * opt.multiplier);
      setBasicSalary(newSalary);
    }
  };

  // When step scale changes, calculate new salary recommendation
  const handleStepChange = (step: string) => {
    setSelectedScale(step);
    if (activeGrade) {
      const opt = STEP_SCALE_OPTIONS.find((s) => s.step === step) || STEP_SCALE_OPTIONS[0];
      const newSalary = Math.round(
        activeGrade.minBasicSalary + (activeGrade.maxBasicSalary - activeGrade.minBasicSalary) * opt.multiplier
      );
      setBasicSalary(newSalary);
    }
  };

  // Statutory Ethiopian Payroll & Tax Calculations
  const payrollTaxBreakdown = useMemo(() => {
    const basic = Number(basicSalary) || 0;
    const transport = Number(transportAllowance) || 0;
    const site = Number(siteAllowance) || 0;
    const resp = Number(responsibilityAllowance) || 0;

    // Transport allowance exempt up to 2,200 ETB
    const taxableTransport = Math.max(0, transport - 2200);
    const taxableAllowances = taxableTransport + site + resp;

    // Gross Salary
    const grossSalary = basic + transport + site + resp;

    // Retirement age & flexible pension rate calculation
    const birthDate = dateOfBirth ? new Date(dateOfBirth) : null;
    let ageYears: number | null = null;
    if (birthDate && !Number.isNaN(birthDate.getTime())) {
      const now = new Date();
      ageYears = now.getFullYear() - birthDate.getFullYear();
      const m = now.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && now.getDate() < birthDate.getDate())) ageYears--;
    }
    const isOverRetirement = ageYears !== null && ageYears >= retirementAge;
    const isPensionExempt = isOverRetirement || !pensionEnabled;
    const empRate = isPensionExempt ? 0 : employeePensionRate;
    const orgRate = isPensionExempt ? 0 : employerPensionRate;

    const employeePension = Math.round(basic * (empRate / 100) * 100) / 100;
    const employerPension = Math.round(basic * (orgRate / 100) * 100) / 100;

    // Taxable Income = Basic + Taxable Allowances
    const taxableIncome = basic + taxableAllowances;

    // Ethiopian 7-Bracket Progressive Tax Schedule:
    // 0 - 600: 0% (deduction: 0)
    // 601 - 1,650: 10% (deduction: 60)
    // 1,651 - 3,200: 15% (deduction: 142.50)
    // 3,201 - 5,250: 20% (deduction: 302.50)
    // 5,251 - 7,800: 25% (deduction: 565)
    // 7,801 - 10,900: 30% (deduction: 955)
    // Above 10,900: 35% (deduction: 1500)
    let taxRate = 0;
    let deductible = 0;

    if (taxableIncome <= 600) {
      taxRate = 0;
      deductible = 0;
    } else if (taxableIncome <= 1650) {
      taxRate = 0.10;
      deductible = 60.00;
    } else if (taxableIncome <= 3200) {
      taxRate = 0.15;
      deductible = 142.50;
    } else if (taxableIncome <= 5250) {
      taxRate = 0.20;
      deductible = 302.50;
    } else if (taxableIncome <= 7800) {
      taxRate = 0.25;
      deductible = 565.00;
    } else if (taxableIncome <= 10900) {
      taxRate = 0.30;
      deductible = 955.00;
    } else {
      taxRate = 0.35;
      deductible = 1500.00;
    }

    const incomeTax = Math.max(0, Math.round((taxableIncome * taxRate - deductible) * 100) / 100);
    const totalDeductions = employeePension + incomeTax;
    const netSalary = Math.max(0, Math.round((grossSalary - totalDeductions) * 100) / 100);

    return {
      grossSalary,
      taxableIncome,
      employeePension,
      employerPension,
      incomeTax,
      taxRatePercent: taxRate * 100,
      totalDeductions,
      netSalary,
    };
  }, [
    basicSalary,
    transportAllowance,
    siteAllowance,
    responsibilityAllowance,
    dateOfBirth,
    retirementAge,
    pensionEnabled,
    employeePensionRate,
    employerPensionRate,
  ]);

  // Form Submission
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const formData = new FormData();
    const finalLastName = fatherName ? `${fatherName} ${lastName}`.trim() : lastName;
    formData.append("firstName", firstName.trim());
    formData.append("lastName", finalLastName.trim());
    formData.append("nameAmharic", nameAmharic.trim());
    formData.append("employeeCode", employeeCode.trim());
    formData.append("gender", gender);
    formData.append("maritalStatus", maritalStatus);
    formData.append("dateOfBirth", dateOfBirth);
    formData.append("hireDate", hireDate);

    formData.append("division", selectedDivision || activeDepartment?.division || "Engineering & Project Delivery Division");
    formData.append("department", activeDepartment?.name || "Engineering");
    formData.append("departmentAmharic", activeDepartment?.nameAmharic || "");
    formData.append("position", activePosition?.title || "Site Engineer");
    formData.append("positionAmharic", activePosition?.titleAmharic || "");
    formData.append("employmentType", employmentType);
    formData.append("grade", selectedGradeCode);
    formData.append("scale", selectedScale);

    formData.append("basicSalary", String(basicSalary));
    formData.append("tinNumber", tinNumber.trim());
    formData.append("pensionId", pensionId.trim());
    formData.append("isPensionExempt", String(!pensionEnabled));
    formData.append("pensionExemptReason", !pensionEnabled ? "MANUAL_DISABLED" : "");
    formData.append("employeePensionRate", String(pensionEnabled ? employeePensionRate : 0));
    formData.append("employerPensionRate", String(pensionEnabled ? employerPensionRate : 0));
    formData.append("retirementAge", String(retirementAge));
    formData.append("bankAccount", bankAccount ? `${bankName} - ${bankAccount}` : "");
    formData.append("emergencyContact", emergencyContact.trim() ? `${emergencyContact.trim()} (${phone})` : phone);
    formData.append("educationLevel", educationLevel);
    formData.append("fieldOfStudy", fieldOfStudy);

    startTransition(async () => {
      const res = await createEmployee(formData);
      if (res.success) {
        setSuccessMsg(res.message || "Employee successfully registered.");
        setTimeout(() => {
          router.push(res.employeeId ? `/hr/employee/${res.employeeId}` : "/hr/directory");
        }, 1200);
      } else {
        setError(res.message || "Failed to register employee.");
      }
    });
  };

  return (
    <div className="max-w-5xl mx-auto pb-16 space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/hr/directory"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400 mb-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Employee Directory
          </Link>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-600 text-white rounded-xl shadow-md">
              <UserPlus className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                  የሠራተኛ ምዝገባ ቅጽ • Employee Registration &amp; Onboarding
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300">
                  Proc. 1156/2019
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Enterprise Personnel Master, Grade Scale &amp; MoREV / POEPA Credentials
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end text-xs text-gray-400 font-mono">
          <span>Doc: OF/AGA/HR/F-001</span>
          <span>Issue No: 03</span>
          <span className="text-emerald-600 font-bold">Confidential HR Master</span>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 text-xs flex items-center gap-2.5 animate-in fade-in">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2.5 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span className="font-bold">{successMsg} Redirecting to personnel profile...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* CARD 1: PERSONAL & BIOGRAPHICAL IDENTITY */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-900/40 text-blue-600 font-bold text-xs flex items-center justify-center">
                1
              </span>
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  የግል ማንነት መረጃ (Personal &amp; Biographical Identity)
                </h3>
                <p className="text-[11px] text-gray-500">
                  Full tripartite Ethiopian name sequence, Amharic spelling, and vital statistics.
                </p>
              </div>
            </div>
            <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
              Tripartite Name Required
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                First Name (የሠራተኛው ስም) *
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="e.g. Almaz / አልማዝ"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Father&apos;s Name (የአባት ስም) *
              </label>
              <input
                type="text"
                required
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="e.g. Tesfaye / ተስፋዬ"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Grandfather&apos;s Name (የአያት ስም) *
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="e.g. Kebede / ከበደ"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Full Name in Amharic (ሙሉ ስም በአማርኛ)
              </label>
              <input
                type="text"
                value={nameAmharic}
                onChange={(e) => setNameAmharic(e.target.value)}
                placeholder="ምሳሌ፡ አልማዝ ተስፋዬ ከበደ"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Gender (ፆታ) *
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
              >
                <option value="MALE">Male (ወንድ)</option>
                <option value="FEMALE">Female (ሴት)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Marital Status (የጋብቻ ሁኔታ)
              </label>
              <select
                value={maritalStatus}
                onChange={(e) => setMaritalStatus(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
              >
                <option value="SINGLE">Single (ያላገባ/ች)</option>
                <option value="MARRIED">Married (ያገባ/ች)</option>
                <option value="DIVORCED">Divorced (የፈታ/ች)</option>
                <option value="WIDOWED">Widowed (የሞተበት/ባት)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <EthiopianDatePicker
              name="dateOfBirth"
              label="Date of Birth (የልደት ቀን)"
              value={dateOfBirth}
              onChange={(iso) => setDateOfBirth(iso)}
            />

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Phone Number (ስልክ ቁጥር) *
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0911-234567 / +251 9..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Email Address (ኢሜይል)
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="almaz.t@enterprise.et"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* CARD 2: ORGANIZATIONAL PLACEMENT & JOB ROLE */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-900/40 text-purple-600 font-bold text-xs flex items-center justify-center">
                2
              </span>
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  የሥራ ምደባና ተቋማዊ መረጃ (Organizational Placement &amp; Job Role)
                </h3>
                <p className="text-[11px] text-gray-500">
                  Synchronized with HR Master Data departments, positions, pay grades, and project sites.
                </p>
              </div>
            </div>
            <span className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
              Master Data Linked
            </span>
          </div>

          {/* Multi-Tier Enterprise Organizational Breadcrumb */}
          <div className="p-3 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/40 dark:to-indigo-950/30 rounded-xl border border-purple-200/60 dark:border-purple-800/40 text-xs flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-[11px] font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5" /> Org Hierarchy:
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800 font-bold text-gray-900 dark:text-white">
              {selectedDivision}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-purple-400" />
            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800 font-bold text-purple-700 dark:text-purple-300">
              {activeDepartment?.code || "DEP"} • {activeDepartment?.name}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-purple-400" />
            <span className="px-2 py-0.5 rounded-md bg-purple-600 text-white font-bold">
              {activePosition?.title || "Role"} {activePosition?.titleAmharic ? `(${activePosition.titleAmharic})` : ""}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Corporate Division (ኮርፖሬት ዲቪዥን) *
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                required
                placeholder="Select corporate division..."
                searchPlaceholder="Search division..."
                value={selectedDivision}
                onChange={handleDivisionChange}
                options={availableDivisions.map((div) => ({
                  value: div.name,
                  label: `${div.code ? `${div.code} - ` : ""}${div.name}`,
                  subLabel: div.nameAmharic || undefined,
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Department (የሥራ ክፍል) *
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                required
                placeholder="Select department..."
                searchPlaceholder="Search department..."
                value={selectedDeptId}
                onChange={handleDeptChange}
                options={filteredDepartments.map((d) => ({
                  value: d.id,
                  label: `${d.code} • ${d.name}`,
                  subLabel: d.nameAmharic || undefined,
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Job Position / Role (የሥራ መደብ) *
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                required
                placeholder="Select job position..."
                searchPlaceholder="Search position..."
                value={selectedPositionId}
                onChange={handlePositionChange}
                options={filteredPositions.map((p) => ({
                  value: p.id,
                  label: `${p.code} • ${p.title}`,
                  subLabel: p.titleAmharic || undefined,
                }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Employee Code (የሠራተኛ መለያ ቁጥር) *
              </label>
              <input
                type="text"
                required
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="e.g. EMP-015"
                className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Employment Type (የቅጥር ሁኔታ) *
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                required
                searchPlaceholder="Search employment type..."
                value={employmentType}
                onChange={setEmploymentType}
                options={[
                  { value: "PERMANENT", label: "Permanent Staff (ቋሚ ሠራተኛ)" },
                  { value: "TEMPORARY", label: "Fixed-Term Project Contract (ኮንትራት)" },
                  { value: "CASUAL", label: "Casual / Daily Worker (ቀን ሠራተኛ)" },
                  { value: "APPRENTICE", label: "Graduate Apprentice (ተለማማጅ)" },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Salary Grade Band (የደመወዝ ደረጃ) *
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                required
                placeholder="Select salary grade..."
                searchPlaceholder="Search grade..."
                value={selectedGradeCode}
                onChange={handleGradeChange}
                options={salaryGrades.map((g) => ({
                  value: g.code,
                  label: `${g.code} (${g.minBasicSalary.toLocaleString()} - ${g.maxBasicSalary.toLocaleString()} ETB)`,
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Salary Step Scale (የእርከን ደረጃ) *
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                required
                placeholder="Select salary step..."
                searchPlaceholder="Search step..."
                value={selectedScale}
                onChange={handleStepChange}
                options={STEP_SCALE_OPTIONS.map((s) => ({
                  value: s.step,
                  label: s.label,
                }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Primary Project Site / Deployment Base
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                placeholder="Select work location..."
                searchPlaceholder="Search project site..."
                value={selectedLocation}
                onChange={setSelectedLocation}
                options={workLocations.map((l) => ({
                  value: l.name,
                  label: `${l.code} • ${l.name}`,
                }))}
              />
            </div>

            <EthiopianDatePicker
              name="hireDate"
              label="Hire Date (የተቀጠረበት ቀን) *"
              required
              value={hireDate}
              onChange={(iso) => setHireDate(iso)}
            />
          </div>

          <div className="p-3 bg-blue-50/70 dark:bg-blue-950/30 rounded-xl border border-blue-200/60 dark:border-blue-800/40 text-xs text-blue-900 dark:text-blue-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium">
              <BadgeCheck className="w-4 h-4 text-blue-600" />
              Statutory Probation Period: 60 Working Days (Labour Proclamation No. 1156/2019 Art. 11)
            </span>
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              Department: {activeDepartment?.name}
            </span>
          </div>
        </div>

        {/* CARD 3: COMPENSATION & REAL-TIME GRADE SCALE BENCHMARK ENGINE */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800 gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-900/40 text-emerald-600 font-bold text-xs flex items-center justify-center">
                3
              </span>
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  ደመወዝና የደረጃ ስኬል ማመጣጠኛ (Salary Scale Benchmark &amp; Compa-Ratio Engine)
                </h3>
                <p className="text-[11px] text-gray-500">
                  SAP/Workday-standard compensation governance aligned with official enterprise pay bands.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <Scale className="w-3.5 h-3.5 text-emerald-600" />
                Compa-Ratio: {compaRatio}%
              </span>
            </div>
          </div>

          {/* SAP/Workday Salary Grade Benchmark & Compa-Ratio Widget */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-gray-900 dark:text-white font-mono">
                  {activeGrade.code}
                </span>
                <span className="text-xs text-gray-600 dark:text-gray-300">
                  • {activeGrade.name}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {compaRatio < 80 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                    Below Grade Floor (&lt;80%)
                  </span>
                ) : compaRatio <= 95 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700">
                    Developing Band (80-95%)
                  </span>
                ) : compaRatio <= 105 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                    Target Midpoint Parity (96-105%)
                  </span>
                ) : compaRatio <= 120 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700">
                    Seniority Placement (106-120%)
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700">
                    Above Maximum Ceiling (&gt;120%)
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setBasicSalary(stepBenchmarkSalary)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-2xs transition flex items-center gap-1 cursor-pointer"
                  title="Auto-fill basic salary with the exact calculated step benchmark"
                >
                  <Sparkles className="w-3 h-3" />
                  Apply {selectedScale} ({stepBenchmarkSalary.toLocaleString()} ETB)
                </button>
              </div>
            </div>

            {/* Visual Range Meter Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="relative w-full h-3 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 via-emerald-500 via-amber-500 to-rose-500 rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        5,
                        activeGrade.maxBasicSalary > activeGrade.minBasicSalary
                          ? ((basicSalary - activeGrade.minBasicSalary) /
                              (activeGrade.maxBasicSalary - activeGrade.minBasicSalary)) *
                              100
                          : 50
                      )
                    )}%`,
                  }}
                />
              </div>

              {/* Range Boundary Labels */}
              <div className="flex justify-between items-center text-[10px] font-mono text-gray-500 dark:text-gray-400">
                <div>
                  <span className="text-gray-400 block">Min (Step 1)</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">
                    {activeGrade.minBasicSalary?.toLocaleString()} ETB
                  </span>
                </div>
                <div className="text-center">
                  <span className="text-gray-400 block">Midpoint (100% Compa)</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {activeGrade.midBasicSalary?.toLocaleString()} ETB
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-gray-400 block">Max (Ceiling)</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">
                    {activeGrade.maxBasicSalary?.toLocaleString()} ETB
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Basic Monthly Salary (መሠረታዊ ደመወዝ) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  required
                  value={basicSalary}
                  onChange={(e) => setBasicSalary(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
                <span className="absolute right-3 top-2 text-[10px] text-gray-400 font-bold">ETB</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Transport Allowance (የመጓጓዣ አበል)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  value={transportAllowance}
                  onChange={(e) => setTransportAllowance(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
                <span className="absolute right-3 top-2 text-[10px] text-emerald-600 font-bold">&le; 2,200 Exempt</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Site / Hardship Allowance
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  value={siteAllowance}
                  onChange={(e) => setSiteAllowance(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
                <span className="absolute right-3 top-2 text-[10px] text-gray-400 font-bold">ETB</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Responsibility Allowance
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  value={responsibilityAllowance}
                  onChange={(e) => setResponsibilityAllowance(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
                <span className="absolute right-3 top-2 text-[10px] text-gray-400 font-bold">ETB</span>
              </div>
            </div>
          </div>

          {/* Live Ethiopian Tax & Net Salary Breakdown Display */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-100 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-slate-900 border border-emerald-200 dark:border-emerald-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 mb-2 flex items-center justify-between">
              <span>የደመወዝ ቅነሳና የተጣራ ክፍያ ግምት (Monthly Statutory Withholding Estimate):</span>
              <span>Bracket: {payrollTaxBreakdown.taxRatePercent}%</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-emerald-100 dark:border-slate-700">
                <span className="text-[10px] text-gray-500 block">Gross Salary (ጠቅላላ)</span>
                <span className="font-bold text-gray-900 dark:text-white font-mono text-sm">
                  {payrollTaxBreakdown.grossSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-emerald-100 dark:border-slate-700">
                <span className="text-[10px] text-gray-500 block">Employee Pension (7%)</span>
                <span className="font-bold text-rose-600 dark:text-rose-400 font-mono text-sm">
                  -{payrollTaxBreakdown.employeePension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-emerald-100 dark:border-slate-700">
                <span className="text-[10px] text-gray-500 block">Income Tax (ገቢ ግብር)</span>
                <span className="font-bold text-rose-600 dark:text-rose-400 font-mono text-sm">
                  -{payrollTaxBreakdown.incomeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-emerald-100 dark:border-slate-700">
                <span className="text-[10px] text-gray-500 block">Employer Pension (11%)</span>
                <span className="font-bold text-blue-600 dark:text-blue-400 font-mono text-sm">
                  +{payrollTaxBreakdown.employerPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-emerald-600 text-white shadow-xs">
                <span className="text-[10px] text-emerald-100 block font-semibold">Net Take-Home (የተጣራ)</span>
                <span className="font-black font-mono text-sm">
                  {payrollTaxBreakdown.netSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 4: STATUTORY CREDENTIALS & BANKING */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-900/40 text-amber-600 font-bold text-xs flex items-center justify-center">
                4
              </span>
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  ሕጋዊና የባንክ መረጃ (Statutory Compliance &amp; Banking Credentials)
                </h3>
                <p className="text-[11px] text-gray-500">
                  MoREV Tax Identification, POEPA Pension Registry, and CBE salary disbursement account.
                </p>
              </div>
            </div>
            <span className="text-[11px] text-amber-600 font-semibold">
              Social Security &amp; Tax
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                MoREV Taxpayer TIN Number (የግብር ከፋይ መለያ)
              </label>
              <input
                type="text"
                value={tinNumber}
                onChange={(e) => setTinNumber(e.target.value)}
                placeholder="10 Digits e.g. 0048192841"
                className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                POEPA Private Pension ID (የጡረታ መለያ ቁጥር)
              </label>
              <input
                type="text"
                value={pensionId}
                onChange={(e) => setPensionId(e.target.value)}
                placeholder="e.g. PEN-8829"
                className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Disbursement Bank Name
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom
                placeholder="Select bank..."
                searchPlaceholder="Search or type bank name..."
                value={bankName}
                onChange={setBankName}
                options={[
                  { value: "Commercial Bank of Ethiopia (CBE)", label: "Commercial Bank of Ethiopia (CBE)" },
                  { value: "Awash Bank", label: "Awash Bank" },
                  { value: "Dashen Bank", label: "Dashen Bank" },
                  { value: "Bank of Abyssinia", label: "Bank of Abyssinia" },
                  { value: "Hibret Bank", label: "Hibret Bank" },
                  { value: "Cooperative Bank of Oromia", label: "Cooperative Bank of Oromia" },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Bank Account Number (የባንክ ሒሳብ ቁጥር)
              </label>
              <input
                type="text"
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                placeholder="1000482910482"
                className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Emergency Contact (የድንገተኛ ጊዜ ተጠሪ)
              </label>
              <input
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="e.g. Aster Bekele (Spouse) - 0911-334455"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider">
                Flexible Pension &amp; Retirement Eligibility Setup
              </span>
              <span className="text-[11px] font-mono text-gray-600 dark:text-gray-300">
                Employees aged ≥ {retirementAge} are automatically exempted from pension deductions
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Pension Deduction Status
                </label>
                <button
                  type="button"
                  onClick={() => setPensionEnabled((v) => !v)}
                  className={`w-full px-3 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    pensionEnabled
                      ? "bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300"
                      : "bg-slate-100 border-slate-300 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  {pensionEnabled ? "Enabled (Active)" : "Disabled (0% Exempt)"}
                </button>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Employee Pension Rate (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="30"
                  value={pensionEnabled ? employeePensionRate : 0}
                  onChange={(e) =>
                    setEmployeePensionRate(
                      Math.max(0, Math.min(30, parseFloat(e.target.value) || 0))
                    )
                  }
                  disabled={!pensionEnabled}
                  className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Company Pension Rate (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="30"
                  value={pensionEnabled ? employerPensionRate : 0}
                  onChange={(e) =>
                    setEmployerPensionRate(
                      Math.max(0, Math.min(30, parseFloat(e.target.value) || 0))
                    )
                  }
                  disabled={!pensionEnabled}
                  className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Retirement Age Threshold
                </label>
                <input
                  type="number"
                  min="50"
                  max="75"
                  value={retirementAge}
                  onChange={(e) =>
                    setRetirementAge(
                      Math.max(50, Math.min(75, parseInt(e.target.value, 10) || 60))
                    )
                  }
                  className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* CARD 5: ACADEMIC BACKGROUND & PROFESSIONAL COMPETENCY */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 font-bold text-xs flex items-center justify-center">
                5
              </span>
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  ትምህርትና የሙያ ማረጋገጫ (Education &amp; Professional Competency)
                </h3>
                <p className="text-[11px] text-gray-500">
                  Academic qualifications, specialized field, and professional practicing licenses.
                </p>
              </div>
            </div>
            <span className="text-[11px] text-indigo-600 font-semibold">
              Qualifications
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Highest Education Level
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom
                placeholder="Select education level..."
                searchPlaceholder="Search education level..."
                value={educationLevel}
                onChange={setEducationLevel}
                options={[
                  { value: "PhD", label: "Doctorate (PhD)" },
                  { value: "MSc Degree", label: "Master of Science (MSc)" },
                  { value: "BSc Degree", label: "Bachelor of Science (BSc)" },
                  { value: "BA Degree", label: "Bachelor of Arts (BA)" },
                  { value: "Advanced Diploma", label: "Advanced College Diploma" },
                  { value: "TVET Level IV", label: "TVET Level IV Certificate" },
                  { value: "High School", label: "High School Complete (Grade 12)" },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Field of Study
              </label>
              <input
                type="text"
                value={fieldOfStudy}
                onChange={(e) => setFieldOfStudy(e.target.value)}
                placeholder="e.g. Civil Engineering / COTM / Surveying"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Professional Competency License No.
              </label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="e.g. MoUDC PE-04821 / Safety Cert"
                className="w-full px-3 py-2 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Form Submission Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-gray-200 dark:border-slate-800 shadow-md flex items-center justify-between">
          <Link
            href="/hr/directory"
            className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
          >
            Cancel &amp; Return
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isPending ? "Registering Personnel..." : "Save & Onboard Employee (ሠራተኛውን መዝግብ)"}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
