"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Search,
  Filter,
  MapPin,
  Calendar,
  DollarSign,
  User,
  Layers,
  Users,
  ChevronRight,
  TrendingUp,
  LayoutGrid,
  List,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  AlertCircle,
  FileCheck2,
} from "lucide-react";
import { NewProjectModal, ProjectStatusButton } from "./ProjectModals";

interface Manager {
  id: string;
  firstName: string;
  lastName: string;
}

interface ProjectSummary {
  id: string;
  code: string;
  name: string;
  description: string | null;
  location: string | null;
  status: string;
  budget: number | any;
  startDate: Date | string | null;
  endDate: Date | string | null;
  manager: Manager | null;
  phasesCount: number;
  tasksCount: number;
  subContractorsCount: number;
  contractsCount: number;
  progressPercent: number;
}

export function ProjectDirectoryClient({
  projects,
  managers,
  totalPortfolioValue,
  activeProjectsCount,
  avgProgressPercent,
  totalSubcontractors,
}: {
  projects: ProjectSummary[];
  managers: Manager[];
  totalPortfolioValue: number;
  activeProjectsCount: number;
  avgProgressPercent: number;
  totalSubcontractors: number;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const filteredProjects = projects.filter((p) => {
    const matchesStatus =
      selectedStatus === "ALL" || p.status === selectedStatus;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      p.code.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      (p.location && p.location.toLowerCase().includes(q)) ||
      (p.manager &&
        `${p.manager.firstName} ${p.manager.lastName}`
          .toLowerCase()
          .includes(q));
    return matchesStatus && matchesSearch;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "COMPLETED":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800";
      case "ON_HOLD":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800";
      default:
        return "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800";
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Project Portfolio Administration (PA-PPM)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
              FIDIC Certified
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Enterprise multi-site construction execution, WBS phase schedules, trade partner subcontracts, and financial control.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <NewProjectModal managers={managers} />
        </div>
      </div>

      {/* 4 Executive Portfolio KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Portfolio Value
            </span>
            <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {totalPortfolioValue.toLocaleString(undefined, {
              minimumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-normal text-gray-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" /> Approved Capital Works
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Active Construction Sites
            </span>
            <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <Briefcase className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {activeProjectsCount}{" "}
            <span className="text-xs font-normal text-gray-500">
              / {projects.length} Total
            </span>
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Ongoing Civil Works
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Avg Physical Progress
            </span>
            <span className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
            {avgProgressPercent.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <Layers className="w-3.5 h-3.5" /> Weighted Phase Milestones
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Trade Subcontractors
            </span>
            <span className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-xl font-bold font-mono text-amber-600 dark:text-amber-400">
            {totalSubcontractors}{" "}
            <span className="text-xs font-normal text-gray-500">
              Partners Mobilized
            </span>
          </div>
          <div className="mt-1 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium">
            <FileCheck2 className="w-3.5 h-3.5" /> IPC Certification Active
          </div>
        </div>
      </div>

      {/* Filter, Search & View Controls */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search code, project name, location, manager..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 w-72"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "ALL", label: "All Projects" },
              { id: "ACTIVE", label: "Active" },
              { id: "PLANNING", label: "Planning" },
              { id: "ON_HOLD", label: "On Hold" },
              { id: "COMPLETED", label: "Completed" },
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedStatus(s.id)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  selectedStatus === s.id
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 self-end md:self-auto bg-gray-100 dark:bg-slate-800 p-1 rounded-lg">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-1.5 rounded-md text-xs font-semibold transition-colors ${
              viewMode === "grid"
                ? "bg-white dark:bg-slate-900 text-blue-600 shadow-2xs"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            }`}
            title="Grid View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("table")}
            className={`p-1.5 rounded-md text-xs font-semibold transition-colors ${
              viewMode === "table"
                ? "bg-white dark:bg-slate-900 text-blue-600 shadow-2xs"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            }`}
            title="Table View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* VIEW 1: GRID CARDS VIEW */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredProjects.map((p) => (
            <div
              key={p.id}
              className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                      {p.code}
                    </span>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white mt-1.5 hover:text-blue-600 transition-colors">
                      <Link href={`/projects/${p.id}`}>{p.name}</Link>
                    </h3>
                  </div>
                  <ProjectStatusButton
                    projectId={p.id}
                    currentStatus={p.status}
                  />
                </div>

                {p.description && (
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 line-clamp-2">
                    {p.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
                  <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate">{p.location || "Site Unspecified"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                    <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate">
                      {p.manager
                        ? `${p.manager.firstName} ${p.manager.lastName}`
                        : "Manager Unassigned"}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800">
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="text-gray-500 font-medium">Physical Progress</span>
                    <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {p.progressPercent.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${
                        p.progressPercent >= 100
                          ? "bg-emerald-500"
                          : p.progressPercent >= 50
                          ? "bg-blue-600"
                          : "bg-amber-500"
                      }`}
                      style={{ width: `${Math.min(100, Math.max(2, p.progressPercent))}%` }}
                    />
                  </div>
                </div>

                {/* Metrics Summary Row */}
                <div className="grid grid-cols-3 gap-2 mt-4 p-2.5 bg-gray-50 dark:bg-slate-850 rounded-lg text-center text-xs">
                  <div>
                    <span className="text-gray-400 text-[10px] block uppercase">Budget Ceiling</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {p.budget ? `${(Number(p.budget) / 1e6).toFixed(1)}M ETB` : "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 text-[10px] block uppercase">WBS Phases</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {p.phasesCount} ({p.tasksCount} Tasks)
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 text-[10px] block uppercase">Subcontractors</span>
                    <span className="font-mono font-bold text-gray-900 dark:text-white">
                      {p.subContractorsCount} Partners
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Sub-module Action Links */}
              <div className="mt-5 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-gray-500">
                  <Link
                    href={`/projects/${p.id}/phases`}
                    className="hover:text-blue-600 hover:underline"
                  >
                    WBS
                  </Link>
                  <span>•</span>
                  <Link
                    href={`/projects/${p.id}/subcontractors`}
                    className="hover:text-blue-600 hover:underline"
                  >
                    Subcontracts
                  </Link>
                  <span>•</span>
                  <Link
                    href={`/projects/${p.id}/progress`}
                    className="hover:text-blue-600 hover:underline"
                  >
                    Reports
                  </Link>
                  <span>•</span>
                  <Link
                    href={`/projects/${p.id}/closure`}
                    className="hover:text-blue-600 hover:underline"
                  >
                    Closure
                  </Link>
                </div>

                <Link
                  href={`/projects/${p.id}`}
                  className="inline-flex items-center font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 gap-0.5"
                >
                  Manage 360° <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}

          {filteredProjects.length === 0 && (
            <div className="col-span-2 p-12 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800">
              <Briefcase className="w-10 h-10 mx-auto text-gray-400 mb-2" />
              <p className="font-semibold text-sm">No construction projects found.</p>
              <p className="text-xs text-gray-400 mt-1">Try clearing your filters or creating a new project.</p>
            </div>
          )}
        </div>
      ) : (
        /* VIEW 2: DETAILED TABULAR VIEW */
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400">
                <tr>
                  <th className="py-3 px-4 text-left font-semibold">Project Code & Name</th>
                  <th className="py-3 px-4 text-left font-semibold">Site Location</th>
                  <th className="py-3 px-4 text-left font-semibold">Project Manager</th>
                  <th className="py-3 px-4 text-left font-semibold">Status</th>
                  <th className="py-3 px-4 text-right font-semibold">Allocated Budget</th>
                  <th className="py-3 px-4 text-center font-semibold">Physical Progress</th>
                  <th className="py-3 px-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredProjects.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                          {p.code}
                        </span>
                        <Link
                          href={`/projects/${p.id}`}
                          className="font-semibold text-gray-900 dark:text-white hover:text-blue-600"
                        >
                          {p.name}
                        </Link>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                      {p.location || "-"}
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                      {p.manager ? `${p.manager.firstName} ${p.manager.lastName}` : "Unassigned"}
                    </td>
                    <td className="py-3 px-4">
                      <ProjectStatusButton
                        projectId={p.id}
                        currentStatus={p.status}
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                      {p.budget
                        ? Number(p.budget).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          }) + " ETB"
                        : "-"}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-16 bg-gray-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-blue-600 h-1.5 rounded-full"
                            style={{ width: `${Math.min(100, Math.max(5, p.progressPercent))}%` }}
                          />
                        </div>
                        <span className="font-mono font-bold text-blue-600">
                          {p.progressPercent.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/projects/${p.id}`}
                        className="inline-flex items-center font-semibold text-blue-600 hover:text-blue-800"
                      >
                        View 360° <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Statutory Regulatory Framework Standards Footer */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white">
          <Briefcase className="w-4 h-4 text-blue-600" />
          <span>Statutory Project Management & Supervision Mandate</span>
        </div>
        <p className="text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">
          TNT Construction & Trading executes all civil and infrastructural projects under the <strong>Ethiopian Ministry of Urban and Infrastructure (MoUI) Construction Industry Reform Proclamation</strong>, 
          adhering to <strong>FIDIC Red Book (1999/2017) Conditions of Contract for Construction</strong> (Clause 4 General Obligations & Clause 8 Work Programme). 
          All phase schedules, critical path milestones, and subcontracting commitments are monitored with real-time audit trail provenance.
        </p>
      </div>
    </div>
  );
}
