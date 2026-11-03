"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  ShieldCheck,
  ChevronDown,
  Search,
  ExternalLink,
  Star,
  CheckCircle2,
  XCircle,
  Briefcase,
  Layers,
  MapPin,
  Sparkles,
} from "lucide-react";

interface ProjectScopeItem {
  id: string;
  code: string;
  name: string;
  status: string;
  location: string | null;
  projectRole: string;
  isPrimary: boolean;
  permissions: {
    canMaterialRequests: boolean;
    canMaterialTransfers: boolean;
    canPurchaseRequests: boolean;
    canEquipmentRequests: boolean;
    canQualityReports: boolean;
    canSiteDiary: boolean;
    canMeasurements: boolean;
    canSubcontractors: boolean;
    canViewFinancials: boolean;
  };
}

interface ProjectScopeResponse {
  isUniversalAdmin: boolean;
  userRole: string;
  count: number;
  projects: ProjectScopeItem[];
}

export function ProjectScopeSwitcher() {
  const [data, setData] = useState<ProjectScopeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchScope() {
      try {
        const res = await fetch("/api/user/projects");
        if (res.ok) {
          const json = await res.json();
          if (isMounted) setData(json);
        }
      } catch (err) {
        console.error("Failed to load user project scope:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchScope();
    return () => {
      isMounted = false;
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const filteredProjects = useMemo(() => {
    if (!data?.projects) return [];
    if (!searchTerm.trim()) return data.projects;
    const term = searchTerm.toLowerCase();
    return data.projects.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.code.toLowerCase().includes(term) ||
        (p.location && p.location.toLowerCase().includes(term))
    );
  }, [data?.projects, searchTerm]);

  if (loading) {
    return (
      <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-[11px] text-slate-400 animate-pulse">
        <Building2 className="w-3.5 h-3.5" />
        <span>Loading scope...</span>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Scope Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
          data.isUniversalAdmin
            ? "bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-300 hover:bg-amber-500/20"
            : data.count > 0
            ? "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/80 text-indigo-900 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40"
            : "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 hover:bg-rose-100"
        }`}
        title={
          data.isUniversalAdmin
            ? "Enterprise Scope: You have executive clearance across all active projects"
            : `Assigned to ${data.count} project${data.count === 1 ? "" : "s"}`
        }
      >
        {data.isUniversalAdmin ? (
          <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
        ) : (
          <Building2 className="w-4 h-4 text-indigo-500 shrink-0" />
        )}

        <div className="flex items-center gap-1.5 max-w-[170px] truncate text-left">
          {data.isUniversalAdmin ? (
            <span className="truncate">★ All Projects ({data.count})</span>
          ) : data.count === 0 ? (
            <span className="truncate text-rose-600 dark:text-rose-400">No Sites Assigned</span>
          ) : data.count === 1 ? (
            <span className="truncate">
              [{data.projects[0].code}] {data.projects[0].name}
            </span>
          ) : (
            <span className="truncate font-bold">
              {data.count} Assigned Sites
            </span>
          )}
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Scope Popover Panel */}
      {isOpen && (
        <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-80 sm:w-96 max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className={`p-1.5 rounded-lg ${
                    data.isUniversalAdmin
                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                  }`}
                >
                  {data.isUniversalAdmin ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <Layers className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                    Project Scope & Clearances
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    የፕሮጀክት ድርሻ እና የተፈቀዱ ስራዎች
                  </p>
                </div>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  data.isUniversalAdmin
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-300/40"
                    : "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-300/40"
                }`}
              >
                {data.isUniversalAdmin ? "Universal Access" : `${data.count} Assigned`}
              </span>
            </div>

            {/* Quick Search if more than 3 projects */}
            {data.projects.length > 3 && (
              <div className="mt-2.5 relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter assigned sites / ፈልግ..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            )}
          </div>

          {/* Project List */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2 max-h-[50vh] divide-y divide-slate-100 dark:divide-slate-800/60 custom-scrollbar">
            {filteredProjects.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                {searchTerm ? (
                  <span>No projects matching &ldquo;{searchTerm}&rdquo;</span>
                ) : (
                  <div className="space-y-1">
                    <p className="font-semibold text-rose-600 dark:text-rose-400">
                      No Projects Currently Assigned
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Contact your system administrator to assign you to project sites.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              filteredProjects.map((p) => (
                <div key={p.id} className="pt-2 first:pt-0 group">
                  <div className="p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border border-transparent hover:border-slate-200/80 dark:hover:border-slate-800">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {p.code}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {p.name}
                          </span>
                          {p.isPrimary && (
                            <span
                              className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-300 dark:border-amber-800/60"
                              title="Primary Base Project"
                            >
                              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
                              Primary
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                            {p.projectRole.replace(/_/g, " ")}
                          </span>
                          {p.location && (
                            <span className="flex items-center gap-0.5 truncate">
                              <MapPin className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                              {p.location}
                            </span>
                          )}
                        </div>
                      </div>

                      <Link
                        href={`/projects/${p.id}`}
                        onClick={() => setIsOpen(false)}
                        className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 p-1 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors shrink-0"
                        title="Go to Project Dashboard"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    {/* Operational Task Clearance Badges */}
                    <div className="mt-2 flex flex-wrap gap-1">
                      <TaskBadge
                        label="MR"
                        title="Material Requests"
                        active={p.permissions.canMaterialRequests}
                      />
                      <TaskBadge
                        label="STV"
                        title="Material Transfers"
                        active={p.permissions.canMaterialTransfers}
                      />
                      <TaskBadge
                        label="PR"
                        title="Purchase Requisitions"
                        active={p.permissions.canPurchaseRequests}
                      />
                      <TaskBadge
                        label="EQ"
                        title="Equipment Deployment"
                        active={p.permissions.canEquipmentRequests}
                      />
                      <TaskBadge
                        label="QC"
                        title="Lab & Quality ASTM"
                        active={p.permissions.canQualityReports}
                      />
                      <TaskBadge
                        label="OF-028"
                        title="Daily Diary"
                        active={p.permissions.canSiteDiary}
                      />
                      <TaskBadge
                        label="MS-01"
                        title="Joint Measurements"
                        active={p.permissions.canMeasurements}
                      />
                      <TaskBadge
                        label="SC"
                        title="Subcontractor Supervision"
                        active={p.permissions.canSubcontractors}
                      />
                      <TaskBadge
                        label="FIN"
                        title="Budget & Cost Visibility"
                        active={p.permissions.canViewFinancials}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Controls */}
          <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between text-xs">
            <Link
              href="/projects"
              onClick={() => setIsOpen(false)}
              className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              Browse All Projects &rarr;
            </Link>

            {data.isUniversalAdmin && (
              <Link
                href="/settings/users"
                onClick={() => setIsOpen(false)}
                className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline transition-colors"
              >
                Manage Staff Assignments
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TaskBadge({
  label,
  title,
  active,
}: {
  label: string;
  title: string;
  active: boolean;
}) {
  return (
    <span
      className={`text-[9px] font-mono px-1.5 py-0.2 rounded border transition-colors ${
        active
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800/80 font-bold"
          : "bg-slate-50 text-slate-400 dark:bg-slate-900/40 dark:text-slate-600 border-slate-200 dark:border-slate-800 opacity-60 line-through"
      }`}
      title={`${title}: ${active ? "Granted" : "Restricted"}`}
    >
      {label}
    </span>
  );
}
