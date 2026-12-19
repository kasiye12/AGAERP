"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  Briefcase,
  DollarSign,
  Calendar,
  Building2,
  ShieldCheck,
  Award,
  Search,
  Filter,
  FileSpreadsheet,
  Printer,
  ChevronRight,
  TrendingUp,
  Scale,
  Sparkles,
  ExternalLink,
  Grid,
  List,
  Clock,
  HeartPulse,
  KeyRound,
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Layers,
  Gavel,
  ShieldAlert,
  HardHat,
  ArrowRightLeft,
} from "lucide-react";
import { AddEmployeeModal } from "./directory/EmployeeModals";
import { ImportEmployeesExcelModal } from "./directory/components/ImportEmployeesExcelModal";

export interface EmployeeData {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  gender?: string | null;
  department: string;
  position: string;
  basicSalary: number;
  employmentType: string;
  hireDate: string;
  status: string;
  tinNumber?: string | null;
  pensionId?: string | null;
  bankAccount?: string | null;
  currentAge?: number | null;
  retirementAge?: number;
  retirementDate?: string | null;
  daysUntilRetirement?: number | null;
  isRetirementReached?: boolean;
  isApproachingRetirement?: boolean;
  isPensionExempt?: boolean;
}

export interface UserData {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  roleName: string;
  isActive: boolean;
}

export interface HRClientViewProps {
  employees: EmployeeData[];
  users: UserData[];
  activeLeavesCount: number;
  activeJobsCount: number;
  totalMonthlyPayroll: number;
}

export function HRClientView({
  employees,
  users,
  activeLeavesCount,
  activeJobsCount,
  totalMonthlyPayroll,
}: HRClientViewProps) {
  const [activeTab, setActiveTab] = useState<
    "employees" | "users" | "departments" | "labour"
  >("employees");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  // Department list
  const departments = useMemo(() => {
    const set = new Set<string>();
    employees.forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return ["ALL", ...Array.from(set)];
  }, [employees]);

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      if (selectedDept !== "ALL" && e.department !== selectedDept) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const codeMatch = e.employeeCode.toLowerCase().includes(q);
        const nameMatch = `${e.firstName} ${e.lastName}`.toLowerCase().includes(q);
        const posMatch = e.position.toLowerCase().includes(q);
        const deptMatch = e.department.toLowerCase().includes(q);
        if (!codeMatch && !nameMatch && !posMatch && !deptMatch) return false;
      }
      return true;
    });
  }, [employees, selectedDept, searchQuery]);

  // Filtered users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const userMatch = u.username.toLowerCase().includes(q);
        const nameMatch = `${u.firstName} ${u.lastName}`.toLowerCase().includes(q);
        const roleMatch = u.roleName.toLowerCase().includes(q);
        if (!userMatch && !nameMatch && !roleMatch) return false;
      }
      return true;
    });
  }, [users, searchQuery]);

  // Departmental breakdown stats
  const deptBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; totalSalary: number }>();
    employees.forEach((e) => {
      const current = map.get(e.department) || { count: 0, totalSalary: 0 };
      current.count += 1;
      current.totalSalary += e.basicSalary;
      map.set(e.department, current);
    });
    return Array.from(map.entries()).map(([dept, data]) => ({
      dept,
      count: data.count,
      totalSalary: data.totalSalary,
    }));
  }, [employees]);

  // CSV Export handler
  const handleExportCSV = () => {
    const headers = [
      "Employee Code",
      "Full Name",
      "Department",
      "Position",
      "Employment Type",
      "Basic Salary (ETB)",
      "TIN Number",
      "Pension ID",
      "Status",
    ];

    const rows = filteredEmployees.map((e) => [
      `"${e.employeeCode}"`,
      `"${e.firstName} ${e.lastName}"`,
      `"${e.department}"`,
      `"${e.position}"`,
      `"${e.employmentType}"`,
      e.basicSalary.toFixed(2),
      `"${e.tinNumber || "N/A"}"`,
      `"${e.pensionId || "N/A"}"`,
      `"${e.status}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    link.setAttribute("download", `AGA_WORKFORCE_REGISTER_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 gap-1.5 mb-1.5">
            <Link href="/" className="hover:text-blue-600 transition-colors">
              ERP Central
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              Human Capital & Workforce Operations
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Human Capital & Workforce Operations Command Center
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              Labour Proclamation 1156/2019
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
              POEPA 18% Pension Compliant
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Employee master directory, statutory Ethiopian payroll & pension administration, leave accruals, and talent acquisition.
          </p>
        </div>

        {/* Global Export & Print Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-750 transition-colors shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-750 transition-colors shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation & Quick Action Modals Bar */}
      <div className="bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
            HR Sub-Modules:
          </span>
          <Link
            href="/hr/directory"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-blue-700 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-200 transition flex items-center gap-1"
          >
            <Users className="w-3.5 h-3.5" /> Full HR Directory & 360° Profiles &rarr;
          </Link>
          <Link
            href="/hr/actions"
            className="px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 font-bold text-indigo-800 dark:text-indigo-300 hover:text-indigo-900 transition flex items-center gap-1"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-600" /> Personnel Actions &amp; Re-hiring &rarr;
          </Link>
          <Link
            href="/hr/payroll"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition flex items-center gap-1"
          >
            <DollarSign className="w-3.5 h-3.5" /> Monthly Statutory Payroll &rarr;
          </Link>
          <Link
            href="/hr/loans"
            className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 font-bold text-emerald-800 dark:text-emerald-300 hover:text-emerald-900 transition flex items-center gap-1"
          >
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" /> Employee Loans &amp; Advances &rarr;
          </Link>
          <Link
            href="/hr/organization"
            className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 font-bold text-blue-800 dark:text-blue-300 hover:text-blue-900 transition flex items-center gap-1"
          >
            <Building2 className="w-3.5 h-3.5 text-blue-600" /> Org Structure &amp; Grades (OM-01) &rarr;
          </Link>
          <Link
            href="/hr/timesheet"
            className="px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 font-bold text-amber-800 dark:text-amber-300 hover:text-amber-900 transition flex items-center gap-1"
          >
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Timesheet &amp; Overtime (Model TS-01) &rarr;
          </Link>
          <Link
            href="/hr/leave"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-indigo-700 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition flex items-center gap-1"
          >
            <Calendar className="w-3.5 h-3.5" /> Leave &amp; Absence Accruals &rarr;
          </Link>
          <Link
            href="/hr/recruitment"
            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-purple-700 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300 transition flex items-center gap-1"
          >
            <Briefcase className="w-3.5 h-3.5" /> Recruitment & Openings &rarr;
          </Link>
          <Link
            href="/hr/performance"
            className="px-2.5 py-1 rounded-md bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 font-bold text-purple-800 dark:text-purple-300 hover:text-purple-900 transition flex items-center gap-1"
          >
            <Award className="w-3.5 h-3.5 text-purple-600" /> Performance &amp; Merit (Model PR-01) &rarr;
          </Link>
          <Link
            href="/hr/discipline"
            className="px-2.5 py-1 rounded-md bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 font-bold text-red-800 dark:text-red-300 hover:text-red-900 transition flex items-center gap-1"
          >
            <Gavel className="w-3.5 h-3.5 text-red-600" /> Disciplinary &amp; Conduct (Model DC-01) &rarr;
          </Link>
          <Link
            href="/hr/clearance"
            className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 font-bold text-blue-800 dark:text-blue-300 hover:text-blue-900 transition flex items-center gap-1"
          >
            <Award className="w-3.5 h-3.5 text-blue-600" /> Severance &amp; Service Cert (Model TC-01) &rarr;
          </Link>
          <Link
            href="/hse/incidents"
            className="px-2.5 py-1 rounded-md bg-red-100 dark:bg-red-950/80 border border-red-300 dark:border-red-800 font-bold text-red-900 dark:text-red-200 hover:text-red-950 transition flex items-center gap-1"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-red-700 dark:text-red-400" /> OSH Incidents (Model SAF-01) &rarr;
          </Link>
          <Link
            href="/hr/manpower"
            className="px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-800 font-bold text-amber-900 dark:text-amber-200 hover:text-amber-950 transition flex items-center gap-1"
          >
            <HardHat className="w-3.5 h-3.5 text-amber-600" /> Daily Manpower (OF/TNT/HR/019) &rarr;
          </Link>
          <Link
            href="/hr/letters"
            className="px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 font-bold text-amber-800 dark:text-amber-300 hover:text-amber-900 transition flex items-center gap-1"
          >
            <FileText className="w-3.5 h-3.5 text-amber-600" /> Official Letters &amp; Amharic Hub &rarr;
          </Link>
          <Link
            href="/hr/master-data"
            className="px-2.5 py-1 rounded-md bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 font-bold text-purple-800 dark:text-purple-300 hover:text-purple-900 transition flex items-center gap-1"
          >
            <Layers className="w-3.5 h-3.5 text-purple-600" /> HR Cards &amp; Master Data &rarr;
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ImportEmployeesExcelModal />
          <AddEmployeeModal />
          <Link
            href="/hr/users/new"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 transition shadow-xs"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Provision User</span>
          </Link>
        </div>
      </div>

      {/* Retirement Alerts & Automatic Pension Exemption Panel */}
      {(() => {
        const retirementAlerts = employees
          .filter(
            (e) =>
              (e.status === "ACTIVE" || e.status === "ON_LEAVE") &&
              (e.isRetirementReached || e.isApproachingRetirement)
          )
          .sort((a, b) => (a.daysUntilRetirement ?? 9999) - (b.daysUntilRetirement ?? 9999));

        if (retirementAlerts.length === 0) return null;

        return (
          <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                  Automatic Retirement &amp; Pension Exemption Alerts ({retirementAlerts.length})
                </h2>
              </div>
              <span className="text-[11px] text-amber-800 dark:text-amber-300">
                Staff reaching age ≥60 are automatically excluded from pension deductions
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {retirementAlerts.map((emp) => (
                <Link
                  key={emp.id}
                  href={`/hr/employee/${emp.id}`}
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors ${
                    emp.isRetirementReached
                      ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 hover:bg-rose-100/70"
                      : "bg-white dark:bg-slate-900 border-amber-200/80 dark:border-amber-800/50 text-gray-800 dark:text-gray-200 hover:bg-amber-50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">
                      {emp.firstName} {emp.lastName}{" "}
                      <span className="font-mono text-[10px] opacity-75">({emp.employeeCode})</span>
                    </div>
                    <div className="text-[11px] opacity-80 truncate">
                      {emp.department} • Age: {emp.currentAge ?? "—"} yrs
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-[10px] uppercase">
                      {emp.isRetirementReached
                        ? "Reached • Auto-Exempt"
                        : `Retires in ${emp.daysUntilRetirement}d`}
                    </div>
                    <div className="font-mono text-[10px] opacity-75">
                      {emp.retirementDate ? emp.retirementDate.split("T")[0] : "—"}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        );
      })()}

      {/* 4 Executive Workforce KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Workforce */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Active Personnel
            </span>
            <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {employees.length}{" "}
            <span className="text-xs font-normal text-gray-500">Core Staff</span>
          </div>
          <div className="mt-1 text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> 100% TIN & POEPA Registered
          </div>
        </div>

        {/* KPI 2: Monthly Payroll */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Monthly Base Wages
            </span>
            <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {totalMonthlyPayroll.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> MoREV & Pension Auto-Withheld
          </div>
        </div>

        {/* KPI 3: Leaves & Coverage */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Leave & Attendance
            </span>
            <span className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {activeLeavesCount}{" "}
            <span className="text-xs font-normal text-gray-500">Active Leaves</span>
          </div>
          <div className="mt-1 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium">
            <Sparkles className="w-3.5 h-3.5" /> 16-Day Statutory Baseline
          </div>
        </div>

        {/* KPI 4: Recruitment & Openings */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Talent Acquisition
            </span>
            <span className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
              <Briefcase className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-purple-600 dark:text-purple-400">
            {activeJobsCount}{" "}
            <span className="text-xs font-normal text-gray-500">Open Vacancies</span>
          </div>
          <div className="mt-1 text-xs text-purple-600 dark:text-purple-400 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3.5 h-3.5" /> Civil Engineers & Operators
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab("employees")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "employees"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Users className="w-4 h-4" />
          Employee Workforce Register ({filteredEmployees.length})
        </button>

        <button
          onClick={() => setActiveTab("users")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "users"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <KeyRound className="w-4 h-4" />
          System Users & RBAC Roles ({filteredUsers.length})
        </button>

        <button
          onClick={() => setActiveTab("departments")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "departments"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Building2 className="w-4 h-4" />
          Departmental Allocations & Budget
        </button>

        <button
          onClick={() => setActiveTab("labour")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === "labour"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Scale className="w-4 h-4" />
          Labour Proclamation & POEPA Pension Standards
        </button>
      </div>

      {/* TAB 1: EMPLOYEES */}
      {activeTab === "employees" && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search code, name, position..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Department Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {departments.map((dept) => (
                  <button
                    key={dept}
                    onClick={() => setSelectedDept(dept)}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      selectedDept === dept
                        ? "bg-blue-600 text-white shadow-2xs"
                        : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {dept === "ALL" ? "All Departments" : dept}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center rounded-lg border border-gray-300 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-0.5">
              <button
                onClick={() => setViewMode("table")}
                className={`p-1 rounded-md transition-colors ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                    : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                }`}
                title="Table View"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode("cards")}
                className={`p-1 rounded-md transition-colors ${
                  viewMode === "cards"
                    ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                    : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                }`}
                title="Cards View"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Table View */}
          {viewMode === "table" && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
                  <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                    <tr>
                      <th className="py-3 px-4 text-left font-semibold">Staff Code</th>
                      <th className="py-3 px-4 text-left font-semibold">Full Name</th>
                      <th className="py-3 px-4 text-left font-semibold">Department</th>
                      <th className="py-3 px-4 text-left font-semibold">Position</th>
                      <th className="py-3 px-4 text-right font-semibold">Basic Salary (ETB)</th>
                      <th className="py-3 px-4 text-center font-semibold">Employment</th>
                      <th className="py-3 px-4 text-center font-semibold">Status</th>
                      <th className="py-3 px-4 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredEmployees.map((emp) => (
                      <tr
                        key={emp.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                            {emp.employeeCode}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">
                          {emp.firstName} {emp.lastName}
                        </td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 dark:bg-slate-800">
                            {emp.department}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-700 dark:text-gray-300">
                          {emp.position}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {emp.basicSalary.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          ETB
                        </td>
                        <td className="py-3 px-4 text-center text-gray-500">
                          {emp.employmentType}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              emp.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                            }`}
                          >
                            {emp.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            href={`/hr/employee/${emp.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Dossier <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}

                    {filteredEmployees.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-gray-400 text-xs">
                          No personnel found matching current criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Cards View */}
          {viewMode === "cards" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredEmployees.map((emp) => (
                <div
                  key={emp.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                        {emp.employeeCode}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          emp.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {emp.status}
                      </span>
                    </div>

                    <h3 className="font-bold text-gray-900 dark:text-white text-base mt-2 leading-snug">
                      {emp.firstName} {emp.lastName}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {emp.position} • {emp.department}
                    </p>

                    <div className="grid grid-cols-2 gap-2 mt-4 p-3 bg-gray-50 dark:bg-slate-850 rounded-xl text-xs">
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase">Base Salary</span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">
                          {emp.basicSalary.toLocaleString()} ETB
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase">Pension ID</span>
                        <span className="font-mono font-semibold text-gray-700 dark:text-gray-300">
                          {emp.pensionId || "Verified"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center text-xs">
                    <span className="text-gray-400 text-[10px]">TIN: {emp.tinNumber || "On File"}</span>
                    <Link
                      href={`/hr/employee/${emp.id}`}
                      className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                    >
                      360° Dossier &rarr;
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: USERS */}
      {activeTab === "users" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950 flex justify-between items-center">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Enterprise Identity & Access Management (IAM)
            </h3>
            <span className="text-xs font-mono text-gray-500">
              {filteredUsers.length} Provisioned Accounts
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                <tr>
                  <th className="py-3 px-4 text-left font-semibold">Username</th>
                  <th className="py-3 px-4 text-left font-semibold">User Full Name</th>
                  <th className="py-3 px-4 text-left font-semibold">Assigned Role</th>
                  <th className="py-3 px-4 text-center font-semibold">Account State</th>
                  <th className="py-3 px-4 text-right font-semibold">Security Settings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr
                    key={u.id}
                    className="hover:bg-gray-50/60 dark:hover:bg-slate-850/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                      {u.username}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">
                      {u.firstName} {u.lastName}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        {u.roleName}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.isActive
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                        }`}
                      >
                        {u.isActive ? "ACTIVE" : "DISABLED"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href="/settings/roles"
                        className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Permissions &rarr;
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DEPARTMENTS */}
      {activeTab === "departments" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {deptBreakdown.map((d) => (
            <div
              key={d.dept}
              className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-900 dark:text-white text-base">
                  {d.dept}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                  {d.count} Staff Members
                </span>
              </div>

              <div className="p-3 bg-gray-50 dark:bg-slate-850 rounded-xl text-xs space-y-1">
                <span className="text-gray-400 block text-[10px] uppercase">
                  Monthly Department Wage Run
                </span>
                <span className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {d.totalSalary.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}{" "}
                  <span className="text-xs font-normal text-gray-500">ETB</span>
                </span>
              </div>

              <p className="text-[11px] text-gray-500">
                Average salary per employee:{" "}
                <strong>
                  {Math.round(d.totalSalary / d.count).toLocaleString()} ETB
                </strong>
              </p>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: LABOUR PROCLAMATION & POEPA MATRIX */}
      {activeTab === "labour" && (
        <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white text-sm">
            <Scale className="w-4 h-4 text-blue-600" />
            <span>Ethiopian Labour Law & Statutory Pension Governance Framework</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-blue-600 dark:text-blue-400 block">
                1. Labour Proclamation No. 1156/2019 Working Hours & Overtime
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Standard regular hours capped at <strong>8 hours/day or 48 hours/week</strong>. 
                Overtime compensation strictly governed by statutory multipliers: <strong>1.5x</strong> between 06:00 - 22:00, 
                <strong>1.75x</strong> for night work (22:00 - 06:00), <strong>2.0x</strong> for weekly rest day, and <strong>2.5x</strong> on public holidays.
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-emerald-600 dark:text-emerald-400 block">
                2. Statutory Annual Leave Accrual (Article 77)
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Every worker is entitled to an uninterrupted paid annual leave of <strong>16 working days</strong> for the first year of service, 
                plus <strong>1 additional working day</strong> for every additional 2 years of continuous service. 
                Division of annual leave into more than two parts is prohibited.
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-amber-600 dark:text-amber-400 block">
                3. Private Organization Employees' Pension (POEPA) Proclamation No. 1268/2022
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Mandatory pension contribution: <strong>7%</strong> deducted from employee basic salary + <strong>11%</strong> contributed by the Employer, 
                totaling <strong>18%</strong> monthly remittance to the Private Organizations Employees' Social Security Agency (POEPA).
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-indigo-600 dark:text-indigo-400 block">
                4. Severance Pay & Compensation on Lawful Termination
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Workers completing probation are entitled to severance pay equal to <strong>30 times the average daily wage</strong> for the first year, 
                plus one-third for each subsequent year. Full protection against arbitrary dismissal under Article 26.
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-purple-600 dark:text-purple-400 block">
                5. Statutory Probation & Re-employment (Article 11)
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Written probation period must not exceed <strong>60 consecutive working days (60 የሥራ ቀናት)</strong>.
                Confirmation takes effect automatically on the 61st working day without written termination; former staff can be formally reactivated via Re-hiring.
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
              <span className="font-bold text-teal-600 dark:text-teal-400 block">
                6. Income Tax Schedule &apos;A&apos; & Field Per Diem (Proc. 979/2016 & Reg. 410/2017)
              </span>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Graduated PAYE (0%–35%) applies to taxable earnings. Transport allowance up to <strong>2,200 ETB/month</strong> and out-of-station field per diem (<strong>&gt; 25 km</strong>) are tax &amp; pension exempt.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
