"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  Shield,
  Search,
  Star,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Edit,
  Filter,
  Layers,
  Sparkles,
  MapPin,
  Check,
  Plus,
  Briefcase,
  AlertCircle,
  LayoutGrid,
  List,
  Table,
} from "lucide-react";
import { TASK_PERMISSION_DEFS } from "@/lib/projectAccessConstants";

interface ProjectAssignmentMatrixViewProps {
  users: any[];
  allProjects: any[];
  onAssignUser: (user: any) => void;
}

export function ProjectAssignmentMatrixView({
  users,
  allProjects,
  onAssignUser,
}: ProjectAssignmentMatrixViewProps) {
  const [subView, setSubView] = useState<"by-user" | "by-project" | "matrix">("by-user");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMultiOnly, setFilterMultiOnly] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");

  // Metrics computation
  const totalSites = allProjects.length;

  const usersWithAssignments = useMemo(() => {
    return users.filter((u) => (u.projectAssignments?.length || 0) > 0);
  }, [users]);

  const multiProjectUsers = useMemo(() => {
    return users.filter((u) => (u.projectAssignments?.length || 0) >= 2);
  }, [users]);

  const projectsWithLead = useMemo(() => {
    return allProjects.filter((p) => p.managerId || p.userAssignments?.some((a: any) => a.isPrimary));
  }, [allProjects]);

  // Filtering for "By Employee" view
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const q = searchQuery.toLowerCase();
      const assignments = u.projectAssignments || [];
      const projectNames = assignments
        .map((a: any) => `${a.project?.code || ""} ${a.project?.name || ""}`)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !q ||
        u.firstName.toLowerCase().includes(q) ||
        u.lastName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.jobTitle && u.jobTitle.toLowerCase().includes(q)) ||
        (u.department && u.department.toLowerCase().includes(q)) ||
        projectNames.includes(q);

      const matchesMulti = !filterMultiOnly || assignments.length >= 2;
      const matchesProject =
        selectedProjectId === "ALL" ||
        assignments.some((a: any) => a.projectId === selectedProjectId);

      return matchesSearch && matchesMulti && matchesProject;
    });
  }, [users, searchQuery, filterMultiOnly, selectedProjectId]);

  // Filtering for "By Project" view
  const filteredProjects = useMemo(() => {
    return allProjects.filter((p) => {
      const q = searchQuery.toLowerCase();
      const staffNames = (p.userAssignments || [])
        .map((a: any) => `${a.user?.firstName || ""} ${a.user?.lastName || ""}`)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !q ||
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.location && p.location.toLowerCase().includes(q)) ||
        staffNames.includes(q);

      return matchesSearch;
    });
  }, [allProjects, searchQuery]);

  return (
    <div className="space-y-6">
      {/* 1. Matrix Header & Overview KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Enterprise Monitored Sites</span>
            <Building2 className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
            {totalSites} Sites
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Active construction &amp; civil projects
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Staff with Project Scope</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {usersWithAssignments.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Assigned engineers, coordinators &amp; officers
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Multi-Project Staff (HQ / Regional)</span>
            <Layers className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {multiProjectUsers.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Managing 2+ sites simultaneously
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Primary Site Leads Designated</span>
            <Star className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400 mt-1">
            {projectsWithLead.length} / {totalSites}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Project Managers &amp; Resident Leads
          </div>
        </div>
      </div>

      {/* 2. Sub-View Switcher & Filters */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Sub-view toggle buttons */}
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl shrink-0">
            <button
              onClick={() => setSubView("by-user")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                subView === "by-user"
                  ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>By Employee / Roster</span>
            </button>
            <button
              onClick={() => setSubView("by-project")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                subView === "by-project"
                  ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>By Project Site</span>
            </button>
            <button
              onClick={() => setSubView("matrix")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                subView === "matrix"
                  ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>Full Cross-Matrix</span>
            </button>
          </div>

          {/* Quick Search & Filters */}
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff, project code, title... / ፈልግ..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {subView === "by-user" && (
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 font-medium cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={filterMultiOnly}
                  onChange={(e) => setFilterMultiOnly(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Multi-Site Only (2+)</span>
              </label>
            )}
          </div>
        </div>

        {/* Legend for 9 Task Clearances */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2 text-[10px] text-slate-500">
          <span className="font-bold text-slate-700 dark:text-slate-300">
            Operational Clearances:
          </span>
          <div className="flex items-center flex-wrap gap-2">
            <span className="font-mono"><strong>MR</strong>: Material Requests</span>
            <span className="font-mono"><strong>STV</strong>: Transfers</span>
            <span className="font-mono"><strong>PR</strong>: Purchase Reqs</span>
            <span className="font-mono"><strong>EQ</strong>: Equipment</span>
            <span className="font-mono"><strong>QC</strong>: Lab &amp; ASTM</span>
            <span className="font-mono"><strong>OF-028</strong>: Daily Diary</span>
            <span className="font-mono"><strong>MS-01</strong>: Joint Measurements</span>
            <span className="font-mono"><strong>SC</strong>: Subcontractors</span>
            <span className="font-mono"><strong>FIN</strong>: Financials</span>
          </div>
        </div>
      </div>

      {/* 3. CONTENT AREA BY SUB-VIEW */}

      {/* SUB-VIEW 1: BY EMPLOYEE */}
      {subView === "by-user" && (
        <div className="space-y-4">
          {filteredUsers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
              No staff members match the current search or multi-site filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredUsers.map((u) => {
                const assignments = u.projectAssignments || [];
                const isMulti = assignments.length >= 2;
                return (
                  <div
                    key={u.id}
                    className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                      {/* User Info */}
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-xs shrink-0">
                          {u.firstName?.[0] || u.username?.[0] || "U"}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                              {u.firstName} {u.lastName}
                            </h4>
                            <span className="font-mono text-[10px] text-slate-500">
                              @{u.username}
                            </span>
                            {isMulti && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300/40">
                                <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                                Head Office Multi-Project ({assignments.length} Sites)
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {u.role?.name || "User"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {u.jobTitle || "Staff"} • {u.department || "Head Office"}
                          </p>
                        </div>
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => onAssignUser(u)}
                        className="self-start md:self-auto flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Configure Assigned Projects ({assignments.length})</span>
                      </button>
                    </div>

                    {/* Assigned Projects Grid */}
                    <div className="mt-4">
                      {assignments.length === 0 ? (
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-400 italic flex items-center justify-between">
                          <span>No projects currently assigned to this user.</span>
                          <button
                            onClick={() => onAssignUser(u)}
                            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            + Assign Projects
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {assignments.map((a: any) => (
                            <div
                              key={a.id}
                              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200">
                                      {a.project?.code || "PRJ"}
                                    </span>
                                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                      {a.project?.name || "Project"}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                                      {a.projectRole?.replace(/_/g, " ")}
                                    </span>
                                    {a.isPrimary && (
                                      <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-300">
                                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
                                        Primary
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <Link
                                  href={`/projects/${a.projectId}`}
                                  className="text-slate-400 hover:text-indigo-600 p-1"
                                  title="Open Project"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </Link>
                              </div>

                              {/* Task Clearance Pills */}
                              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex flex-wrap gap-1">
                                <MatrixChip label="MR" active={a.canMaterialRequests} title="Material Requests" />
                                <MatrixChip label="STV" active={a.canMaterialTransfers} title="Material Transfers" />
                                <MatrixChip label="PR" active={a.canPurchaseRequests} title="Purchase Requests" />
                                <MatrixChip label="EQ" active={a.canEquipmentRequests} title="Equipment Deployment" />
                                <MatrixChip label="QC" active={a.canQualityReports} title="ASTM Quality & Lab" />
                                <MatrixChip label="OF-028" active={a.canSiteDiary} title="Site Daily Diary" />
                                <MatrixChip label="MS-01" active={a.canMeasurements} title="Joint Measurements" />
                                <MatrixChip label="SC" active={a.canSubcontractors} title="Subcontractors" />
                                <MatrixChip label="FIN" active={a.canViewFinancials} title="Financials" />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-VIEW 2: BY PROJECT SITE */}
      {subView === "by-project" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProjects.map((p) => {
            const assignments = p.userAssignments || [];
            return (
              <div
                key={p.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        {p.code}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {p.name}
                      </h4>
                    </div>
                    {p.location && (
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {p.location}
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/projects/${p.id}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="View Project Hub"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                </div>

                {/* Primary Manager */}
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Designated Site Lead:</span>
                  {p.manager ? (
                    <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      {p.manager.firstName} {p.manager.lastName}
                    </span>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400 italic">
                      No designated manager
                    </span>
                  )}
                </div>

                {/* Assigned Staff Roster */}
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                    <span>Assigned Site Staff ({assignments.length})</span>
                  </div>

                  {assignments.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">
                      No additional staff members currently assigned.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {assignments.map((a: any) => (
                        <div
                          key={a.id}
                          className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/30 flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {a.user?.firstName} {a.user?.lastName}
                            </span>
                            <span className="text-[10px] text-slate-500 block">
                              {a.projectRole?.replace(/_/g, " ")} {a.isPrimary ? "(Primary)" : ""}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <span
                              className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-300"
                              title="Clearances configured"
                            >
                              {[
                                a.canMaterialRequests && "MR",
                                a.canMaterialTransfers && "STV",
                                a.canPurchaseRequests && "PR",
                                a.canEquipmentRequests && "EQ",
                                a.canQualityReports && "QC",
                                a.canSiteDiary && "OF-028",
                                a.canMeasurements && "MS-01",
                                a.canSubcontractors && "SC",
                                a.canViewFinancials && "FIN",
                              ].filter(Boolean).length} / 9
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SUB-VIEW 3: FULL CROSS-MATRIX TABLE */}
      {subView === "matrix" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Scroll horizontally to view all project site assignments</span>
            <span className="font-mono text-[11px]">
              {users.length} Users × {allProjects.length} Projects
            </span>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                  <th className="p-3 font-bold sticky left-0 z-20 bg-slate-50 dark:bg-slate-800 min-w-[200px] shadow-sm">
                    Staff Member / Employee
                  </th>
                  {allProjects.map((p) => (
                    <th
                      key={p.id}
                      className="p-2.5 font-bold text-center border-l border-slate-200/60 dark:border-slate-700/60 min-w-[130px] whitespace-nowrap"
                      title={`${p.code}: ${p.name}`}
                    >
                      <div className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                        {p.code}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[120px]">
                        {p.name}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                {users.map((u) => {
                  const assignmentMap = new Map<string, any>(
                    (u.projectAssignments || []).map((a: any) => [a.projectId, a])
                  );

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="p-3 font-semibold sticky left-0 z-10 bg-white dark:bg-slate-900 shadow-sm border-r border-slate-200/60 dark:border-slate-700/60">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-slate-900 dark:text-white font-bold">
                              {u.firstName} {u.lastName}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {u.jobTitle || u.role?.name || "Staff"}
                            </div>
                          </div>
                          <button
                            onClick={() => onAssignUser(u)}
                            className="p-1 text-slate-400 hover:text-indigo-600"
                            title="Edit User Assignments"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {allProjects.map((p) => {
                        const a: any = assignmentMap.get(p.id);
                        if (!a) {
                          return (
                            <td
                              key={p.id}
                              className="p-2 text-center border-l border-slate-100 dark:border-slate-800/80 text-slate-300 dark:text-slate-700"
                            >
                              -
                            </td>
                          );
                        }

                        const grantedCount = [
                          a.canMaterialRequests,
                          a.canMaterialTransfers,
                          a.canPurchaseRequests,
                          a.canEquipmentRequests,
                          a.canQualityReports,
                          a.canSiteDiary,
                          a.canMeasurements,
                          a.canSubcontractors,
                          a.canViewFinancials,
                        ].filter(Boolean).length;

                        return (
                          <td
                            key={p.id}
                            className="p-2 text-center border-l border-slate-100 dark:border-slate-800/80 bg-indigo-50/40 dark:bg-indigo-950/20"
                          >
                            <button
                              onClick={() => onAssignUser(u)}
                              className="w-full py-1 px-1.5 rounded-lg bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800/80 hover:border-indigo-400 text-left transition-all"
                              title={`Click to edit: ${a.projectRole} (${grantedCount}/9 clearances)`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                                <span className="truncate">
                                  {a.projectRole?.replace(/_/g, " ").slice(0, 10)}
                                </span>
                                {a.isPrimary && (
                                  <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500 shrink-0" />
                                )}
                              </div>
                              <div className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                                {grantedCount}/9 tasks
                              </div>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function MatrixChip({
  label,
  active,
  title,
}: {
  label: string;
  active: boolean;
  title: string;
}) {
  return (
    <span
      className={`text-[9px] font-mono px-1 py-0.2 rounded border transition-colors ${
        active
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 font-bold"
          : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-600 border-slate-200 dark:border-slate-700 line-through opacity-50"
      }`}
      title={`${title}: ${active ? "Granted" : "Restricted"}`}
    >
      {label}
    </span>
  );
}
