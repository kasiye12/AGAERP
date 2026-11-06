"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  DollarSign,
  Award,
  Layers,
  Search,
  Plus,
  Download,
  ShieldCheck,
  Briefcase,
  ChevronRight,
  TrendingUp,
  Scale,
  BadgeCheck,
  ExternalLink,
  ChevronDown,
  CheckCircle2,
  Info,
  Calendar,
  Clock,
  Landmark,
} from "lucide-react";
import {
  NewOrgUnitModal,
  EditOrgUnitModal,
  ViewOrgUnitModal,
  DeleteOrgUnitButton,
  NewSalaryGradeModal,
  EditSalaryGradeModal,
  ViewSalaryGradeModal,
  DeleteSalaryGradeScaleButton,
} from "./OrganizationModals";

export interface DepartmentItem {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  division: string | null;
  headOfDepartment: string | null;
  costCenterCode: string | null;
  description: string | null;
  isActive: boolean;
  positionCount: number;
  activeStaffCount: number;
}

export interface DivisionItem {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  note: string | null;
  departmentCode: string | null;
  departmentName?: string;
  isActive: boolean;
}

export function OrganizationClientView({
  units,
  grades,
  employeeCount,
  departments = [],
  divisions = [],
  divStaffMap = {},
}: {
  units: any[];
  grades: any[];
  employeeCount: number;
  departments?: DepartmentItem[];
  divisions?: DivisionItem[];
  divStaffMap?: Record<string, number>;
}) {
  const [activeTab, setActiveTab] = useState<"hierarchy" | "divisions" | "grades" | "statutory">("hierarchy");
  const [showUnitModal, setShowUnitModal] = useState(false);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [selectedGradeForSteps, setSelectedGradeForSteps] = useState<any | null>(null);
  const [gradeSearch, setGradeSearch] = useState("");
  const [divisionSearch, setDivisionSearch] = useState("");

  // Executive KPI Metrics
  const totalCapacity = units.reduce((acc, u) => acc + (u.totalStaffCount || 0), 0);
  const avgMidpoint =
    grades.length > 0
      ? grades.reduce((acc, g) => acc + Number(g.midpointSalary || 0), 0) / grades.length
      : 0;

  // Filtered divisions
  const filteredDivisions = useMemo(() => {
    if (!divisionSearch) return divisions;
    const q = divisionSearch.toLowerCase();
    return divisions.filter(
      (d) =>
        d.code.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        (d.nameAmharic && d.nameAmharic.includes(divisionSearch)) ||
        (d.departmentCode && d.departmentCode.toLowerCase().includes(q)) ||
        (d.note && d.note.toLowerCase().includes(q))
    );
  }, [divisions, divisionSearch]);

  // Filtered salary grades
  const filteredGrades = useMemo(() => {
    if (!gradeSearch) return grades;
    const q = gradeSearch.toLowerCase();
    return grades.filter(
      (g) =>
        g.gradeCode.toLowerCase().includes(q) ||
        g.gradeName.toLowerCase().includes(q) ||
        (g.gradeNameAmharic && g.gradeNameAmharic.toLowerCase().includes(q))
    );
  }, [grades, gradeSearch]);

  // Executive Units (Board, MD) vs Operational Divisions
  const executiveUnits = units.filter(
    (u) => u.unitType === "BOARD" || u.unitType === "EXECUTIVE_OFFICE"
  );
  const operationalUnits = units.filter(
    (u) => u.unitType !== "BOARD" && u.unitType !== "EXECUTIVE_OFFICE"
  );

  // Group departments by division
  const departmentsByDivision = useMemo(() => {
    const map: Record<string, DepartmentItem[]> = {};
    departments.forEach((dept) => {
      const divKey = dept.division || "Unassigned Division";
      if (!map[divKey]) map[divKey] = [];
      map[divKey].push(dept);
    });
    return map;
  }, [departments]);

  // Compute 9-step progression for a grade
  const computeSteps = (min: number, max: number) => {
    const steps = [];
    for (let i = 1; i <= 9; i++) {
      const stepVal = min + ((i - 1) / 8) * (max - min);
      steps.push({
        step: `Step ${i}`,
        salary: Math.round(stepVal),
      });
    }
    return steps;
  };

  const exportGradesCsv = () => {
    const headers = [
      "Grade Code",
      "Grade Name",
      "Amharic Name",
      "Minimum Salary (ETB)",
      "Midpoint Salary (ETB)",
      "Maximum Salary (ETB)",
      "Transport Allow (ETB)",
      "Housing Allow (ETB)",
      "Telecom Allow (ETB)",
      "Min Experience (Years)",
      "Minimum Education",
    ];

    const rows = grades.map((g) => [
      g.gradeCode,
      `"${g.gradeName.replace(/"/g, '""')}"`,
      `"${(g.gradeNameAmharic || "").replace(/"/g, '""')}"`,
      g.minimumSalary,
      g.midpointSalary,
      g.maximumSalary,
      g.transportAllowance,
      g.housingAllowance,
      g.communicationAllowance,
      g.minExperienceYears,
      `"${(g.minimumEducation || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Salary_Grade_Scales_OM02_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Divisions & Departments
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              {operationalUnits.length} Divisions • {departments.length} Depts
            </p>
            <span className="text-[11px] text-slate-400">Hierarchy Levels 1-4</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Salary Grade Bands
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              {grades.length} Canonical Grades
            </p>
            <span className="text-[11px] text-slate-400">GRADE-I through GRADE-X</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Workforce
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              {employeeCount} Active Staff
            </p>
            <span className="text-[11px] text-slate-400">Total Planned Capacity: {totalCapacity}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Avg Midpoint Salary
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(avgMidpoint / 1000).toFixed(1)}k
            </p>
            <span className="text-[11px] text-slate-400">Monthly Compensation Base</span>
          </div>
        </div>
      </div>

      {/* Desk Switcher & Action Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setActiveTab("hierarchy")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "hierarchy"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Organizational Tree & Departments (HR-OM-002)
          </button>
          <button
            onClick={() => setActiveTab("divisions")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "divisions"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Corporate Divisions ({divisions.length} ክፍሎች)
          </button>
          <button
            onClick={() => setActiveTab("grades")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "grades"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Salary Grade Scales & 9-Step Bands (HR-OM-014) ({grades.length})
          </button>
          <button
            onClick={() => setActiveTab("statutory")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "statutory"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Statutory Framework & Labor Governance (HR-OM-017)
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {activeTab === "grades" && (
            <button
              onClick={exportGradesCsv}
              title="Export Salary Scales CSV"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={() => setShowUnitModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Unit
          </button>

          <button
            onClick={() => setShowGradeModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-xs whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Salary Band
          </button>
        </div>
      </div>

      {/* Tab 1: Organization Hierarchy Tree Desk */}
      {activeTab === "hierarchy" && (
        <div className="space-y-6">
          {/* Executive Directorate Block */}
          {executiveUnits.length > 0 && (
            <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-6 rounded-2xl shadow-md border border-slate-800 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-700/60">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-200">
                      Corporate Governance & Executive Directorate
                    </h3>
                    <p className="text-xs text-slate-400">
                      Supreme executive oversight, strategic board control, and Office of the Managing Director / CEO.
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-900/60 text-indigo-300 border border-indigo-700/60">
                  Level 1 Executive Apex
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {executiveUnits.map((unit) => (
                  <div
                    key={unit.id}
                    className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/30 text-indigo-300">
                          {unit.code}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400 mr-1">
                            {unit.unitType}
                          </span>
                          <ViewOrgUnitModal unit={unit} />
                          <EditOrgUnitModal unit={unit} />
                          <DeleteOrgUnitButton id={unit.id} unitName={unit.name} />
                        </div>
                      </div>
                      <h4 className="font-black text-base mt-2 text-white">{unit.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{unit.nameAmharic}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-700 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Head Position</span>
                        <span className="font-bold text-slate-200">{unit.headPosition}</span>
                        {unit.headEmployeeName && (
                          <span className="text-indigo-300 text-[11px] block mt-0.5">
                            {unit.headEmployeeName}
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 block text-[10px]">Planned Staff</span>
                        <span className="font-mono font-bold text-white">
                          {unit.totalStaffCount} Members
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Operational Divisions & Constituent Departments */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Operational Divisions & Subsidiary Departments (HR-OM-002)
                </h3>
                <p className="text-xs text-slate-500">
                  Multi-tier corporate organizational structure with cost centers, reporting officers, and active staff headcount.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {operationalUnits.map((div) => {
                const subDepts = departmentsByDivision[div.name] || [];
                const actualStaff = divStaffMap[div.name] || subDepts.reduce((acc, d) => acc + d.activeStaffCount, 0);

                return (
                  <div
                    key={div.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-5 space-y-4"
                  >
                    {/* Division Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 shrink-0">
                          <Layers className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                              {div.code}
                            </span>
                            <h4 className="font-black text-base text-slate-900 dark:text-white">
                              {div.name}
                            </h4>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {div.nameAmharic} • Headed by:{" "}
                            <strong className="text-slate-800 dark:text-slate-200">
                              {div.headPosition}
                            </strong>
                            {div.headEmployeeName && (
                              <span className="text-blue-600 dark:text-blue-400 ml-1">
                                ({div.headEmployeeName})
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-start sm:self-auto">
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block font-bold uppercase">
                            Headcount
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            {actualStaff} Active
                          </span>
                          <span className="text-[10px] text-slate-400 ml-1">
                            / {div.totalStaffCount} Cap
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <ViewOrgUnitModal unit={div} />
                          <EditOrgUnitModal unit={div} />
                          <DeleteOrgUnitButton id={div.id} unitName={div.name} />
                          <Link
                            href={`/hr/directory?division=${encodeURIComponent(div.name)}`}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
                            title="View Division Staff"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* Constituent Departments Grid */}
                    {subDepts.length === 0 ? (
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs text-slate-400 italic">
                        No sub-departments currently registered under this division.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {subDepts.map((dept) => (
                          <div
                            key={dept.id}
                            className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-blue-400 dark:hover:border-blue-600 transition-all flex flex-col justify-between space-y-2.5"
                          >
                            <div>
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                                  {dept.code}
                                </span>
                                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                  {dept.costCenterCode || "CC-CORP"}
                                </span>
                              </div>

                              <h5 className="font-bold text-xs text-slate-900 dark:text-white mt-1.5">
                                {dept.name}
                              </h5>
                              {dept.nameAmharic && (
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {dept.nameAmharic}
                                </p>
                              )}

                              <div className="mt-2 text-[11px] text-slate-500 space-y-0.5">
                                <div>
                                  HOD:{" "}
                                  <span className="font-medium text-slate-800 dark:text-slate-200">
                                    {dept.headOfDepartment || "Unassigned"}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-[11px]">
                              <span className="text-slate-500">
                                {dept.positionCount} Job Positions
                              </span>
                              <Link
                                href={`/hr/directory?department=${encodeURIComponent(dept.name)}`}
                                className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400 hover:underline"
                              >
                                <span>{dept.activeStaffCount} Staff</span>
                                <ChevronRight className="w-3 h-3" />
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Official Corporate Divisions */}
      {activeTab === "divisions" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-purple-600" />
                  <span>Official Corporate Divisions ({divisions.length} የድርጅቱ ዋና ክፍሎች)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Standardized corporate division taxonomy linked to parent departments and operational cost centers.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search divisions..."
                    value={divisionSearch}
                    onChange={(e) => setDivisionSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <Link
                  href="/hr/master-data"
                  className="px-3 py-1.5 rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-bold text-xs hover:bg-purple-100 dark:hover:bg-purple-900/60 transition flex items-center gap-1.5 shadow-2xs whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Master Data Hub</span>
                </Link>
              </div>
            </div>

            {/* Divisions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredDivisions.map((div) => {
                const staffCount = divStaffMap[div.name] || 0;
                return (
                  <div
                    key={div.id}
                    className="p-4 rounded-2xl bg-slate-50/60 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 transition-all flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                          {div.code}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          {div.isActive ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </div>

                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        {div.name}
                      </h4>
                      {div.nameAmharic && (
                        <p className="text-xs text-slate-500 font-serif mt-0.5">
                          {div.nameAmharic}
                        </p>
                      )}

                      <div className="mt-2 text-[11px] text-slate-500 space-y-1">
                        <div>
                          Parent Dept:{" "}
                          <span className="font-semibold text-blue-600 dark:text-blue-400">
                            {div.departmentCode || "General"}
                          </span>
                          {div.departmentName && (
                            <span className="text-slate-600 dark:text-slate-400 ml-1">
                              • {div.departmentName}
                            </span>
                          )}
                        </div>
                        {div.note && (
                          <p className="text-slate-400 text-[10px] line-clamp-2">
                            {div.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        Staff: <strong className="text-slate-800 dark:text-slate-200">{staffCount} Active</strong>
                      </span>
                      <Link
                        href={`/hr/directory?division=${encodeURIComponent(div.name)}`}
                        className="inline-flex items-center gap-1 font-bold text-purple-600 dark:text-purple-400 hover:underline text-[11px]"
                      >
                        <span>View Staff</span>
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Salary Grade Scales Desk */}
      {activeTab === "grades" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Master 10-Tier Salary Grade Scale Matrix (Form Model OM-02 / HR-OM-014)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Statutory base salary brackets (Min / Mid / Max in ETB), 9-step progression rates, allowances, and qualifications.
                </p>
              </div>

              <div className="relative sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter grade code or name..."
                  value={gradeSearch}
                  onChange={(e) => setGradeSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold bg-slate-50/50 dark:bg-slate-800/30">
                    <th className="p-3.5">Grade</th>
                    <th className="p-3.5">Grade Designation</th>
                    <th className="p-3.5 text-right">Minimum (Step 1)</th>
                    <th className="p-3.5 text-right">Midpoint (100% Compa)</th>
                    <th className="p-3.5 text-right">Maximum (Step 9)</th>
                    <th className="p-3.5 text-right">Transport</th>
                    <th className="p-3.5 text-right">Housing</th>
                    <th className="p-3.5">Min Education</th>
                    <th className="p-3.5">Min Exp</th>
                    <th className="p-3.5 text-center">9-Step Scale</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredGrades.map((grade) => (
                    <tr
                      key={grade.id}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="p-3.5 font-mono font-bold text-blue-600 dark:text-blue-400">
                        {grade.gradeCode}
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {grade.gradeName}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {grade.gradeNameAmharic}
                        </div>
                      </td>
                      <td className="p-3.5 font-mono text-right text-slate-700 dark:text-slate-300">
                        {Number(grade.minimumSalary).toLocaleString()} ETB
                      </td>
                      <td className="p-3.5 font-mono text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {Number(grade.midpointSalary).toLocaleString()} ETB
                      </td>
                      <td className="p-3.5 font-mono text-right text-slate-700 dark:text-slate-300">
                        {Number(grade.maximumSalary).toLocaleString()} ETB
                      </td>
                      <td className="p-3.5 font-mono text-right text-amber-600">
                        {Number(grade.transportAllowance).toLocaleString()}
                        <span className="text-[9px] text-emerald-600 block">(&le; 2.2k exempt)</span>
                      </td>
                      <td className="p-3.5 font-mono text-right text-purple-600">
                        {Number(grade.housingAllowance).toLocaleString()}
                      </td>
                      <td className="p-3.5 text-slate-700 dark:text-slate-300">
                        {grade.minimumEducation}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">
                        {grade.minExperienceYears} yrs
                      </td>
                      <td className="p-3.5 text-center">
                        <button
                          onClick={() => setSelectedGradeForSteps(grade)}
                          className="px-2 py-1 rounded-md text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 cursor-pointer"
                        >
                          View 9 Steps
                        </button>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <ViewSalaryGradeModal grade={grade} />
                          <EditSalaryGradeModal grade={grade} />
                          <DeleteSalaryGradeScaleButton id={grade.id} gradeName={`${grade.gradeCode} - ${grade.gradeName}`} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Compa-Ratio Parity Guide Card */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-emerald-600" />
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Compa-Ratio Banding Governance Standard (የደመወዝ ተመጣጣኝነት ስኬል)
              </h4>
            </div>
            <p className="text-xs text-slate-500">
              Formula: Compa-Ratio % = (Actual Basic Salary / Grade Midpoint Salary) &times; 100%. Ensures equity across engineering, fleet, and corporate divisions.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                <span className="font-bold text-xs text-amber-800 dark:text-amber-300 block">
                  &lt; 80%: Below Floor
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 block">
                  Entry probation or uncertified trainee. Requires upward equity review.
                </span>
              </div>

              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
                <span className="font-bold text-xs text-blue-800 dark:text-blue-300 block">
                  80% - 95%: Developing
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 block">
                  Normal entry proficiency. Acquiring project site competence.
                </span>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <span className="font-bold text-xs text-emerald-800 dark:text-emerald-300 block">
                  96% - 105%: Midpoint Parity
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 block">
                  100% Market Benchmark. Fully qualified, experienced operative.
                </span>
              </div>

              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800">
                <span className="font-bold text-xs text-purple-800 dark:text-purple-300 block">
                  106% - 120%: Senior / Merit
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 block">
                  Outstanding performance, master skill specialization, high retention priority.
                </span>
              </div>

              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                <span className="font-bold text-xs text-rose-800 dark:text-rose-300 block">
                  &gt; 120%: Above Ceiling
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 block">
                  Exceeds grade maximum. Frozen until promotion to next grade band.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Statutory Framework Desk */}
      {activeTab === "statutory" && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Ethiopian Statutory Labor Law &amp; Employment Standards (HR-OM-017)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Statutory compliance framework governing construction contracts, POEPA pensions, MoREV tax schedules, and employee rights under Proclamations No. 1156/2019, No. 979/2016, and No. 1268/2022.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Card 1: POEPA Pension */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span className="font-bold text-xs text-blue-700 dark:text-blue-300">
                  1. Statutory POEPA Pension Fund
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Mandated under <strong>Private Organizations Employees Pension Proclamation No. 1268/2022</strong>. 7% employee salary withholding plus 11% employer contribution = <strong>18% Total Remittance</strong> deposited into the POEPA account within 30 days of pay period closure.
              </p>
            </div>

            {/* Card 2: Transport Allowance */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-amber-600" />
                <span className="font-bold text-xs text-amber-700 dark:text-amber-300">
                  2. MoREV Transport Allowance Exemption
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Under Ministry of Revenues Directive, transport allowances up to <strong>2,200 ETB/month</strong> are completely exempt from Employment Income Tax. Any allowance amount in excess of 2,200 ETB is consolidated into gross taxable earnings under Schedule &lsquo;A&rsquo;.
              </p>
            </div>

            {/* Card 3: Annual Leave Formula */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span className="font-bold text-xs text-emerald-700 dark:text-emerald-300">
                  3. Statutory Annual Leave Formula (Art. 77)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Labour Proclamation No. 1156/2019 guarantees <strong>16 working days</strong> for the first full year of continuous service, plus <strong>1 additional working day for every two full years of additional tenure</strong>. Cannot be waived in exchange for cash during active employment.
              </p>
            </div>

            {/* Card 4: Probation Period */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span className="font-bold text-xs text-indigo-700 dark:text-indigo-300">
                  4. Probation Period (Art. 11)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                The probationary period cannot exceed <strong>60 consecutive working days</strong>. The employment agreement must explicitly specify the probationary status; upon completion of 60 days without written notice, the employment automatically converts to permanent status.
              </p>
            </div>

            {/* Card 5: Severance Pay */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-rose-600" />
                <span className="font-bold text-xs text-rose-700 dark:text-rose-300">
                  5. Severance Pay &amp; Terminal Benefits (Art. 39-40)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                In lawful redundancy or contract expiration, severance equals <strong>30 times the average daily wage</strong> for the first year of service, plus <strong>1/3 of the 30-day wage for each subsequent year</strong>, capped at 12 months&apos; salary under Article 40.
              </p>
            </div>

            {/* Card 6: Overtime Rates */}
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-teal-600" />
                <span className="font-bold text-xs text-teal-700 dark:text-teal-300">
                  6. Statutory Overtime Rates (Art. 68)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Standard workweek is 48 hours. Overtime multipliers: <strong>1.5&times;</strong> for daytime (6:00 AM - 10:00 PM), <strong>1.75&times;</strong> for night hours (10:00 PM - 6:00 AM), <strong>2.0&times;</strong> for weekly rest days, and <strong>2.5&times;</strong> on national public holidays.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 9-Step Scale Modal */}
      {selectedGradeForSteps && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                  {selectedGradeForSteps.gradeCode}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                  {selectedGradeForSteps.gradeName}
                </h3>
                <p className="text-xs text-slate-500">
                  9-Step Scale Incremental Progression (የ9 እርከኖች የደመወዝ ዝርዝር)
                </p>
              </div>
              <button
                onClick={() => setSelectedGradeForSteps(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              <div className="grid grid-cols-3 gap-2 p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-[10px] font-bold uppercase text-slate-500">
                <span>Step Scale</span>
                <span className="text-right">Basic Salary</span>
                <span className="text-right">Compa-Ratio</span>
              </div>
              {computeSteps(
                Number(selectedGradeForSteps.minimumSalary),
                Number(selectedGradeForSteps.maximumSalary)
              ).map((stepItem, idx) => {
                const mid = Number(selectedGradeForSteps.midpointSalary);
                const ratio = mid > 0 ? Math.round((stepItem.salary / mid) * 100) : 100;
                const isMid = idx === 4;

                return (
                  <div
                    key={stepItem.step}
                    className={`grid grid-cols-3 gap-2 p-2.5 rounded-lg text-xs items-center transition-colors ${
                      isMid
                        ? "bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800"
                        : "bg-slate-50 dark:bg-slate-800/40"
                    }`}
                  >
                    <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <span className="font-mono">{stepItem.step}</span>
                      {isMid && (
                        <span className="text-[9px] font-bold text-emerald-600 bg-emerald-100 dark:bg-emerald-950 px-1.5 py-0.2 rounded">
                          Mid
                        </span>
                      )}
                    </span>
                    <span className="font-mono font-bold text-right text-slate-900 dark:text-white">
                      {stepItem.salary.toLocaleString()} ETB
                    </span>
                    <span
                      className={`font-mono text-right font-bold text-[11px] ${
                        ratio < 90
                          ? "text-blue-600"
                          : ratio <= 110
                          ? "text-emerald-600"
                          : "text-purple-600"
                      }`}
                    >
                      {ratio}%
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs space-y-1 text-slate-600 dark:text-slate-400 border border-slate-100 dark:border-slate-800">
              <div className="flex justify-between">
                <span>Transport Allowance:</span>
                <strong className="text-slate-900 dark:text-white font-mono">
                  {Number(selectedGradeForSteps.transportAllowance || 0).toLocaleString()} ETB
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Housing Allowance:</span>
                <strong className="text-slate-900 dark:text-white font-mono">
                  {Number(selectedGradeForSteps.housingAllowance || 0).toLocaleString()} ETB
                </strong>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedGradeForSteps(null)}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showUnitModal && (
        <NewOrgUnitModal
          parentUnits={units.map((u) => ({ id: u.id, name: u.name, code: u.code }))}
          onClose={() => setShowUnitModal(false)}
        />
      )}

      {showGradeModal && (
        <NewSalaryGradeModal onClose={() => setShowGradeModal(false)} />
      )}
    </div>
  );
}
