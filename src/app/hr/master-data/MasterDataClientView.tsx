"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  Briefcase,
  Scale,
  MapPin,
  Users,
  FileText,
  AlertTriangle,
  Wrench,
  Search,
  Download,
  CheckCircle2,
  ArrowLeft,
  Filter,
  ShieldCheck,
  ChevronRight,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  AddDepartmentModal,
  EditDepartmentModal,
  ViewDepartmentModal,
  AddDivisionModal,
  EditDivisionModal,
  ViewDivisionModal,
  AddPositionModal,
  EditPositionModal,
  ViewPositionModal,
  AddGradeModal,
  EditGradeModal,
  ViewGradeModal,
  AddLocationModal,
  EditLocationModal,
  ViewLocationModal,
  AddGroupModal,
  EditGroupModal,
  ViewGroupModal,
  AddDocTypeModal,
  EditDocTypeModal,
  ViewDocTypeModal,
  AddDisciplinaryModal,
  EditDisciplinaryModal,
  ViewDisciplinaryModal,
  AddSkillModal,
  EditSkillModal,
  ViewSkillModal,
  DeleteMasterItemButton,
} from "./MasterDataModals";

export interface SerializedDepartment {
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

export interface SerializedDivision {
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

export interface SerializedPosition {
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

export interface SerializedGrade {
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

export interface SerializedLocation {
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

export interface SerializedGroup {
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

export interface SerializedDocType {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  category: string;
  isMandatory: boolean;
  hasExpiry: boolean;
  isActive: boolean;
}

export interface SerializedDisciplinary {
  id: string;
  code: string;
  name: string;
  nameAmharic: string | null;
  severity: string;
  labourLawArticle: string | null;
  description: string | null;
  isActive: boolean;
}

export interface SerializedSkill {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string | null;
  isActive: boolean;
}

interface MasterDataClientViewProps {
  departments: SerializedDepartment[];
  divisions?: SerializedDivision[];
  positions: SerializedPosition[];
  grades: SerializedGrade[];
  locations: SerializedLocation[];
  groups: SerializedGroup[];
  docTypes: SerializedDocType[];
  disciplinary: SerializedDisciplinary[];
  skills: SerializedSkill[];
}

export function MasterDataClientView({
  departments,
  divisions = [],
  positions,
  grades,
  locations,
  groups,
  docTypes,
  disciplinary,
  skills,
}: MasterDataClientViewProps) {
  const [activeTab, setActiveTab] = useState<
    "departments" | "divisions" | "positions" | "grades" | "locations" | "groups" | "docTypes" | "disciplinary" | "skills"
  >("departments");

  const [searchQuery, setSearchQuery] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("ALL");

  // Tab counts
  const tabCounts = {
    departments: departments.length,
    divisions: divisions.length,
    positions: positions.length,
    grades: grades.length,
    locations: locations.length,
    groups: groups.length,
    docTypes: docTypes.length,
    disciplinary: disciplinary.length,
    skills: skills.length,
  };

  // Filtered Divisions
  const filteredDivisions = useMemo(() => {
    return divisions.filter((div) => {
      const matchSearch =
        div.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        div.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (div.nameAmharic && div.nameAmharic.includes(searchQuery)) ||
        (div.departmentCode && div.departmentCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (div.note && div.note.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchSearch;
    });
  }, [divisions, searchQuery]);

  // Filtered Departments
  const filteredDepartments = useMemo(() => {
    return departments.filter((d) => {
      const matchSearch =
        d.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.nameAmharic && d.nameAmharic.includes(searchQuery)) ||
        (d.headOfDepartment && d.headOfDepartment.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchDivision = divisionFilter === "ALL" || d.division === divisionFilter;
      return matchSearch && matchDivision;
    });
  }, [departments, searchQuery, divisionFilter]);

  // Filtered Positions
  const filteredPositions = useMemo(() => {
    return positions.filter((p) => {
      const matchSearch =
        p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.titleAmharic && p.titleAmharic.includes(searchQuery)) ||
        (p.departmentName && p.departmentName.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchSearch;
    });
  }, [positions, searchQuery]);

  // Filtered Grades
  const filteredGrades = useMemo(() => {
    return grades.filter(
      (g) =>
        g.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [grades, searchQuery]);

  // Filtered Locations
  const filteredLocations = useMemo(() => {
    return locations.filter(
      (l) =>
        l.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (l.region && l.region.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [locations, searchQuery]);

  // Divisions filter list
  const divisionFilterOptions = useMemo(() => {
    const set = new Set<string>();
    departments.forEach((d) => {
      if (d.division) set.add(d.division);
    });
    divisions.forEach((div) => {
      if (div.name) set.add(div.name);
    });
    return Array.from(set);
  }, [departments, divisions]);

  // Export active tab to CSV
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let filename = `AGA_MASTER_${activeTab.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.csv`;

    if (activeTab === "departments") {
      headers = ["Code", "Department Name", "Amharic Name", "Division", "Head of Dept", "Cost Center"];
      rows = filteredDepartments.map((d) => [
        d.code,
        `"${d.name}"`,
        `"${d.nameAmharic || ""}"`,
        `"${d.division || ""}"`,
        `"${d.headOfDepartment || ""}"`,
        d.costCenterCode || "",
      ]);
    } else if (activeTab === "divisions") {
      headers = ["Code", "Division Name", "Name Amharic", "Department Code", "Note", "Status"];
      rows = filteredDivisions.map((div) => [
        div.code,
        `"${div.name}"`,
        `"${div.nameAmharic || ""}"`,
        div.departmentCode || "",
        `"${div.note || ""}"`,
        div.isActive ? "Active" : "Inactive",
      ]);
    } else if (activeTab === "positions") {
      headers = ["Code", "Job Title", "Title Amharic", "Department", "Grade", "Min Basic (ETB)", "Max Basic (ETB)"];
      rows = filteredPositions.map((p) => [
        p.code,
        `"${p.title}"`,
        `"${p.titleAmharic || ""}"`,
        `"${p.departmentName || ""}"`,
        p.gradeLevel || "",
        p.minSalary || "",
        p.maxSalary || "",
      ]);
    } else if (activeTab === "grades") {
      headers = ["Code", "Grade Title", "Min Basic", "Mid Basic", "Max Basic", "Transport Allowance", "Respo Allowance"];
      rows = filteredGrades.map((g) => [
        g.code,
        `"${g.name}"`,
        g.minBasicSalary,
        g.midBasicSalary,
        g.maxBasicSalary,
        g.transportAllowance,
        g.responsibilityAllowance,
      ]);
    } else if (activeTab === "locations") {
      headers = ["Code", "Location Name", "Region", "Type", "Site Allowance %", "Address"];
      rows = filteredLocations.map((l) => [
        l.code,
        `"${l.name}"`,
        l.region || "",
        l.locationType,
        l.siteAllowancePercent,
        `"${l.address || ""}"`,
      ]);
    }

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Link
              href="/hr"
              className="text-xs font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to HR Overview
            </Link>
            <span className="text-gray-300 dark:text-gray-700">•</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
              Axapta Master Data Hub
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-blue-600" />
            HR Cards & Master Data Center (የሰው ኃይል ማስተር ዳታ ካርዶች)
          </h1>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Foundational organizational taxonomy: Departments, Job Roles, Pay Scales, Project Sites, Employee Groups & Document Types.
          </p>
        </div>

        {/* Global Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab === "departments" && <AddDepartmentModal />}
          {activeTab === "divisions" && (
            <AddDivisionModal
              departments={departments.map((d) => ({ code: d.code, name: d.name }))}
            />
          )}
          {activeTab === "positions" && (
            <AddPositionModal
              departments={departments.map((d) => ({ id: d.id, name: `${d.code} - ${d.name}` }))}
            />
          )}
          {activeTab === "grades" && <AddGradeModal />}
          {activeTab === "locations" && <AddLocationModal />}
          {activeTab === "groups" && <AddGroupModal />}
          {activeTab === "docTypes" && <AddDocTypeModal />}
          {activeTab === "disciplinary" && <AddDisciplinaryModal />}
          {activeTab === "skills" && <AddSkillModal />}

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 font-semibold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Departments */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
              Active Departments
            </span>
            <Building2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            {departments.length} Units
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Across {divisions.length} Corporate Divisions
          </div>
        </div>

        {/* KPI 2: Job Positions */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600">
              Standardized Job Roles
            </span>
            <Briefcase className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            {positions.length} Titles
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Technical, Field & Administrative Profiles
          </div>
        </div>

        {/* KPI 3: Salary Grades */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              Pay Scales & Bands
            </span>
            <Scale className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            {grades.length} Grades
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Grade I (Helper) to Grade XII (Executive)
          </div>
        </div>

        {/* KPI 4: Work Locations */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
              Deployment Locations
            </span>
            <MapPin className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            {locations.length} Sites
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Head Office, Kaliti Depot & Project Sites
          </div>
        </div>
      </div>

      {/* Tabs Navigation Strip (Modeled directly after legacy Axapta "HR Cards" menu) */}
      <div className="border-b border-gray-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: "departments", label: "Departments (መምሪያዎች)", icon: Building2, count: tabCounts.departments },
          { id: "divisions", label: "Divisions (ክፍሎች)", icon: Layers, count: tabCounts.divisions },
          { id: "positions", label: "Job Positions (የሥራ መደቦች)", icon: Briefcase, count: tabCounts.positions },
          { id: "grades", label: "Pay Grades (ደረጃዎች)", icon: Scale, count: tabCounts.grades },
          { id: "locations", label: "Work Locations (ሳይቶች)", icon: MapPin, count: tabCounts.locations },
          { id: "groups", label: "Employee Groups (ምድቦች)", icon: Users, count: tabCounts.groups },
          { id: "docTypes", label: "Document Types (ሰነዶች)", icon: FileText, count: tabCounts.docTypes },
          { id: "disciplinary", label: "Disciplinary Types (ዲሲፕሊን)", icon: AlertTriangle, count: tabCounts.disciplinary },
          { id: "skills", label: "Skills & Certifications (ሙያዎች)", icon: Wrench, count: tabCounts.skills },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setSearchQuery("");
              }}
              className={`px-3 py-2 text-xs font-bold whitespace-nowrap transition-all rounded-xl border flex items-center gap-1.5 cursor-pointer ${
                isActive
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                  : "bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  isActive ? "bg-white/20 text-white" : "bg-gray-100 dark:bg-slate-800 text-gray-500"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Real-time Search and Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder={`Search ${activeTab} by code, title, name in English or Amharic...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        {activeTab === "departments" && (
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Divisions</option>
              {divisionFilterOptions.map((divName) => (
                <option key={divName} value={divName}>
                  {divName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ========================================== */}
      {/* TAB 1: DEPARTMENTS REGISTER                */}
      {/* ========================================== */}
      {activeTab === "departments" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Department Name (English & Amharic)</th>
                  <th className="py-3 px-4">Corporate Division</th>
                  <th className="py-3 px-4">Head of Department</th>
                  <th className="py-3 px-4 text-center">Cost Center</th>
                  <th className="py-3 px-4 text-center">Positions</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredDepartments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-400">
                      No departments match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredDepartments.map((dept) => (
                    <tr key={dept.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-bold text-blue-600">
                        {dept.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">
                          {dept.name}
                        </div>
                        {dept.nameAmharic && (
                          <div className="text-[11px] text-gray-500 font-serif">
                            {dept.nameAmharic}
                          </div>
                        )}
                        {dept.description && (
                          <div className="text-[10px] text-gray-400 mt-0.5 line-clamp-1">
                            {dept.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                        <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 text-[10px] font-semibold">
                          {dept.division || "General"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-800 dark:text-gray-200 font-medium">
                        {dept.headOfDepartment || "—"}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-gray-500">
                        {dept.costCenterCode || "—"}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-blue-600">
                        {dept.positionCount || 0}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          ACTIVE
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <ViewDepartmentModal department={dept} />
                          <EditDepartmentModal department={dept} />
                          <DeleteMasterItemButton
                            id={dept.id}
                            type="department"
                            itemName={dept.name}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 1B: DIVISIONS REGISTER                 */}
      {/* ========================================== */}
      {activeTab === "divisions" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Division Name (English & Amharic)</th>
                  <th className="py-3 px-4">Parent Department</th>
                  <th className="py-3 px-4">Operational Note / Scope</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredDivisions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      No divisions match your search criteria.
                    </td>
                  </tr>
                ) : (
                  filteredDivisions.map((div) => (
                    <tr key={div.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-bold text-blue-600">
                        {div.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">
                          {div.name}
                        </div>
                        {div.nameAmharic && (
                          <div className="text-[11px] text-gray-500 font-serif">
                            {div.nameAmharic}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold text-[10px] border border-blue-200 dark:border-blue-900">
                          {div.departmentCode || "General"}
                        </span>
                        {div.departmentName && (
                          <span className="ml-1.5 text-gray-600 dark:text-gray-400 text-[11px]">
                            {div.departmentName}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300 max-w-xs truncate">
                        {div.note || "—"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${div.isActive ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800" : "bg-gray-100 dark:bg-slate-800 text-gray-500 border-gray-200 dark:border-slate-700"}`}>
                          {div.isActive ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <ViewDivisionModal division={div} />
                          <EditDivisionModal
                            division={div}
                            departments={departments.map((d) => ({ code: d.code, name: d.name }))}
                          />
                          <DeleteMasterItemButton
                            id={div.id}
                            type="division"
                            itemName={div.name}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 2: JOB POSITIONS / ROLES               */}
      {/* ========================================== */}
      {activeTab === "positions" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Job Title (English & Amharic)</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-center">Grade</th>
                  <th className="py-3 px-4 text-right">Salary Band (ETB)</th>
                  <th className="py-3 px-4">Required Qualification</th>
                  <th className="py-3 px-4 text-center">Type</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredPositions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-400">
                      No positions match your search query.
                    </td>
                  </tr>
                ) : (
                  filteredPositions.map((pos) => (
                    <tr key={pos.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-bold text-purple-600">
                        {pos.code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">
                          {pos.title}
                        </div>
                        {pos.titleAmharic && (
                          <div className="text-[11px] text-gray-500 font-serif">
                            {pos.titleAmharic}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-700 dark:text-gray-300 font-medium">
                        {pos.departmentName || "—"}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-gray-600 dark:text-gray-300">
                        {pos.gradeLevel || "—"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                        {pos.minSalary ? `${pos.minSalary.toLocaleString()} - ${pos.maxSalary?.toLocaleString()}` : "Market"}
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400 text-[11px]">
                        <div>{pos.educationRequirement || "Standard Degree/TVET"}</div>
                        {pos.experienceYears && (
                          <div className="text-[10px] text-gray-400">Min {pos.experienceYears} Years Exp.</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          {pos.jobType}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <ViewPositionModal position={pos} />
                          <EditPositionModal
                            position={pos}
                            departments={departments.map((d) => ({ id: d.id, name: `${d.code} - ${d.name}` }))}
                          />
                          <DeleteMasterItemButton
                            id={pos.id}
                            type="position"
                            itemName={pos.title}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 3: SALARY GRADES & SCALES              */}
      {/* ========================================== */}
      {activeTab === "grades" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Grade Code</th>
                  <th className="py-3 px-4">Grade Classification</th>
                  <th className="py-3 px-4 text-right">Min Basic (ETB)</th>
                  <th className="py-3 px-4 text-right">Mid Basic (ETB)</th>
                  <th className="py-3 px-4 text-right">Max Basic (ETB)</th>
                  <th className="py-3 px-4 text-right">Transport (Exempt)</th>
                  <th className="py-3 px-4 text-right">Respo. Allowance</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredGrades.map((grd) => (
                  <tr key={grd.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-600">
                      {grd.code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 dark:text-white">
                        {grd.name}
                      </div>
                      {grd.description && (
                        <div className="text-[10px] text-gray-400 mt-0.5 line-clamp-1">
                          {grd.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold">
                      {grd.minBasicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-blue-600">
                      {grd.midBasicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                      {grd.maxBasicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-gray-600 dark:text-gray-300">
                      {grd.transportAllowance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-purple-600 font-bold">
                      {grd.responsibilityAllowance > 0
                        ? grd.responsibilityAllowance.toLocaleString(undefined, { minimumFractionDigits: 2 })
                        : "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <ViewGradeModal grade={grd} />
                        <EditGradeModal grade={grd} />
                        <DeleteMasterItemButton
                          id={grd.id}
                          type="grade"
                          itemName={grd.name}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 4: WORK LOCATIONS & SITES              */}
      {/* ========================================== */}
      {activeTab === "locations" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Location Code</th>
                  <th className="py-3 px-4">Site Name (English & Amharic)</th>
                  <th className="py-3 px-4">Region / Zone</th>
                  <th className="py-3 px-4 text-center">Facility Type</th>
                  <th className="py-3 px-4 text-center">Hardship Allowance</th>
                  <th className="py-3 px-4">Physical Address</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredLocations.map((loc) => (
                  <tr key={loc.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold text-amber-600">
                      {loc.code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 dark:text-white">
                        {loc.name}
                      </div>
                      {loc.nameAmharic && (
                        <div className="text-[11px] text-gray-500 font-serif">
                          {loc.nameAmharic}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-gray-700 dark:text-gray-300 font-medium">
                      {loc.region || "—"}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        {loc.locationType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-blue-600">
                      {loc.siteAllowancePercent > 0 ? `+${loc.siteAllowancePercent}%` : "0% (Base)"}
                    </td>
                    <td className="py-3 px-4 text-gray-500 text-[11px] max-w-xs truncate">
                      {loc.address || "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <ViewLocationModal location={loc} />
                        <EditLocationModal location={loc} />
                        <DeleteMasterItemButton
                          id={loc.id}
                          type="location"
                          itemName={loc.name}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 5: EMPLOYEE GROUPS & CLASSES           */}
      {/* ========================================== */}
      {activeTab === "groups" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Group Code</th>
                  <th className="py-3 px-4">Category Name</th>
                  <th className="py-3 px-4 text-center">POEPA Pension (7%+11%)</th>
                  <th className="py-3 px-4 text-center">Overtime Allowed</th>
                  <th className="py-3 px-4 text-center">Annual Leave Accrual</th>
                  <th className="py-3 px-4 text-center">Notice Period</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {groups.map((grp) => (
                  <tr key={grp.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">
                      {grp.code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 dark:text-white">
                        {grp.name}
                      </div>
                      {grp.nameAmharic && (
                        <div className="text-[11px] text-gray-500 font-serif">
                          {grp.nameAmharic}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {grp.pensionApplicable ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Mandatory
                        </span>
                      ) : (
                        <span className="text-gray-400">Exempt</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {grp.overtimeApplicable ? (
                        <span className="text-blue-600 font-bold">Yes (1.25x - 2.5x)</span>
                      ) : (
                        <span className="text-gray-400">No</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {grp.leaveAccrualApplicable ? (
                        <span className="text-emerald-600 font-bold">16+ Days</span>
                      ) : (
                        <span className="text-gray-400">N/A</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center font-mono">
                      {grp.noticePeriodDays} Days
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <ViewGroupModal group={grp} />
                        <EditGroupModal group={grp} />
                        <DeleteMasterItemButton
                          id={grp.id}
                          type="group"
                          itemName={grp.name}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 6: EMPLOYEE DOCUMENT TYPES             */}
      {/* ========================================== */}
      {activeTab === "docTypes" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Doc Code</th>
                  <th className="py-3 px-4">Document Title (English & Amharic)</th>
                  <th className="py-3 px-4 text-center">Classification</th>
                  <th className="py-3 px-4 text-center">Mandatory for Onboarding</th>
                  <th className="py-3 px-4 text-center">Expiry Tracking</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {docTypes.map((dt) => (
                  <tr key={dt.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-600">
                      {dt.code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 dark:text-white">
                        {dt.name}
                      </div>
                      {dt.nameAmharic && (
                        <div className="text-[11px] text-gray-500 font-serif">
                          {dt.nameAmharic}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                        {dt.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {dt.isMandatory ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                          REQUIRED
                        </span>
                      ) : (
                        <span className="text-gray-400">Optional</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {dt.hasExpiry ? (
                        <span className="text-amber-600 font-bold">Yes (Renewal Alerts)</span>
                      ) : (
                        <span className="text-gray-400">Permanent</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <ViewDocTypeModal docType={dt} />
                        <EditDocTypeModal docType={dt} />
                        <DeleteMasterItemButton
                          id={dt.id}
                          type="docType"
                          itemName={dt.name}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 7: DISCIPLINARY ACTION TYPES           */}
      {/* ========================================== */}
      {activeTab === "disciplinary" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Action Code</th>
                  <th className="py-3 px-4">Sanction Level & Title</th>
                  <th className="py-3 px-4 text-center">Severity</th>
                  <th className="py-3 px-4">Statutory Labour Law Reference</th>
                  <th className="py-3 px-4">Procedural Description</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {disciplinary.map((disc) => (
                  <tr key={disc.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold text-rose-600">
                      {disc.code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 dark:text-white">
                        {disc.name}
                      </div>
                      {disc.nameAmharic && (
                        <div className="text-[11px] text-gray-500 font-serif">
                          {disc.nameAmharic}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          disc.severity === "CRITICAL"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            : disc.severity === "HIGH"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        }`}
                      >
                        {disc.severity}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-700 dark:text-gray-300 text-[11px]">
                      {disc.labourLawArticle || "Internal Company Policy"}
                    </td>
                    <td className="py-3 px-4 text-gray-500 text-[11px] max-w-sm truncate">
                      {disc.description || "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <ViewDisciplinaryModal disciplinary={disc} />
                        <EditDisciplinaryModal disciplinary={disc} />
                        <DeleteMasterItemButton
                          id={disc.id}
                          type="disciplinary"
                          itemName={disc.name}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 8: SKILLS & CERTIFICATIONS             */}
      {/* ========================================== */}
      {activeTab === "skills" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Skill Code</th>
                  <th className="py-3 px-4">Skill & Competency Title</th>
                  <th className="py-3 px-4 text-center">Category</th>
                  <th className="py-3 px-4">Technical Description</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {skills.map((skl) => (
                  <tr key={skl.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold text-teal-600">
                      {skl.code}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">
                      {skl.name}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                        {skl.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400 text-[11px]">
                      {skl.description || "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <ViewSkillModal skill={skl} />
                        <EditSkillModal skill={skl} />
                        <DeleteMasterItemButton
                          id={skl.id}
                          type="skill"
                          itemName={skl.name}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
