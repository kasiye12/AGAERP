"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { SearchableSelect } from "@/components/common/SearchableSelect";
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
  X,
  Copy,
  Check,
  Network,
  GitFork,
  Coins,
  Shield,
  BookOpen,
  UserCheck,
  Clock,
  Plus,
  SlidersHorizontal,
  Info,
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
  // Top-level View Mode Switcher
  const [viewMode, setViewMode] = useState<"registers" | "hierarchy" | "compensation" | "statutory">("registers");

  // Registers Tab State
  const [activeTab, setActiveTab] = useState<
    "departments" | "divisions" | "positions" | "grades" | "locations" | "groups" | "docTypes" | "disciplinary" | "skills"
  >("departments");

  // Filters & Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Hierarchy Explorer State
  const [selectedDeptId, setSelectedDeptId] = useState<string>(departments[0]?.id || "");
  const [hierarchySearch, setHierarchySearch] = useState("");

  // Compensation Matrix State
  const [gradeTierFilter, setGradeTierFilter] = useState<"ALL" | "EXEC" | "TECH" | "OPER">("ALL");

  // Copy to clipboard helper with toast-like visual state
  const handleCopyCode = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 1500);
    }
  };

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
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && div.isActive) ||
        (statusFilter === "INACTIVE" && !div.isActive);
      return matchSearch && matchStatus;
    });
  }, [divisions, searchQuery, statusFilter]);

  // Filtered Departments
  const filteredDepartments = useMemo(() => {
    return departments.filter((d) => {
      const matchSearch =
        d.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.nameAmharic && d.nameAmharic.includes(searchQuery)) ||
        (d.headOfDepartment && d.headOfDepartment.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (d.costCenterCode && d.costCenterCode.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchDivision = divisionFilter === "ALL" || d.division === divisionFilter;
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && d.isActive) ||
        (statusFilter === "INACTIVE" && !d.isActive);
      return matchSearch && matchDivision && matchStatus;
    });
  }, [departments, searchQuery, divisionFilter, statusFilter]);

  // Filtered Positions
  const filteredPositions = useMemo(() => {
    return positions.filter((p) => {
      const matchSearch =
        p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.titleAmharic && p.titleAmharic.includes(searchQuery)) ||
        (p.departmentName && p.departmentName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.gradeLevel && p.gradeLevel.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && p.isActive) ||
        (statusFilter === "INACTIVE" && !p.isActive);
      return matchSearch && matchStatus;
    });
  }, [positions, searchQuery, statusFilter]);

  // Filtered Grades
  const filteredGrades = useMemo(() => {
    return grades.filter((g) => {
      const matchSearch =
        g.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchTier =
        gradeTierFilter === "ALL" ||
        (gradeTierFilter === "EXEC" && (g.code.includes("IX") || g.code.includes("X") || g.code.includes("XI") || g.code.includes("XII"))) ||
        (gradeTierFilter === "TECH" && (g.code.includes("V") || g.code.includes("VI") || g.code.includes("VII") || g.code.includes("VIII"))) ||
        (gradeTierFilter === "OPER" && (g.code.includes("I") || g.code.includes("II") || g.code.includes("III") || g.code.includes("IV")));
      return matchSearch && matchTier;
    });
  }, [grades, searchQuery, gradeTierFilter]);

  // Filtered Locations
  const filteredLocations = useMemo(() => {
    return locations.filter((l) => {
      const matchSearch =
        l.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (l.nameAmharic && l.nameAmharic.includes(searchQuery)) ||
        (l.region && l.region.toLowerCase().includes(searchQuery.toLowerCase())) ||
        l.locationType.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [locations, searchQuery]);

  // Filtered Groups
  const filteredGroups = useMemo(() => {
    return groups.filter((grp) => {
      const matchSearch =
        grp.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        grp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (grp.nameAmharic && grp.nameAmharic.includes(searchQuery));
      return matchSearch;
    });
  }, [groups, searchQuery]);

  // Filtered DocTypes
  const filteredDocTypes = useMemo(() => {
    return docTypes.filter((dt) => {
      const matchSearch =
        dt.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        dt.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (dt.nameAmharic && dt.nameAmharic.includes(searchQuery)) ||
        dt.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [docTypes, searchQuery]);

  // Filtered Disciplinary
  const filteredDisciplinary = useMemo(() => {
    return disciplinary.filter((disc) => {
      const matchSearch =
        disc.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        disc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (disc.nameAmharic && disc.nameAmharic.includes(searchQuery)) ||
        (disc.labourLawArticle && disc.labourLawArticle.toLowerCase().includes(searchQuery.toLowerCase())) ||
        disc.severity.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [disciplinary, searchQuery]);

  // Filtered Skills
  const filteredSkills = useMemo(() => {
    return skills.filter((skl) => {
      const matchSearch =
        skl.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        skl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        skl.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (skl.description && skl.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchSearch;
    });
  }, [skills, searchQuery]);

  // Divisions filter list for Departments tab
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

  // Currently selected department for Hierarchy Explorer
  const selectedDepartment = useMemo(() => {
    return departments.find((d) => d.id === selectedDeptId) || departments[0] || null;
  }, [departments, selectedDeptId]);

  // Child divisions of selected department
  const selectedDeptDivisions = useMemo(() => {
    if (!selectedDepartment) return [];
    return divisions.filter((div) => {
      const matchCode = div.departmentCode && div.departmentCode.toLowerCase() === selectedDepartment.code.toLowerCase();
      const matchId = div.departmentId && div.departmentId === selectedDepartment.id;
      const matchName = div.departmentName && div.departmentName.toLowerCase().includes(selectedDepartment.code.toLowerCase());
      return matchCode || matchId || matchName;
    });
  }, [divisions, selectedDepartment]);

  // Child positions of selected department
  const selectedDeptPositions = useMemo(() => {
    if (!selectedDepartment) return [];
    return positions.filter((pos) => {
      const matchId = pos.departmentId && pos.departmentId === selectedDepartment.id;
      const matchName = pos.departmentName && (
        pos.departmentName.toLowerCase().includes(selectedDepartment.name.toLowerCase()) ||
        pos.departmentName.toLowerCase().includes(selectedDepartment.code.toLowerCase())
      );
      return matchId || matchName;
    });
  }, [positions, selectedDepartment]);

  // Filtered departments for Hierarchy Left Panel
  const hierarchyFilteredDepts = useMemo(() => {
    return departments.filter((d) => {
      return (
        d.code.toLowerCase().includes(hierarchySearch.toLowerCase()) ||
        d.name.toLowerCase().includes(hierarchySearch.toLowerCase()) ||
        (d.nameAmharic && d.nameAmharic.includes(hierarchySearch))
      );
    });
  }, [departments, hierarchySearch]);

  // Universal CSV Exporter supporting all 9 Master Collections
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let filename = `AGA_MASTER_${activeTab.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.csv`;

    if (activeTab === "departments") {
      headers = ["Code", "Department Name", "Amharic Name", "Division", "Head of Dept", "Cost Center", "Positions Count", "Status"];
      rows = filteredDepartments.map((d) => [
        d.code,
        `"${d.name}"`,
        `"${d.nameAmharic || ""}"`,
        `"${d.division || ""}"`,
        `"${d.headOfDepartment || ""}"`,
        d.costCenterCode || "",
        d.positionCount || 0,
        d.isActive ? "Active" : "Inactive",
      ]);
    } else if (activeTab === "divisions") {
      headers = ["Code", "Division Name", "Name Amharic", "Parent Dept Code", "Operational Note", "Status"];
      rows = filteredDivisions.map((div) => [
        div.code,
        `"${div.name}"`,
        `"${div.nameAmharic || ""}"`,
        div.departmentCode || "",
        `"${div.note || ""}"`,
        div.isActive ? "Active" : "Inactive",
      ]);
    } else if (activeTab === "positions") {
      headers = ["Code", "Job Title", "Title Amharic", "Department", "Grade", "Min Basic (ETB)", "Max Basic (ETB)", "Job Type", "Status"];
      rows = filteredPositions.map((p) => [
        p.code,
        `"${p.title}"`,
        `"${p.titleAmharic || ""}"`,
        `"${p.departmentName || ""}"`,
        p.gradeLevel || "",
        p.minSalary || "",
        p.maxSalary || "",
        p.jobType,
        p.isActive ? "Active" : "Inactive",
      ]);
    } else if (activeTab === "grades") {
      headers = ["Code", "Grade Title", "Min Basic (ETB)", "Mid Basic (ETB)", "Max Basic (ETB)", "Transport Allowance (ETB)", "Responsibility Allowance (ETB)", "Status"];
      rows = filteredGrades.map((g) => [
        g.code,
        `"${g.name}"`,
        g.minBasicSalary,
        g.midBasicSalary,
        g.maxBasicSalary,
        g.transportAllowance,
        g.responsibilityAllowance,
        g.isActive ? "Active" : "Inactive",
      ]);
    } else if (activeTab === "locations") {
      headers = ["Code", "Location Name", "Amharic Name", "Region", "Facility Type", "Site Allowance %", "Physical Address", "Status"];
      rows = filteredLocations.map((l) => [
        l.code,
        `"${l.name}"`,
        `"${l.nameAmharic || ""}"`,
        l.region || "",
        l.locationType,
        l.siteAllowancePercent,
        `"${l.address || ""}"`,
        l.isActive ? "Active" : "Inactive",
      ]);
    } else if (activeTab === "groups") {
      headers = ["Code", "Group Name", "Amharic Name", "POEPA Pension", "Overtime Allowed", "Annual Leave Accrual", "Notice Period (Days)", "Status"];
      rows = filteredGroups.map((grp) => [
        grp.code,
        `"${grp.name}"`,
        `"${grp.nameAmharic || ""}"`,
        grp.pensionApplicable ? "Yes" : "No",
        grp.overtimeApplicable ? "Yes" : "No",
        grp.leaveAccrualApplicable ? "Yes" : "No",
        grp.noticePeriodDays,
        grp.isActive ? "Active" : "Inactive",
      ]);
    } else if (activeTab === "docTypes") {
      headers = ["Code", "Document Title", "Amharic Name", "Category", "Mandatory", "Expiry Tracking", "Status"];
      rows = filteredDocTypes.map((dt) => [
        dt.code,
        `"${dt.name}"`,
        `"${dt.nameAmharic || ""}"`,
        dt.category,
        dt.isMandatory ? "Mandatory" : "Optional",
        dt.hasExpiry ? "Yes" : "No",
        dt.isActive ? "Active" : "Inactive",
      ]);
    } else if (activeTab === "disciplinary") {
      headers = ["Code", "Sanction Name", "Amharic Name", "Severity", "Labour Law Article", "Description", "Status"];
      rows = filteredDisciplinary.map((disc) => [
        disc.code,
        `"${disc.name}"`,
        `"${disc.nameAmharic || ""}"`,
        disc.severity,
        `"${disc.labourLawArticle || ""}"`,
        `"${disc.description || ""}"`,
        disc.isActive ? "Active" : "Inactive",
      ]);
    } else if (activeTab === "skills") {
      headers = ["Code", "Skill Name", "Category", "Description", "Status"];
      rows = filteredSkills.map((skl) => [
        skl.code,
        `"${skl.name}"`,
        skl.category,
        `"${skl.description || ""}"`,
        skl.isActive ? "Active" : "Inactive",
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

  // Active item count helper for current tab in Registers mode
  const currentTabCount = useMemo(() => {
    switch (activeTab) {
      case "departments":
        return { filtered: filteredDepartments.length, total: departments.length };
      case "divisions":
        return { filtered: filteredDivisions.length, total: divisions.length };
      case "positions":
        return { filtered: filteredPositions.length, total: positions.length };
      case "grades":
        return { filtered: filteredGrades.length, total: grades.length };
      case "locations":
        return { filtered: filteredLocations.length, total: locations.length };
      case "groups":
        return { filtered: filteredGroups.length, total: groups.length };
      case "docTypes":
        return { filtered: filteredDocTypes.length, total: docTypes.length };
      case "disciplinary":
        return { filtered: filteredDisciplinary.length, total: disciplinary.length };
      case "skills":
        return { filtered: filteredSkills.length, total: skills.length };
      default:
        return { filtered: 0, total: 0 };
    }
  }, [
    activeTab,
    filteredDepartments.length,
    departments.length,
    filteredDivisions.length,
    divisions.length,
    filteredPositions.length,
    positions.length,
    filteredGrades.length,
    grades.length,
    filteredLocations.length,
    locations.length,
    filteredGroups.length,
    groups.length,
    filteredDocTypes.length,
    docTypes.length,
    filteredDisciplinary.length,
    disciplinary.length,
    filteredSkills.length,
    skills.length,
  ]);

  return (
    <div className="space-y-6">
      {/* ========================================================= */}
      {/* 1. TOP EXECUTIVE BANNER & VIEW MODE SWITCHER             */}
      {/* ========================================================= */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-blue-500/5 dark:bg-blue-400/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Link
              href="/hr"
              className="text-xs font-semibold text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1.5 transition-colors group"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
              <span>Back to HR Suite</span>
            </Link>
            <span className="text-gray-300 dark:text-gray-700">•</span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/80 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-blue-500" />
              Enterprise Taxonomy Core
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <Layers className="w-6 h-6" />
            </div>
            <span>Corporate Master Data & Org Architecture</span>
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-2xl font-serif">
            የሰው ኃይል ማስተር ዳታ፣ መዋቅራዊ ተዋረድ፣ የደመወዝ ስኬሎች እና ሕጋዊ የሥራ ውል ማዕቀፍ ማዕከል
          </p>
        </div>

        {/* Global Action Toolbar & View Mode Switcher */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 relative z-10">
          {/* Segmented View Mode Switcher */}
          <div className="p-1 rounded-2xl bg-gray-100 dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700/80 flex items-center gap-1 shadow-inner">
            <button
              onClick={() => setViewMode("registers")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "registers"
                  ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm border border-gray-200 dark:border-slate-800"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Registers (ሠንጠረዥ)</span>
            </button>

            <button
              onClick={() => setViewMode("hierarchy")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "hierarchy"
                  ? "bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm border border-gray-200 dark:border-slate-800"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Org Hierarchy (ተዋረድ)</span>
            </button>

            <button
              onClick={() => setViewMode("compensation")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "compensation"
                  ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm border border-gray-200 dark:border-slate-800"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Compensation (ደመወዝ)</span>
            </button>

            <button
              onClick={() => setViewMode("statutory")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "statutory"
                  ? "bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm border border-gray-200 dark:border-slate-800"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Policies (ሕጋዊ)</span>
            </button>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            {viewMode === "registers" && (
              <>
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
                  className="px-3.5 py-2 rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/80 text-gray-700 dark:text-gray-200 font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer transition-all"
                  title="Export current register to CSV"
                >
                  <Download className="w-4 h-4 text-emerald-600" />
                  <span className="hidden sm:inline">Export</span>
                </button>
              </>
            )}

            {viewMode === "hierarchy" && (
              <div className="flex items-center gap-2">
                <AddDepartmentModal />
                <AddDivisionModal
                  departments={departments.map((d) => ({ code: d.code, name: d.name }))}
                />
              </div>
            )}

            {viewMode === "compensation" && <AddGradeModal />}
            {viewMode === "statutory" && <AddDisciplinaryModal />}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. FOUR EXECUTIVE KPI METRIC CARDS                        */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Departments */}
        <div
          onClick={() => {
            setViewMode("registers");
            setActiveTab("departments");
          }}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200/90 dark:border-slate-800 shadow-xs hover:border-blue-300 dark:hover:border-blue-700 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Corporate Departments
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 group-hover:scale-110 transition-transform">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mt-2">
            {departments.length}{" "}
            <span className="text-xs font-semibold text-gray-400 font-normal">Active Units</span>
          </div>
          <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 flex items-center justify-between">
            <span>Across {divisions.length} Divisions</span>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* KPI 2: Job Positions */}
        <div
          onClick={() => {
            setViewMode("registers");
            setActiveTab("positions");
          }}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200/90 dark:border-slate-800 shadow-xs hover:border-purple-300 dark:hover:border-purple-700 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              Standardized Roles
            </span>
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 group-hover:scale-110 transition-transform">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mt-2">
            {positions.length}{" "}
            <span className="text-xs font-semibold text-gray-400 font-normal">Job Profiles</span>
          </div>
          <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 flex items-center justify-between">
            <span>Technical, Field & Admin</span>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* KPI 3: Salary Grades */}
        <div
          onClick={() => {
            setViewMode("compensation");
          }}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200/90 dark:border-slate-800 shadow-xs hover:border-emerald-300 dark:hover:border-emerald-700 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Pay Scales & Bands
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 group-hover:scale-110 transition-transform">
              <Scale className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mt-2">
            {grades.length}{" "}
            <span className="text-xs font-semibold text-gray-400 font-normal">Pay Bands</span>
          </div>
          <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 flex items-center justify-between">
            <span>Grade I to Grade X (Executive)</span>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* KPI 4: Work Locations */}
        <div
          onClick={() => {
            setViewMode("registers");
            setActiveTab("locations");
          }}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200/90 dark:border-slate-800 shadow-xs hover:border-amber-300 dark:hover:border-amber-700 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Deployment Sites
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 group-hover:scale-110 transition-transform">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mt-2">
            {locations.length}{" "}
            <span className="text-xs font-semibold text-gray-400 font-normal">Operations Sites</span>
          </div>
          <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 flex items-center justify-between">
            <span>HQ, Kaliti Depot & Regional</span>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. VIEW MODE CONTENT ROUTER                               */}
      {/* ========================================================= */}

      {/* --------------------------------------------------------- */}
      {/* MODE 1: DATA REGISTERS (TABLES & QUICK ACTIONS)          */}
      {/* --------------------------------------------------------- */}
      {viewMode === "registers" && (
        <div className="space-y-5">
          {/* Tabs Navigation Strip */}
          <div className="border-b border-gray-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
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
                  className={`px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-all rounded-2xl border flex items-center gap-2 cursor-pointer ${
                    isActive
                      ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20"
                      : "bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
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
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder={`Search ${activeTab} by code, title, or Amharic name...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/80 text-gray-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Status Filter */}
              <div className="min-w-[140px]">
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search status..."
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val as "ALL" | "ACTIVE" | "INACTIVE")}
                  options={[
                    { value: "ALL", label: "All Status" },
                    { value: "ACTIVE", label: "Active Only" },
                    { value: "INACTIVE", label: "Inactive Only" },
                  ]}
                />
              </div>

              {/* Department Division Filter */}
              {activeTab === "departments" && (
                <div className="flex items-center gap-1.5 min-w-[220px]">
                  <Filter className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <div className="flex-1">
                    <SearchableSelect
                      size="sm"
                      clearable={false}
                      allowCustom={false}
                      searchPlaceholder="Search division..."
                      value={divisionFilter}
                      onChange={setDivisionFilter}
                      options={[
                        { value: "ALL", label: "All Divisions" },
                        ...divisionFilterOptions.map((divName) => ({
                          value: divName,
                          label: divName,
                        })),
                      ]}
                    />
                  </div>
                </div>
              )}

              {/* Counter Indicator Badge */}
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400">
                Showing {currentTabCount.filtered} of {currentTabCount.total}
              </span>
            </div>
          </div>

          {/* ========================================== */}
          {/* TAB 1: DEPARTMENTS REGISTER                */}
          {/* ========================================== */}
          {activeTab === "departments" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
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
                        <td colSpan={8} className="py-12 text-center text-gray-400">
                          <Building2 className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-700 mb-2" />
                          <p>No departments match your filter criteria.</p>
                        </td>
                      </tr>
                    ) : (
                      filteredDepartments.map((dept) => (
                        <tr key={dept.id} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-blue-600">
                            <button
                              onClick={() => handleCopyCode(dept.code)}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-blue-700 dark:text-blue-300 transition-colors"
                              title="Click to copy code"
                            >
                              <span>{dept.code}</span>
                              {copiedCode === dept.code ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3 text-blue-400 opacity-60" />
                              )}
                            </button>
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
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                dept.isActive
                                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                                  : "bg-gray-100 dark:bg-slate-800 text-gray-500 border-gray-200 dark:border-slate-700"
                              }`}
                            >
                              {dept.isActive ? "ACTIVE" : "INACTIVE"}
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
          {/* TAB 2: DIVISIONS REGISTER                  */}
          {/* ========================================== */}
          {activeTab === "divisions" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4">Division Name (English & Amharic)</th>
                      <th className="py-3 px-4">Parent Department</th>
                      <th className="py-3 px-4">Operational Scope / Note</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredDivisions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-gray-400">
                          <Layers className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-700 mb-2" />
                          <p>No divisions match your search criteria.</p>
                        </td>
                      </tr>
                    ) : (
                      filteredDivisions.map((div) => (
                        <tr key={div.id} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-blue-600">
                            <button
                              onClick={() => handleCopyCode(div.code)}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-blue-700 dark:text-blue-300 transition-colors"
                              title="Click to copy code"
                            >
                              <span>{div.code}</span>
                              {copiedCode === div.code ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3 text-blue-400 opacity-60" />
                              )}
                            </button>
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
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                div.isActive
                                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                                  : "bg-gray-100 dark:bg-slate-800 text-gray-500 border-gray-200 dark:border-slate-700"
                              }`}
                            >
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
          {/* TAB 3: JOB POSITIONS / ROLES               */}
          {/* ========================================== */}
          {activeTab === "positions" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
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
                        <td colSpan={8} className="py-12 text-center text-gray-400">
                          <Briefcase className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-700 mb-2" />
                          <p>No positions match your search query.</p>
                        </td>
                      </tr>
                    ) : (
                      filteredPositions.map((pos) => (
                        <tr key={pos.id} className="hover:bg-purple-50/30 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-purple-600">
                            <button
                              onClick={() => handleCopyCode(pos.code)}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 text-purple-700 dark:text-purple-300 transition-colors"
                              title="Click to copy code"
                            >
                              <span>{pos.code}</span>
                              {copiedCode === pos.code ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3 text-purple-400 opacity-60" />
                              )}
                            </button>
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
                            <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 font-bold text-[10px]">
                              {pos.gradeLevel || "—"}
                            </span>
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
          {/* TAB 4: SALARY GRADES & SCALES              */}
          {/* ========================================== */}
          {activeTab === "grades" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Grade Code</th>
                      <th className="py-3 px-4">Grade Classification</th>
                      <th className="py-3 px-4 text-right">Min Basic (ETB)</th>
                      <th className="py-3 px-4 text-right">Mid Basic (ETB)</th>
                      <th className="py-3 px-4 text-right">Max Basic (ETB)</th>
                      <th className="py-3 px-4 text-right">Transport Allowance</th>
                      <th className="py-3 px-4 text-right">Respo. Allowance</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredGrades.map((grd) => (
                      <tr key={grd.id} className="hover:bg-emerald-50/30 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-emerald-600">
                          <button
                            onClick={() => handleCopyCode(grd.code)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 transition-colors"
                            title="Click to copy code"
                          >
                            <span>{grd.code}</span>
                            {copiedCode === grd.code ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-emerald-400 opacity-60" />
                            )}
                          </button>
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
                          <span>{grd.transportAllowance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                          {grd.transportAllowance <= 2200 && grd.transportAllowance > 0 && (
                            <span className="ml-1 text-[9px] px-1 py-0.2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded">
                              Exempt
                            </span>
                          )}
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
          {/* TAB 5: WORK LOCATIONS & SITES              */}
          {/* ========================================== */}
          {activeTab === "locations" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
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
                      <tr key={loc.id} className="hover:bg-amber-50/30 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-amber-600">
                          <button
                            onClick={() => handleCopyCode(loc.code)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 text-amber-700 dark:text-amber-300 transition-colors"
                            title="Click to copy code"
                          >
                            <span>{loc.code}</span>
                            {copiedCode === loc.code ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-amber-400 opacity-60" />
                            )}
                          </button>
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
          {/* TAB 6: EMPLOYEE GROUPS & CLASSES           */}
          {/* ========================================== */}
          {activeTab === "groups" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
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
                    {filteredGroups.map((grp) => (
                      <tr key={grp.id} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-blue-600">
                          <button
                            onClick={() => handleCopyCode(grp.code)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-blue-700 dark:text-blue-300 transition-colors"
                            title="Click to copy code"
                          >
                            <span>{grp.code}</span>
                            {copiedCode === grp.code ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-blue-400 opacity-60" />
                            )}
                          </button>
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
          {/* TAB 7: EMPLOYEE DOCUMENT TYPES             */}
          {/* ========================================== */}
          {activeTab === "docTypes" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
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
                    {filteredDocTypes.map((dt) => (
                      <tr key={dt.id} className="hover:bg-indigo-50/30 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-indigo-600">
                          <button
                            onClick={() => handleCopyCode(dt.code)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 transition-colors"
                            title="Click to copy code"
                          >
                            <span>{dt.code}</span>
                            {copiedCode === dt.code ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-indigo-400 opacity-60" />
                            )}
                          </button>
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
          {/* TAB 8: DISCIPLINARY ACTION TYPES           */}
          {/* ========================================== */}
          {activeTab === "disciplinary" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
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
                    {filteredDisciplinary.map((disc) => (
                      <tr key={disc.id} className="hover:bg-rose-50/30 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-rose-600">
                          <button
                            onClick={() => handleCopyCode(disc.code)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 text-rose-700 dark:text-rose-300 transition-colors"
                            title="Click to copy code"
                          >
                            <span>{disc.code}</span>
                            {copiedCode === disc.code ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-rose-400 opacity-60" />
                            )}
                          </button>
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
          {/* TAB 9: SKILLS & CERTIFICATIONS             */}
          {/* ========================================== */}
          {activeTab === "skills" && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50/80 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 font-bold border-b border-gray-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Skill Code</th>
                      <th className="py-3 px-4">Skill & Competency Title</th>
                      <th className="py-3 px-4 text-center">Category</th>
                      <th className="py-3 px-4">Technical Description</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {filteredSkills.map((skl) => (
                      <tr key={skl.id} className="hover:bg-teal-50/30 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-teal-600">
                          <button
                            onClick={() => handleCopyCode(skl.code)}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 text-teal-700 dark:text-teal-300 transition-colors"
                            title="Click to copy code"
                          >
                            <span>{skl.code}</span>
                            {copiedCode === skl.code ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-teal-400 opacity-60" />
                            )}
                          </button>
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
      )}

      {/* --------------------------------------------------------- */}
      {/* MODE 2: ORG STRUCTURE & HIERARCHY EXPLORER               */}
      {/* --------------------------------------------------------- */}
      {viewMode === "hierarchy" && (
        <div className="space-y-6">
          {/* Executive Hierarchy Header Card */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-blue-200 text-xs font-bold uppercase tracking-wider mb-1">
                <Network className="w-4 h-4" />
                <span>Enterprise Org Architecture</span>
              </div>
              <h2 className="text-xl font-black">Corporate Hierarchy & Reporting Lineage</h2>
              <p className="text-xs text-blue-100 mt-1 max-w-xl">
                Explore relationship mapping from Corporate General Manager Office through 15 operational departments, 18 divisions, and assigned job profiles.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-xs border border-white/20 text-center">
                <div className="text-lg font-black">{departments.length}</div>
                <div className="text-[10px] text-blue-200 uppercase font-semibold">Departments</div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-xs border border-white/20 text-center">
                <div className="text-lg font-black">{divisions.length}</div>
                <div className="text-[10px] text-blue-200 uppercase font-semibold">Divisions</div>
              </div>
              <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-xs border border-white/20 text-center">
                <div className="text-lg font-black">{positions.length}</div>
                <div className="text-[10px] text-blue-200 uppercase font-semibold">Roles</div>
              </div>
            </div>
          </div>

          {/* Interactive Split-Pane Explorer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Department Selector (4 Cols) */}
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800">
                <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  <span>Departments ({departments.length})</span>
                </h3>
              </div>

              {/* Department Quick Search */}
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Filter departments..."
                  value={hierarchySearch}
                  onChange={(e) => setHierarchySearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Scrollable Department List */}
              <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1 scrollbar-thin">
                {hierarchyFilteredDepts.map((dept) => {
                  const isSelected = selectedDepartment?.id === dept.id;
                  const deptDivCount = divisions.filter(
                    (d) => d.departmentCode && d.departmentCode.toLowerCase() === dept.code.toLowerCase()
                  ).length;
                  const deptPosCount = positions.filter(
                    (p) =>
                      p.departmentId === dept.id ||
                      (p.departmentName && p.departmentName.toLowerCase().includes(dept.code.toLowerCase()))
                  ).length;

                  return (
                    <button
                      key={dept.id}
                      onClick={() => setSelectedDeptId(dept.id)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? "bg-blue-50 dark:bg-blue-950/50 border-blue-500 shadow-xs"
                          : "bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800/80 hover:bg-gray-50 dark:hover:bg-slate-800/60"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-blue-600 px-1.5 py-0.2 rounded bg-blue-100/60 dark:bg-blue-900/40">
                            {dept.code}
                          </span>
                          <span className="font-bold text-xs text-gray-900 dark:text-white truncate">
                            {dept.name}
                          </span>
                        </div>
                        {dept.nameAmharic && (
                          <div className="text-[10px] text-gray-500 dark:text-gray-400 font-serif mt-0.5 truncate">
                            {dept.nameAmharic}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400"
                          title={`${deptDivCount} Divisions`}
                        >
                          {deptDivCount} Div
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300"
                          title={`${deptPosCount} Positions`}
                        >
                          {deptPosCount} Pos
                        </span>
                        <ChevronRight
                          className={`w-4 h-4 transition-transform ${
                            isSelected ? "text-blue-600 translate-x-0.5" : "text-gray-300 dark:text-gray-600"
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Selected Department Deep-Dive (8 Cols) */}
            <div className="lg:col-span-8 space-y-5">
              {selectedDepartment ? (
                <>
                  {/* Department Overview Banner */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                            {selectedDepartment.code}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400">
                            Cost Center: {selectedDepartment.costCenterCode || "CC-GENERAL"}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            ACTIVE UNIT
                          </span>
                        </div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-white">
                          {selectedDepartment.name}
                        </h3>
                        {selectedDepartment.nameAmharic && (
                          <div className="text-sm text-gray-500 font-serif mt-0.5">
                            {selectedDepartment.nameAmharic}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <ViewDepartmentModal department={selectedDepartment} />
                        <EditDepartmentModal department={selectedDepartment} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 text-xs">
                      <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                        <span className="text-[10px] uppercase font-bold text-gray-400 block mb-1">
                          Head of Department
                        </span>
                        <span className="font-bold text-gray-900 dark:text-white">
                          {selectedDepartment.headOfDepartment || "Designation Pending"}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                        <span className="text-[10px] uppercase font-bold text-gray-400 block mb-1">
                          Corporate Division
                        </span>
                        <span className="font-bold text-gray-900 dark:text-white">
                          {selectedDepartment.division || "Executive Office"}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
                        <span className="text-[10px] uppercase font-bold text-gray-400 block mb-1">
                          Subordinate Units
                        </span>
                        <span className="font-bold text-blue-600">
                          {selectedDeptDivisions.length} Divisions • {selectedDeptPositions.length} Roles
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Section 1: Child Corporate Divisions */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600">
                          <Layers className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                            Subordinate Corporate Divisions (ክፍሎች)
                          </h4>
                          <p className="text-[11px] text-gray-400">
                            Functional branches under {selectedDepartment.name}
                          </p>
                        </div>
                      </div>

                      <AddDivisionModal
                        departments={departments.map((d) => ({ code: d.code, name: d.name }))}
                      />
                    </div>

                    {selectedDeptDivisions.length === 0 ? (
                      <div className="p-8 rounded-2xl bg-gray-50/70 dark:bg-slate-800/40 border border-dashed border-gray-200 dark:border-slate-800 text-center">
                        <Layers className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                        <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                          No divisions explicitly assigned to {selectedDepartment.code} yet.
                        </p>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Click &quot;Add Division&quot; above to link a operational division to this department.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {selectedDeptDivisions.map((div) => (
                          <div
                            key={div.id}
                            className="p-4 rounded-2xl bg-gray-50/60 dark:bg-slate-800/50 border border-gray-200/80 dark:border-slate-800 flex flex-col justify-between hover:border-blue-300 transition-all"
                          >
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="font-mono text-[10px] font-bold text-blue-600 px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900">
                                  {div.code}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                  ACTIVE
                                </span>
                              </div>
                              <h5 className="font-bold text-xs text-gray-900 dark:text-white">
                                {div.name}
                              </h5>
                              {div.nameAmharic && (
                                <div className="text-[11px] text-gray-500 font-serif mt-0.5">
                                  {div.nameAmharic}
                                </div>
                              )}
                              {div.note && (
                                <p className="text-[10px] text-gray-400 mt-2 line-clamp-2">
                                  {div.note}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-end gap-1 mt-3 pt-2 border-t border-gray-200/60 dark:border-slate-700/60">
                              <ViewDivisionModal division={div} />
                              <EditDivisionModal
                                division={div}
                                departments={departments.map((d) => ({ code: d.code, name: d.name }))}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 2: Associated Job Roles */}
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-950 text-purple-600">
                          <Briefcase className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                            Assigned Job Positions & Profiles ({selectedDeptPositions.length})
                          </h4>
                          <p className="text-[11px] text-gray-400">
                            Approved staffing roles established within {selectedDepartment.name}
                          </p>
                        </div>
                      </div>

                      <AddPositionModal
                        departments={departments.map((d) => ({ id: d.id, name: `${d.code} - ${d.name}` }))}
                      />
                    </div>

                    {selectedDeptPositions.length === 0 ? (
                      <div className="p-8 rounded-2xl bg-gray-50/70 dark:bg-slate-800/40 border border-dashed border-gray-200 dark:border-slate-800 text-center">
                        <Briefcase className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                        <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                          No positions registered directly under {selectedDepartment.code}.
                        </p>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Use &quot;Add Job Position&quot; to establish positions for this unit.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {selectedDeptPositions.map((pos) => (
                          <div
                            key={pos.id}
                            className="p-4 rounded-2xl bg-gray-50/60 dark:bg-slate-800/50 border border-gray-200/80 dark:border-slate-800 flex flex-col justify-between hover:border-purple-300 transition-all"
                          >
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="font-mono text-[10px] font-bold text-purple-600 px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-900">
                                  {pos.code}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                  {pos.jobType}
                                </span>
                              </div>
                              <h5 className="font-bold text-xs text-gray-900 dark:text-white">
                                {pos.title}
                              </h5>
                              {pos.titleAmharic && (
                                <div className="text-[11px] text-gray-500 font-serif mt-0.5">
                                  {pos.titleAmharic}
                                </div>
                              )}
                              <div className="mt-2.5 flex items-center justify-between text-[11px]">
                                <span className="text-gray-500">
                                  Grade: <strong className="text-gray-900 dark:text-white">{pos.gradeLevel || "Standard"}</strong>
                                </span>
                                <span className="font-mono font-bold text-emerald-600">
                                  {pos.minSalary ? `${pos.minSalary.toLocaleString()} - ${pos.maxSalary?.toLocaleString()} ETB` : "Market Band"}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-1 mt-3 pt-2 border-t border-gray-200/60 dark:border-slate-700/60">
                              <ViewPositionModal position={pos} />
                              <EditPositionModal
                                position={pos}
                                departments={departments.map((d) => ({ id: d.id, name: `${d.code} - ${d.name}` }))}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800">
                  <Building2 className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-700 mb-3" />
                  <h4 className="font-bold text-base text-gray-900 dark:text-white">
                    Select a Department to View Hierarchy
                  </h4>
                  <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                    Choose any department from the left column to explore its child divisions, assigned staff roles, and cost center details.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------- */}
      {/* MODE 3: COMPENSATION MATRIX & SALARY BANDS               */}
      {/* --------------------------------------------------------- */}
      {viewMode === "compensation" && (
        <div className="space-y-6">
          {/* Statutory Remuneration Framework Banner */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-base text-gray-900 dark:text-white">
                  Ethiopian Statutory Remuneration & Pay Scale Matrix
                </h3>
                <p className="text-xs text-gray-500 font-serif">
                  የደመወዝ ስኬሎች፣ የትራንስፖርት አበል ቀረጥ ነፃ ገደብ (2,200 ብር) እና የጡረታ መዋጮ ማዕቀፍ
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Transport Tax Exemption</span>
                </div>
                <div className="text-xl font-black text-emerald-800 dark:text-emerald-200 mt-1">
                  2,200.00 ETB / Mo.
                </div>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">
                  Income Tax Proclamation No. 979/2016 Article 65 & MoR Directives: Non-taxable up to 2,200 ETB. Excess is subject to PAYE.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60">
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-bold text-xs">
                  <Users className="w-4 h-4 text-blue-600" />
                  <span>POEPA Pension Scheme</span>
                </div>
                <div className="text-xl font-black text-blue-800 dark:text-blue-200 mt-1">
                  7% + 11% (18% Total)
                </div>
                <p className="text-[11px] text-blue-700 dark:text-blue-400 mt-1">
                  Private Organization Employees Pension Proclamation 715/2011: 7% employee deduction + 11% enterprise contribution on basic salary.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-800/60">
                <div className="flex items-center gap-2 text-purple-700 dark:text-purple-300 font-bold text-xs">
                  <Clock className="w-4 h-4 text-purple-600" />
                  <span>Labour Law Overtime Multipliers</span>
                </div>
                <div className="text-xl font-black text-purple-800 dark:text-purple-200 mt-1">
                  1.25x • 1.5x • 2.0x • 2.5x
                </div>
                <p className="text-[11px] text-purple-700 dark:text-purple-400 mt-1">
                  Proc. 1156/2019: Day OT (1.25x), Night OT (1.50x), Weekend Rest (2.00x), Public Holiday (2.50x) computed from hourly base.
                </p>
              </div>
            </div>
          </div>

          {/* Tier Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-500">Filter Tier:</span>
              <div className="flex items-center gap-1">
                {[
                  { id: "ALL", label: "All Tiers (10 Grades)" },
                  { id: "EXEC", label: "Executive (Grade IX - X)" },
                  { id: "TECH", label: "Technical / Supervisory (Grade V - VIII)" },
                  { id: "OPER", label: "Operational (Grade I - IV)" },
                ].map((tier) => (
                  <button
                    key={tier.id}
                    onClick={() => setGradeTierFilter(tier.id as any)}
                    className={`px-3 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                      gradeTierFilter === tier.id
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
            </div>

            <AddGradeModal />
          </div>

          {/* Salary Grade Visual Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGrades.map((grd) => {
              const matchingPositions = positions.filter(
                (p) => p.gradeLevel && p.gradeLevel.toLowerCase() === grd.code.toLowerCase()
              );

              return (
                <div
                  key={grd.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs hover:border-emerald-300 dark:hover:border-emerald-700 transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Header */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md font-mono text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          {grd.code}
                        </span>
                        <h4 className="font-black text-sm text-gray-900 dark:text-white">
                          {grd.name}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1">
                        <ViewGradeModal grade={grd} />
                        <EditGradeModal grade={grd} />
                      </div>
                    </div>

                    {grd.description && (
                      <p className="text-[11px] text-gray-500 mb-3 line-clamp-1">{grd.description}</p>
                    )}

                    {/* Visual Salary Spread Bar */}
                    <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-gray-400">Min Entry</span>
                        <span className="text-blue-600 font-bold">Midpoint Target</span>
                        <span className="text-emerald-600 font-bold">Ceiling / Max</span>
                      </div>

                      {/* Visual Bar */}
                      <div className="w-full h-3 rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 relative shadow-inner">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-4 bg-white rounded-full border border-gray-400 shadow-sm" />
                      </div>

                      <div className="flex items-center justify-between font-mono text-xs font-black">
                        <span className="text-gray-700 dark:text-gray-300">
                          {grd.minBasicSalary.toLocaleString()} ETB
                        </span>
                        <span className="text-blue-600">
                          {grd.midBasicSalary.toLocaleString()} ETB
                        </span>
                        <span className="text-emerald-600">
                          {grd.maxBasicSalary.toLocaleString()} ETB
                        </span>
                      </div>
                    </div>

                    {/* Allowance Chips */}
                    <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                      <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/40 border border-gray-100 dark:border-slate-800">
                        <span className="text-[10px] text-gray-400 block">Transport Allowance</span>
                        <span className="font-bold text-gray-900 dark:text-white">
                          {grd.transportAllowance.toLocaleString()} ETB
                        </span>
                        {grd.transportAllowance <= 2200 && grd.transportAllowance > 0 && (
                          <span className="inline-block mt-0.5 text-[9px] text-emerald-600 font-bold">
                            ✓ Tax-Free
                          </span>
                        )}
                      </div>

                      <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-slate-800/40 border border-gray-100 dark:border-slate-800">
                        <span className="text-[10px] text-gray-400 block">Responsibility Allowance</span>
                        <span className="font-bold text-purple-600">
                          {grd.responsibilityAllowance > 0
                            ? `${grd.responsibilityAllowance.toLocaleString()} ETB`
                            : "None"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Matching Positions Footer */}
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
                      Assigned Positions ({matchingPositions.length})
                    </span>
                    {matchingPositions.length === 0 ? (
                      <span className="text-[11px] text-gray-400 italic">No roles linked to this grade</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {matchingPositions.map((pos) => (
                          <span
                            key={pos.id}
                            className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300"
                          >
                            {pos.title}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* --------------------------------------------------------- */}
      {/* MODE 4: STATUTORY POLICIES & COMPLIANCE DOSSIER          */}
      {/* --------------------------------------------------------- */}
      {viewMode === "statutory" && (
        <div className="space-y-6">
          {/* Statutory Handbook Banner */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-600">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-black text-lg text-gray-900 dark:text-white">
                  Labour Law Compliance & Disciplinary Framework
                </h3>
                <p className="text-xs text-gray-500 font-serif">
                  የኢትዮጵያ የሥራ ሕግ አዋጅ ቁጥር 1156/2011 እና ተዛማጅ የዲሲፕሊንና የሰነድ ማረጋገጫ ድንጋጌዎች
                </p>
              </div>
            </div>

            <AddDisciplinaryModal />
          </div>

          {/* Section 1: Proclamation 1156/2019 Disciplinary Matrix */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Graduated Disciplinary Sanctions (የዲሲፕሊን ቅጣት እርከኖች)
                </h4>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                Labour Proclamation No. 1156/2019 Art. 27-30
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {disciplinary.map((disc) => (
                <div
                  key={disc.id}
                  className="p-4 rounded-2xl bg-gray-50/70 dark:bg-slate-800/40 border border-gray-200/80 dark:border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-[10px] font-bold text-rose-600 px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900">
                        {disc.code}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          disc.severity === "CRITICAL"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            : disc.severity === "HIGH"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        }`}
                      >
                        {disc.severity}
                      </span>
                    </div>

                    <h5 className="font-bold text-xs text-gray-900 dark:text-white">
                      {disc.name}
                    </h5>
                    {disc.nameAmharic && (
                      <div className="text-[11px] text-gray-500 font-serif mt-0.5">
                        {disc.nameAmharic}
                      </div>
                    )}

                    <div className="mt-2.5 p-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800">
                      <span className="text-[10px] text-gray-400 font-bold block">
                        Statutory Reference
                      </span>
                      <span className="text-xs font-semibold text-blue-600">
                        {disc.labourLawArticle || "Company HR Policy Manual"}
                      </span>
                    </div>

                    {disc.description && (
                      <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-2">
                        {disc.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1 mt-4 pt-2 border-t border-gray-200/60 dark:border-slate-700/60">
                    <ViewDisciplinaryModal disciplinary={disc} />
                    <EditDisciplinaryModal disciplinary={disc} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Mandatory Onboarding Dossier & Compliance */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Mandatory Employee Onboarding Dossier (የቅጥር ሰነዶች ማረጋገጫ)
                </h4>
              </div>

              <AddDocTypeModal />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {docTypes.map((dt) => (
                <div
                  key={dt.id}
                  className="p-3.5 rounded-2xl bg-gray-50/70 dark:bg-slate-800/40 border border-gray-200/80 dark:border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="font-mono text-[10px] font-bold text-indigo-600">
                        {dt.code}
                      </span>
                      {dt.isMandatory ? (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          REQUIRED
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-gray-100 text-gray-500">
                          OPTIONAL
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-xs text-gray-900 dark:text-white">
                      {dt.name}
                    </div>
                    {dt.nameAmharic && (
                      <div className="text-[10px] text-gray-500 font-serif">
                        {dt.nameAmharic}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <ViewDocTypeModal docType={dt} />
                    <EditDocTypeModal docType={dt} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
