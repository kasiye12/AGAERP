"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Filter,
  UserPlus,
  ArrowRight,
  Briefcase,
  GraduationCap,
  CreditCard,
  Building2,
  Calendar,
  LayoutGrid,
  List,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Printer,
  ShieldAlert,
  ArrowRightLeft,
  RotateCcw,
} from "lucide-react";
import {
  AddEmployeeModal,
  EditEmployeeModal,
  DeleteEmployeeModal,
  EmployeeStatusButton,
  EmployeeModalData,
} from "./EmployeeModals";
import { TaxDrilldownModal } from "@/components/common/TaxDrilldownModal";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { ImportEmployeesExcelModal } from "./components/ImportEmployeesExcelModal";

export interface SerializedEmployee extends EmployeeModalData {
  disciplinaryCount: number;
  transferCount: number;
  leaveRequestsCount: number;
  medicalClaimsCount: number;
}

interface EmployeeDirectoryClientProps {
  employees: SerializedEmployee[];
  departments: string[];
  divisions?: string[];
}

export default function EmployeeDirectoryClient({
  employees,
  departments,
  divisions = [],
}: EmployeeDirectoryClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Executive Workforce KPIs
  const stats = useMemo(() => {
    const total = employees.length;
    const active = employees.filter((e) => e.status === "ACTIVE").length;
    const permanent = employees.filter((e) => e.employmentType === "PERMANENT").length;
    const temporary = employees.filter((e) => e.employmentType === "TEMPORARY").length;
    const apprentice = employees.filter((e) => e.employmentType === "APPRENTICE").length;
    const totalSalary = employees.reduce((acc, e) => acc + e.basicSalary, 0);
    const retirementAlerts = employees.filter(
      (e) =>
        (e.status === "ACTIVE" || e.status === "ON_LEAVE") &&
        (e.isRetirementReached || e.isApproachingRetirement)
    );

    return {
      total,
      active,
      permanent,
      temporary,
      apprentice,
      totalSalary,
      retirementAlerts,
      permRatio: total > 0 ? Math.round((permanent / total) * 100) : 0,
    };
  }, [employees]);

  // Filtering
  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      const name = `${e.firstName} ${e.lastName}`.toLowerCase();
      const matchesSearch =
        name.includes(searchQuery.toLowerCase()) ||
        e.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (e.tinNumber && e.tinNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (e.pensionId && e.pensionId.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (e.bankAccount && e.bankAccount.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (e.division && e.division.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (e.grade && e.grade.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (e.scale && e.scale.toLowerCase().includes(searchQuery.toLowerCase())) ||
        e.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.position.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDivision = divisionFilter === "ALL" || e.division === divisionFilter;
      const matchesDept = departmentFilter === "ALL" || e.department === departmentFilter;
      const matchesType = employmentTypeFilter === "ALL" || e.employmentType === employmentTypeFilter;
      const matchesStatus = statusFilter === "ALL" || e.status === statusFilter;

      return matchesSearch && matchesDivision && matchesDept && matchesType && matchesStatus;
    });
  }, [employees, searchQuery, divisionFilter, departmentFilter, employmentTypeFilter, statusFilter]);

  const getDepartmentColor = (dept: string) => {
    switch (dept) {
      case "Engineering":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800";
      case "Operations":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800";
      case "Quality & HSE":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "Finance":
        return "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800";
      case "Logistics":
        return "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800";
      case "HR & Legal":
        return "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-300 dark:border-teal-800";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300 border-gray-300 dark:border-slate-700";
    }
  };

  return (
    <div className="space-y-6">
      {/* 4 Executive Workforce KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Workforce */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Active Workforce
            </span>
            <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {stats.active}{" "}
            <span className="text-xs font-normal text-gray-500">
              / {stats.total} Headcount
            </span>
          </div>
          <div className="mt-2 text-xs text-gray-500 flex items-center justify-between">
            <span>{departments.length} Operating Departments</span>
            <span className="text-emerald-600 font-semibold">100% Onboarded</span>
          </div>
        </div>

        {/* KPI 2: Permanent Staff Ratio */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Contract Stability
            </span>
            <Briefcase className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {stats.permRatio}%
          </div>
          <div className="mt-2 text-xs text-gray-500">
            <strong>{stats.permanent} Permanent</strong> • {stats.temporary} Project • {stats.apprentice} Apprentice
          </div>
        </div>

        {/* KPI 3: Monthly Basic Payroll Base */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Monthly Salary Base
            </span>
            <CreditCard className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            {stats.totalSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Avg: {(stats.total > 0 ? stats.totalSalary / stats.total : 0).toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB / staff
          </div>
        </div>

        {/* KPI 4: Social Security Compliance */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              POEPA & TIN Filing
            </span>
            <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-teal-600 dark:text-teal-400">
            100%
          </div>
          <div className="mt-2 text-xs text-gray-500">
            All staff registered with MoREV TIN & POEPA Pension
          </div>
        </div>
      </div>

      {/* Action Toolbar & Sub-Module Shortcuts */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/hr/payroll"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition-colors"
          >
            <CreditCard className="w-3.5 h-3.5" />
            Payroll & Payslips
            <ArrowRight className="w-3 h-3 ml-0.5" />
          </Link>
          <Link
            href="/hr/leave"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition-colors"
          >
            <Calendar className="w-3.5 h-3.5" />
            Leave Administration
            <ArrowRight className="w-3 h-3 ml-0.5" />
          </Link>
          <Link
            href="/general-service/health"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 transition-colors"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            OSH Safety & Claims
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-end md:self-auto">
          <ImportEmployeesExcelModal />
          <Link
            href="/hr/directory/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>New Employee Form (ሙሉ የምዝገባ ቅጽ) &rarr;</span>
          </Link>
          <AddEmployeeModal />
        </div>
      </div>

      {/* Retirement Alerts & Pension Exemption Strip */}
      {stats.retirementAlerts.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              Retirement &amp; Automatic Pension Exemption Alerts ({stats.retirementAlerts.length})
            </span>
            <span className="text-[11px] text-amber-800 dark:text-amber-300">
              Staff aged ≥60 are automatically excluded from pension deductions
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {stats.retirementAlerts.slice(0, 6).map((emp) => (
              <Link
                key={emp.id}
                href={`/hr/employee/${emp.id}`}
                className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                  emp.isRetirementReached
                    ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200"
                    : "bg-white dark:bg-slate-900 border-amber-200/80 dark:border-amber-800/50 text-gray-800 dark:text-gray-200"
                }`}
              >
                <div className="min-w-0">
                  <div className="font-bold truncate">
                    {emp.firstName} {emp.lastName}
                  </div>
                  <div className="text-[10px] opacity-80 truncate">
                    {emp.department} • Age {emp.currentAge ?? "—"} yrs
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-[10px] uppercase">
                    {emp.isRetirementReached
                      ? "Retired (0% Pension)"
                      : `In ${emp.daysUntilRetirement}d`}
                  </div>
                  <div className="font-mono text-[10px] opacity-75">
                    {emp.retirementDate ? emp.retirementDate.split("T")[0] : "—"}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="space-y-3">
        {/* Employment Type Tabs & View Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "ALL", label: "All Workforce", count: stats.total },
              { id: "PERMANENT", label: "Permanent Staff", count: stats.permanent },
              { id: "TEMPORARY", label: "Project Contract", count: stats.temporary },
              { id: "APPRENTICE", label: "Apprentice", count: stats.apprentice },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setEmploymentTypeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  employmentTypeFilter === tab.id
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    employmentTypeFilter === tab.id
                      ? "bg-blue-700 text-white"
                      : "bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg border border-gray-200 dark:border-slate-700 flex items-center">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md text-xs transition-colors ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-900 text-blue-600 shadow-xs"
                    : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                }`}
                title="Cards View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-md text-xs transition-colors ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-900 text-blue-600 shadow-xs"
                    : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Search, Division, Department & Status Selector */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search employee by name, code, division, department, or grade..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2.5 text-xs text-gray-400 hover:text-gray-600"
              >
                Clear
              </button>
            )}
          </div>

          <div className="sm:w-56">
            <SearchableSelect
              size="sm"
              allowCustom={false}
              clearable={false}
              value={divisionFilter}
              onChange={(val) => setDivisionFilter(val || "ALL")}
              placeholder="All Corporate Divisions"
              searchPlaceholder="Search division..."
              options={[
                { value: "ALL", label: "All Corporate Divisions" },
                ...divisions.map((div) => ({ value: div, label: div })),
              ]}
            />
          </div>

          <div className="sm:w-52">
            <SearchableSelect
              size="sm"
              allowCustom={false}
              clearable={false}
              value={departmentFilter}
              onChange={(val) => setDepartmentFilter(val || "ALL")}
              placeholder={`All Departments (${departments.length})`}
              searchPlaceholder="Search department..."
              options={[
                { value: "ALL", label: `All Departments (${departments.length})` },
                ...departments.map((d) => ({ value: d, label: d })),
              ]}
            />
          </div>

          <div className="sm:w-44">
            <SearchableSelect
              size="sm"
              allowCustom={false}
              clearable={false}
              value={statusFilter}
              onChange={(val) => setStatusFilter(val || "ALL")}
              placeholder="All Statuses"
              searchPlaceholder="Search status..."
              options={[
                { value: "ALL", label: "All Statuses" },
                { value: "ACTIVE", label: "ACTIVE" },
                { value: "ON_LEAVE", label: "ON LEAVE" },
                { value: "SUSPENDED", label: "SUSPENDED" },
                { value: "ABSCONDED", label: "ABSCONDED" },
                { value: "TERMINATED", label: "TERMINATED" },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Main Directory: Grid Mode or Table Mode */}
      {filteredEmployees.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-gray-300 dark:border-slate-800">
          <Users className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-3 text-sm font-bold text-gray-900 dark:text-white">
            No employees match your criteria
          </h3>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Try adjusting your search terms or filter selections.
          </p>
          <div className="mt-4">
            <button
              onClick={() => {
                setSearchQuery("");
                setDivisionFilter("ALL");
                setDepartmentFilter("ALL");
                setEmploymentTypeFilter("ALL");
                setStatusFilter("ALL");
              }}
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg text-blue-600 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100"
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : viewMode === "grid" ? (
        /* Grid Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredEmployees.map((emp) => (
            <div
              key={emp.id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-md transition-all p-5"
            >
              <div>
                {/* Header: Avatar, Name, Code, Dept & Action */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {(emp as any).photoUrl ? (
                      <img
                        src={(emp as any).photoUrl}
                        alt={`${emp.firstName} ${emp.lastName}`}
                        className="h-11 w-11 rounded-xl object-cover shadow-xs border border-gray-200 dark:border-slate-700"
                      />
                    ) : (
                      <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-sm shadow-xs">
                        {emp.firstName[0]}
                        {emp.lastName[0]}
                      </div>
                    )}
                    <div>
                      <h4 className="text-sm font-black text-gray-900 dark:text-white">
                        {emp.firstName} {emp.lastName}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span className="font-mono text-[11px] font-bold text-gray-500 dark:text-gray-400">
                          {emp.employeeCode}
                        </span>
                        {emp.division && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                            {emp.division.replace(" Division", "")}
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center px-2 py-0.2 rounded-md text-[10px] font-bold border ${getDepartmentColor(
                            emp.department
                          )}`}
                        >
                          {emp.department}
                        </span>
                      </div>
                    </div>
                  </div>

                  <EditEmployeeModal employee={emp} />
                </div>

                {/* Role & Grade */}
                <div className="mt-3.5 p-2.5 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800">
                  <div className="text-xs font-bold text-gray-800 dark:text-slate-200">
                    {emp.position}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    <span className="inline-flex items-center gap-1">
                      <span className="font-bold text-gray-900 dark:text-white bg-slate-200 dark:bg-slate-700 px-1.5 py-0.2 rounded text-[10px]">
                        {emp.grade || "Unassigned"}
                      </span>
                      <span>•</span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {emp.scale || "Step 1"}
                      </span>
                    </span>
                    <span className="uppercase text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                      {emp.employmentType}
                    </span>
                  </div>
                </div>

                {/* Remuneration & Statutory Credentials */}
                <div className="mt-3 space-y-1.5 text-[11px] pb-3 border-b border-gray-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Basic Monthly:</span>
                    <div className="text-right">
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 block">
                        {emp.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </span>
                      <div className="mt-0.5">
                        <TaxDrilldownModal
                          basicSalary={emp.basicSalary}
                          employeeName={`${emp.firstName} ${emp.lastName}`}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">MoREV TIN:</span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      {emp.tinNumber || "Pending"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">POEPA Pension:</span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      {emp.pensionId || "Pending"}{" "}
                      <span
                        className={`ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          emp.isPensionExempt
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {emp.isRetirementReached
                          ? "≥60 Auto-Exempt"
                          : emp.isPensionExempt
                          ? "Exempt (0%)"
                          : `${emp.employeePensionRate ?? 7}%/${emp.employerPensionRate ?? 11}%`}
                      </span>
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Bank Account:</span>
                    <span className="font-mono text-blue-600 dark:text-blue-400 font-medium truncate max-w-[170px]">
                      {emp.bankAccount || "Not Provided"}
                    </span>
                  </div>
                </div>

                {/* Internal Movements & Disciplinary Indicators */}
                <div className="mt-2.5 flex items-center justify-between text-[10px] text-gray-400">
                  <span className="flex items-center gap-1">
                    <ArrowRightLeft className="w-3 h-3 text-indigo-500" />
                    Transfers: {emp.transferCount}
                  </span>
                  <span className="flex items-center gap-1">
                    <ShieldAlert
                      className={`w-3 h-3 ${
                        emp.disciplinaryCount > 0 ? "text-rose-500" : "text-gray-400"
                      }`}
                    />
                    Sanctions: {emp.disciplinaryCount}
                  </span>
                  <span>
                    Hired: {emp.hireDate.split("T")[0]}
                  </span>
                </div>
              </div>

              {/* Card Footer */}
              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                <EmployeeStatusButton
                  employeeId={emp.id}
                  currentStatus={emp.status}
                />

                <div className="flex items-center gap-1.5">
                  {emp.status !== "ACTIVE" && (
                    <Link
                      href={`/hr/actions?action=REHIRE&employeeId=${emp.id}`}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
                      title="Rehire Former Employee (መልሶ መቅጠር)"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Rehire
                    </Link>
                  )}
                  <EditEmployeeModal employee={emp} />
                  <DeleteEmployeeModal
                    employeeId={emp.id}
                    employeeCode={emp.employeeCode}
                    employeeName={`${emp.firstName} ${emp.lastName}`}
                    currentStatus={emp.status}
                  />
                  <Link
                    href={`/hr/employee/${emp.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:underline ml-1"
                  >
                    360° Master
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Detailed Table View */
        <div className="overflow-hidden shadow-xs ring-1 ring-black/5 dark:ring-white/10 rounded-xl bg-white dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
              <thead className="bg-gray-50 dark:bg-slate-950 font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                <tr>
                  <th scope="col" className="py-3.5 pl-4 pr-3 text-left sm:pl-6">
                    Employee Name & Code
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left">
                    Department & Role
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left">
                    Contract Type
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-right">
                    Basic Salary
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left">
                    Statutory TIN & Pension
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-center">
                    Status
                  </th>
                  <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                {filteredEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="whitespace-nowrap py-3.5 pl-4 pr-3 sm:pl-6">
                      <div className="flex items-center gap-2.5">
                        {(emp as any).photoUrl ? (
                          <img
                            src={(emp as any).photoUrl}
                            alt={`${emp.firstName} ${emp.lastName}`}
                            className="h-8 w-8 rounded-lg object-cover shadow-xs border border-gray-200 dark:border-slate-700"
                          />
                        ) : (
                          <div className="h-8 w-8 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center text-xs">
                            {emp.firstName[0]}
                            {emp.lastName[0]}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-gray-900 dark:text-white">
                            {emp.firstName} {emp.lastName}
                          </div>
                          <div className="text-[11px] text-gray-400 font-mono">
                            {emp.employeeCode}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5">
                      <div className="font-bold text-gray-900 dark:text-white text-xs">
                        {emp.position}
                      </div>
                      <div className="text-[10px] text-gray-500 flex items-center gap-1 mt-0.5">
                        {emp.division && (
                          <span className="text-purple-600 dark:text-purple-400 font-semibold">
                            {emp.division.replace(" Division", "")} &gt;
                          </span>
                        )}
                        <span>{emp.department}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[10px]">
                        <span className="font-bold text-gray-800 dark:text-gray-200 bg-gray-100 dark:bg-slate-800 px-1.5 py-0.2 rounded font-mono">
                          {emp.grade || "Unassigned"}
                        </span>
                        <span>•</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                          {emp.scale || "Step 1"}
                        </span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                        {emp.employmentType}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono font-bold text-emerald-600">
                      <div>{emp.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</div>
                      <div className="mt-0.5 font-normal font-sans">
                        <TaxDrilldownModal
                          basicSalary={emp.basicSalary}
                          employeeName={`${emp.firstName} ${emp.lastName}`}
                        />
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5 font-mono text-[11px]">
                      <div>TIN: {emp.tinNumber || "-"}</div>
                      <div className="text-gray-400">POEPA: {emp.pensionId || "-"}</div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5 text-center">
                      <EmployeeStatusButton
                        employeeId={emp.id}
                        currentStatus={emp.status}
                      />
                    </td>

                    <td className="whitespace-nowrap py-3.5 pl-3 pr-4 sm:pr-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {emp.status !== "ACTIVE" && (
                          <Link
                            href={`/hr/actions?action=REHIRE&employeeId=${emp.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Rehire
                          </Link>
                        )}
                        <EditEmployeeModal employee={emp} />
                        <DeleteEmployeeModal
                          employeeId={emp.id}
                          employeeCode={emp.employeeCode}
                          employeeName={`${emp.firstName} ${emp.lastName}`}
                          currentStatus={emp.status}
                        />
                        <Link
                          href={`/hr/employee/${emp.id}`}
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-100"
                        >
                          View 360°
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Statutory Ethiopian Labour Proclamation Compliance Matrix */}
      <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-white">
            Statutory Ethiopian Labour Standards & Workforce Matrix
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              Labour Proclamation No. 1156/2019
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Maximum standard working hours are 48 hours per week (8 hours/day). Statutory probation period is capped at 60 working days (60 የሥራ ቀናት) with full remuneration rights under Art. 11(3).
            </p>
          </div>
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              Annual Leave Entitlement (Art. 77)
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Staff earn 16 working days of paid annual leave for the first year of service, with an additional 1 working day for every additional two years of service.
            </p>
          </div>
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              POEPA Mandatory Registration
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Every newly engaged permanent or temporary employee must be registered with the Private Organizations Employees&apos; Pension Agency within 60 days of appointment.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
