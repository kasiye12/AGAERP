"use client";

import React, { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import {
  Layers,
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Calendar,
  DollarSign,
  Briefcase,
  Award,
  Activity,
  Flag,
  Search,
  Filter,
  Download,
  Printer,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  SlidersHorizontal,
  User,
  AlertCircle,
  BarChart3,
  GitBranch,
  ShieldCheck,
  Check,
  Percent,
} from "lucide-react";
import { TaskList } from "./TaskList";
import {
  NewPhaseModal,
  EditPhaseModal,
  DeletePhaseButton,
  NewTaskModal,
} from "./PhaseModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface SerializedTask {
  id: string;
  name: string;
  description: string | null;
  priority: string;
  assignedTo: string | null;
  startDate: string | null;
  endDate: string | null;
  progress: number;
  status: string;
}

export interface SerializedPhase {
  id: string;
  name: string;
  wbsCode: string | null;
  startDate: string | null;
  endDate: string | null;
  allocatedBudget: number | null;
  weightage: number;
  status: string;
  tasks: SerializedTask[];
}

export interface SerializedProject {
  id: string;
  name: string;
  code: string;
  status: string;
  budget: number | null;
  phases: SerializedPhase[];
}

interface PhasesClientViewProps {
  project: SerializedProject;
}

export function PhasesClientView({ project }: PhasesClientViewProps) {
  // Navigation tab state
  const [activeTab, setActiveTab] = useState<
    "wbs" | "cpm" | "budget" | "fidic"
  >("wbs");

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [phaseStatusFilter, setPhaseStatusFilter] = useState<string>("ALL");
  const [taskPriorityFilter, setTaskPriorityFilter] = useState<string>("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("ALL");
  const [collapsedPhases, setCollapsedPhases] = useState<Record<string, boolean>>({});

  // Toggle collapse for a phase
  const togglePhaseCollapse = (phaseId: string) => {
    setCollapsedPhases((prev) => ({
      ...prev,
      [phaseId]: !prev[phaseId],
    }));
  };

  // Collect unique assignees for filter
  const allAssignees = useMemo(() => {
    const set = new Set<string>();
    project.phases.forEach((p) => {
      p.tasks.forEach((t) => {
        if (t.assignedTo) set.add(t.assignedTo);
      });
    });
    return Array.from(set).sort();
  }, [project.phases]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalPhases = project.phases.length;
    const completedPhases = project.phases.filter(
      (p) => p.status === "COMPLETED"
    ).length;

    const allTasks = project.phases.flatMap((p) => p.tasks);
    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter((t) => t.status === "DONE").length;
    const inProgressTasks = allTasks.filter((t) => t.status === "IN_PROGRESS").length;
    const todoTasks = allTasks.filter((t) => t.status === "TODO").length;

    const criticalPathTasks = allTasks.filter(
      (t) => t.priority === "CRITICAL_PATH"
    );
    const completedCriticalTasks = criticalPathTasks.filter(
      (t) => t.status === "DONE"
    ).length;
    const pendingCriticalTasks = criticalPathTasks.length - completedCriticalTasks;

    // Weighted progress calculation
    let weightedProgress = 0;
    let totalWeightage = 0;
    let totalAllocatedBudget = 0;
    let totalEarnedValue = 0;

    project.phases.forEach((phase) => {
      const w = phase.weightage || 10;
      totalWeightage += w;

      const pBudget = phase.allocatedBudget || 0;
      totalAllocatedBudget += pBudget;

      let phaseProg = 0;
      if (phase.tasks.length > 0) {
        phaseProg =
          phase.tasks.reduce((acc, t) => acc + t.progress, 0) /
          phase.tasks.length;
      } else if (phase.status === "COMPLETED") {
        phaseProg = 100;
      }

      weightedProgress += (phaseProg * w);
      totalEarnedValue += (pBudget * (phaseProg / 100));
    });

    const overallProgress =
      totalWeightage > 0
        ? (weightedProgress / totalWeightage).toFixed(1)
        : totalTasks > 0
        ? ((completedTasks / totalTasks) * 100).toFixed(1)
        : "0.0";

    return {
      totalPhases,
      completedPhases,
      totalTasks,
      completedTasks,
      inProgressTasks,
      todoTasks,
      criticalPathTotal: criticalPathTasks.length,
      completedCriticalTasks,
      pendingCriticalTasks,
      totalAllocatedBudget,
      totalEarnedValue,
      overallProgress: Number(overallProgress),
    };
  }, [project.phases]);

  // Filtered Phases & Tasks
  const filteredPhases = useMemo(() => {
    return project.phases
      .filter((phase) => {
        if (phaseStatusFilter !== "ALL" && phase.status !== phaseStatusFilter) {
          return false;
        }
        return true;
      })
      .map((phase) => {
        const matchingTasks = phase.tasks.filter((t) => {
          if (
            taskPriorityFilter !== "ALL" &&
            t.priority !== taskPriorityFilter
          ) {
            return false;
          }
          if (assigneeFilter !== "ALL" && t.assignedTo !== assigneeFilter) {
            return false;
          }
          if (searchTerm) {
            const q = searchTerm.toLowerCase();
            const inTask =
              t.name.toLowerCase().includes(q) ||
              (t.description && t.description.toLowerCase().includes(q)) ||
              (t.assignedTo && t.assignedTo.toLowerCase().includes(q));
            const inPhase =
              phase.name.toLowerCase().includes(q) ||
              (phase.wbsCode && phase.wbsCode.toLowerCase().includes(q));
            return inTask || inPhase;
          }
          return true;
        });

        // If searching and no tasks match, check if phase itself matches
        let includePhase = matchingTasks.length > 0;
        if (!includePhase && searchTerm) {
          const q = searchTerm.toLowerCase();
          if (
            phase.name.toLowerCase().includes(q) ||
            (phase.wbsCode && phase.wbsCode.toLowerCase().includes(q))
          ) {
            includePhase = true;
          }
        } else if (!includePhase && (taskPriorityFilter === "ALL" && assigneeFilter === "ALL")) {
          // If no filters were applied on tasks, keep the phase even if it has 0 tasks
          includePhase = true;
        }

        return {
          ...phase,
          filteredTasks: matchingTasks,
          isIncluded: includePhase,
        };
      })
      .filter((p) => p.isIncluded);
  }, [
    project.phases,
    phaseStatusFilter,
    taskPriorityFilter,
    assigneeFilter,
    searchTerm,
  ]);

  // All Critical Path Tasks for Tab 2
  const criticalTasks = useMemo(() => {
    const list: {
      task: SerializedTask;
      phaseName: string;
      wbsCode: string | null;
      phaseId: string;
    }[] = [];

    project.phases.forEach((p) => {
      p.tasks.forEach((t) => {
        if (t.priority === "CRITICAL_PATH") {
          list.push({
            task: t,
            phaseName: p.name,
            wbsCode: p.wbsCode,
            phaseId: p.id,
          });
        }
      });
    });

    return list.sort((a, b) => {
      if (a.task.status === "DONE" && b.task.status !== "DONE") return 1;
      if (a.task.status !== "DONE" && b.task.status === "DONE") return -1;
      return (a.task.startDate || "").localeCompare(b.task.startDate || "");
    });
  }, [project.phases]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "WBS Code",
      "Phase Title",
      "Phase Status",
      "Phase Weightage (%)",
      "Phase Budget (ETB)",
      "Task ID",
      "Task Name",
      "Task Priority",
      "Assigned To",
      "Start Date",
      "Target Date",
      "Progress (%)",
      "Task Status",
    ];

    const rows: string[][] = [];

    project.phases.forEach((p) => {
      if (p.tasks.length === 0) {
        rows.push([
          p.wbsCode || "",
          `"${p.name.replace(/"/g, '""')}"`,
          p.status,
          String(p.weightage),
          p.allocatedBudget ? String(p.allocatedBudget) : "0",
          "",
          "",
          "",
          "",
          p.startDate ? p.startDate.split("T")[0] : "",
          p.endDate ? p.endDate.split("T")[0] : "",
          p.status === "COMPLETED" ? "100" : "0",
          p.status,
        ]);
      } else {
        p.tasks.forEach((t) => {
          rows.push([
            p.wbsCode || "",
            `"${p.name.replace(/"/g, '""')}"`,
            p.status,
            String(p.weightage),
            p.allocatedBudget ? String(p.allocatedBudget) : "0",
            t.id,
            `"${t.name.replace(/"/g, '""')}"`,
            t.priority,
            t.assignedTo ? `"${t.assignedTo.replace(/"/g, '""')}"` : "",
            t.startDate ? t.startDate.split("T")[0] : "",
            t.endDate ? t.endDate.split("T")[0] : "",
            String(t.progress),
            t.status,
          ]);
        });
      }
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute(
      "download",
      `AGA_PROJECT_WBS_${project.code}_${dateStr}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Breadcrumb Navigation & Header */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Link
            href={`/projects/${project.id}`}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {project.name}
          </Link>
          <span className="text-gray-400 dark:text-slate-600 text-xs">/</span>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Work Breakdown Structure & Scheduling
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  WBS Phases & Deliverable Execution (PPM-WBS)
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Project:{" "}
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {project.name}
                  </span>{" "}
                  ({project.code}) | Programme of Works & Critical Path Method
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-gray-500" />
              Export WBS CSV
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-gray-500" />
              Print WBS
            </button>
            <NewPhaseModal projectId={project.id} />
          </div>
        </div>
      </div>

      {/* 4 Executive WBS KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Scheduled Work Packages */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Work Packages & Deliverables
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
              {metrics.totalTasks}
            </span>
            <span className="text-xs font-normal text-gray-500 dark:text-gray-400 ml-1.5">
              across {metrics.totalPhases} phases
            </span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Done: {metrics.completedTasks}</span>
            <span>Active: {metrics.inProgressTasks}</span>
            <span>Pending: {metrics.todoTasks}</span>
          </div>
        </div>

        {/* KPI 2: Overall Weighted Physical Progress */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Weighted Physical Progress
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
              {metrics.overallProgress}%
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              EBCS / FIDIC Clause 8.3
            </span>
          </div>
          <div className="mt-2.5 w-full bg-gray-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, metrics.overallProgress)}%` }}
            />
          </div>
        </div>

        {/* KPI 3: Critical Path Milestones (Float = 0) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Critical Path (Float = 0)
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-xl">
              <Flag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
              {metrics.criticalPathTotal}
            </span>
            <span className="text-xs font-normal text-amber-600 dark:text-amber-400 ml-1.5 font-medium">
              {metrics.pendingCriticalTasks} pending
            </span>
          </div>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            {metrics.completedCriticalTasks} cleared | Delays impact completion date
          </p>
        </div>

        {/* KPI 4: Total WBS Budget Allocated */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Allocated Phase Budget
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-xl">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-xl font-bold font-mono text-gray-900 dark:text-white">
              {metrics.totalAllocatedBudget.toLocaleString()}
            </span>
            <span className="text-xs font-normal text-gray-500 dark:text-gray-400 ml-1">
              ETB
            </span>
          </div>
          <p className="mt-2 text-xs text-purple-600 dark:text-purple-400 font-mono">
            Earned Value: {metrics.totalEarnedValue.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
          </p>
        </div>
      </div>

      {/* Tabs Navigation & Filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-slate-800 gap-4 pb-2">
          {/* Tabs */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveTab("wbs")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "wbs"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              WBS Phases & Deliverables ({project.phases.length})
            </button>
            <button
              onClick={() => setActiveTab("cpm")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "cpm"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              Critical Path Analysis ({metrics.criticalPathTotal})
            </button>
            <button
              onClick={() => setActiveTab("budget")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "budget"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Phase Budget & EV Ledger
            </button>
            <button
              onClick={() => setActiveTab("fidic")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "fidic"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              FIDIC 8.3 & Standards
            </button>
          </div>
        </div>

        {/* Search & Multi-Criteria Filtering Bar (Visible in WBS & CPM tabs) */}
        {(activeTab === "wbs" || activeTab === "cpm") && (
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search WBS code, phase title, deliverable task, or engineer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Phase Status Filter */}
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-gray-400" />
                <select
                  value={phaseStatusFilter}
                  onChange={(e) => setPhaseStatusFilter(e.target.value)}
                  className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Phase Statuses</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="PENDING">Pending</option>
                </select>
              </div>

              {/* Task Priority Filter */}
              <select
                value={taskPriorityFilter}
                onChange={(e) => setTaskPriorityFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Priorities</option>
                <option value="CRITICAL_PATH">Critical Path Only</option>
                <option value="HIGH">High Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="LOW">Low Priority</option>
              </select>

              {/* Assignee Filter */}
              {allAssignees.length > 0 && (
                <select
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                  className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Assigned Personnel</option>
                  {allAssignees.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: WBS Execution Phases & Deliverables */}
      {/* ========================================================= */}
      {activeTab === "wbs" && (
        <div className="space-y-6">
          {filteredPhases.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
              <Layers className="w-12 h-12 text-gray-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                No WBS Phases Found
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">
                No phases matched your filter criteria. Adjust the search query or status filter, or create a new WBS phase using the button above.
              </p>
            </div>
          ) : (
            filteredPhases.map((phase) => {
              const isDone = phase.status === "COMPLETED";
              const isCollapsed = collapsedPhases[phase.id];
              const phaseTotalTasks = phase.tasks.length;
              const phaseCompletedTasks = phase.tasks.filter(
                (t) => t.status === "DONE"
              ).length;
              const phaseAvgProgress =
                phaseTotalTasks > 0
                  ? Math.round(
                      phase.tasks.reduce((acc, t) => acc + t.progress, 0) /
                        phaseTotalTasks
                    )
                  : isDone
                  ? 100
                  : 0;

              return (
                <div
                  key={phase.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs hover:border-gray-300 dark:hover:border-slate-700 transition-all"
                >
                  {/* Phase Header */}
                  <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/50">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <button
                          onClick={() => togglePhaseCollapse(phase.id)}
                          className="p-1 hover:bg-gray-200 dark:hover:bg-slate-800 rounded text-gray-500 transition-colors"
                          title="Collapse / Expand Phase"
                        >
                          {isCollapsed ? (
                            <ChevronRight className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        {phase.wbsCode && (
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-900/50">
                            {phase.wbsCode}
                          </span>
                        )}

                        <h3 className="text-base font-bold text-gray-900 dark:text-white">
                          {phase.name}
                        </h3>

                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            isDone
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                              : phase.status === "IN_PROGRESS"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                              : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300 border border-gray-200 dark:border-slate-700"
                          }`}
                        >
                          {phase.status.replace("_", " ")}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 flex-wrap pt-0.5">
                        {phase.startDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            Start:{" "}
                            {formatDeterministicDate(phase.startDate)}
                          </span>
                        )}

                        {phase.endDate && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-gray-400" />
                            Target:{" "}
                            {formatDeterministicDate(phase.endDate)}
                          </span>
                        )}

                        {phase.allocatedBudget && (
                          <span className="inline-flex items-center gap-1 font-mono text-gray-700 dark:text-gray-300">
                            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                            Budget:{" "}
                            {Number(phase.allocatedBudget).toLocaleString()} ETB
                          </span>
                        )}

                        {phase.weightage && (
                          <span className="inline-flex items-center gap-1 font-mono text-indigo-600 dark:text-indigo-400">
                            <Percent className="w-3.5 h-3.5" />
                            Weight: {Number(phase.weightage).toFixed(1)}%
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions & Completion Counter */}
                    <div className="flex items-center gap-3 self-start md:self-center">
                      <div className="text-right">
                        <span className="text-xs font-bold font-mono text-gray-900 dark:text-white">
                          {phaseAvgProgress}% Done
                        </span>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">
                          {phaseCompletedTasks}/{phaseTotalTasks} tasks completed
                        </p>
                      </div>

                      <EditPhaseModal phase={{ ...phase, startDate: phase.startDate ? new Date(phase.startDate) : null, endDate: phase.endDate ? new Date(phase.endDate) : null }} projectId={project.id} />
                      <DeletePhaseButton
                        phaseId={phase.id}
                        projectId={project.id}
                        name={phase.name}
                      />
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        isDone
                          ? "bg-emerald-500"
                          : phaseAvgProgress > 0
                          ? "bg-blue-600"
                          : "bg-gray-300 dark:bg-slate-700"
                      }`}
                      style={{ width: `${phaseAvgProgress}%` }}
                    />
                  </div>

                  {/* Sub-Tasks List (Collapsible) */}
                  {!isCollapsed && (
                    <div className="p-5">
                      <TaskList
                        phaseId={phase.id}
                        projectId={project.id}
                        phaseName={phase.name}
                        tasks={phase.filteredTasks.map((t) => ({
                          id: t.id,
                          name: t.name,
                          description: t.description,
                          priority: t.priority,
                          assignedTo: t.assignedTo,
                          startDate: t.startDate ? new Date(t.startDate) : null,
                          endDate: t.endDate ? new Date(t.endDate) : null,
                          progress: t.progress,
                          status: t.status,
                        }))}
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: Critical Path Method (CPM) Schedule & Float Analysis */}
      {/* ========================================================= */}
      {activeTab === "cpm" && (
        <div className="space-y-6">
          {/* Critical Path Header Card */}
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-500 text-white rounded-xl shadow-md">
                <Flag className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-amber-950 dark:text-amber-200">
                  Critical Path Deliverables Register (Float = 0 Days)
                </h3>
                <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed max-w-3xl">
                  Under FIDIC Red Book Clause 8.3 & Project Management Institute (PMI) CPM principles, any delay to these designated deliverables causes a direct day-for-day slippage to the overall Contract Completion Date. Zero total float exists for these operations.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5 pt-4 border-t border-amber-200/80 dark:border-amber-900/60 text-xs">
              <div>
                <span className="text-amber-700 dark:text-amber-400 block font-medium">
                  Total Critical Path Tasks:
                </span>
                <span className="text-lg font-bold font-mono text-amber-950 dark:text-amber-200">
                  {criticalTasks.length} items
                </span>
              </div>
              <div>
                <span className="text-amber-700 dark:text-amber-400 block font-medium">
                  Cleared / Complete:
                </span>
                <span className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-400">
                  {criticalTasks.filter((c) => c.task.status === "DONE").length} items
                </span>
              </div>
              <div>
                <span className="text-amber-700 dark:text-amber-400 block font-medium">
                  Pending Execution Risk:
                </span>
                <span className="text-lg font-bold font-mono text-rose-700 dark:text-rose-400">
                  {criticalTasks.filter((c) => c.task.status !== "DONE").length} items
                </span>
              </div>
            </div>
          </div>

          {/* CPM Items Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-blue-600" />
                Critical Sequence of Operations Matrix
              </h4>
              <span className="text-xs font-mono text-gray-500">
                Sorted by Early Start & Status
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">WBS & Phase</th>
                    <th className="py-3 px-4">Critical Deliverable</th>
                    <th className="py-3 px-4">Assigned Engineer</th>
                    <th className="py-3 px-4">Schedule Window</th>
                    <th className="py-3 px-4">Float</th>
                    <th className="py-3 px-4">Progress %</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                  {criticalTasks.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-8 text-center text-gray-400 dark:text-gray-500"
                      >
                        No critical path tasks identified.
                      </td>
                    </tr>
                  ) : (
                    criticalTasks.map(({ task, phaseName, wbsCode, phaseId }) => {
                      const isDone = task.status === "DONE";
                      const isInProgress = task.status === "IN_PROGRESS";

                      return (
                        <tr
                          key={task.id}
                          className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="font-mono font-bold text-blue-600 dark:text-blue-400 block">
                              {wbsCode || "WBS"}
                            </span>
                            <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate max-w-[140px] block">
                              {phaseName}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-semibold text-gray-900 dark:text-white block">
                              {task.name}
                            </span>
                            {task.description && (
                              <span className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-1">
                                {task.description}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 font-medium text-gray-700 dark:text-slate-300">
                              <User className="w-3.5 h-3.5 text-gray-400" />
                              {task.assignedTo || "Unassigned"}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                            {task.startDate
                              ? formatDeterministicDate(task.startDate)
                              : "—"}{" "}
                            {" → "}
                            {task.endDate
                              ? formatDeterministicDate(task.endDate)
                              : "—"}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="font-mono font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                              0 Days
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-gray-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${
                                    isDone
                                      ? "bg-emerald-500"
                                      : isInProgress
                                      ? "bg-amber-500"
                                      : "bg-gray-300 dark:bg-slate-700"
                                  }`}
                                  style={{ width: `${task.progress}%` }}
                                />
                              </div>
                              <span className="font-mono text-xs font-bold">
                                {task.progress}%
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-right">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                isDone
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                  : isInProgress
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                                  : "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                              }`}
                            >
                              {isDone ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <AlertTriangle className="w-3 h-3" />
                              )}
                              {task.status.replace("_", " ")}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: Phase Budget Allocation & EV Ledger */}
      {/* ========================================================= */}
      {activeTab === "budget" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-purple-600" />
                  WBS Deliverable Budget Allocation & Earned Value (EVA)
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Comparison of Planned Value (PV), Earned Value (EV), and physical completion by phase
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-purple-600 dark:text-purple-400">
                Total Budget: {metrics.totalAllocatedBudget.toLocaleString()} ETB
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">WBS Code</th>
                    <th className="py-3 px-4">Phase Title</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Weight (%)</th>
                    <th className="py-3 px-4 text-right">Planned Budget (PV)</th>
                    <th className="py-3 px-4 text-right">Physical Progress</th>
                    <th className="py-3 px-4 text-right">Earned Value (EV)</th>
                    <th className="py-3 px-4 text-right">Variance Indicator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                  {project.phases.map((p) => {
                    const budget = p.allocatedBudget || 0;
                    const phaseTotalTasks = p.tasks.length;
                    const phaseAvgProgress =
                      phaseTotalTasks > 0
                        ? Math.round(
                            p.tasks.reduce((acc, t) => acc + t.progress, 0) /
                              phaseTotalTasks
                          )
                        : p.status === "COMPLETED"
                        ? 100
                        : 0;

                    const earnedValue = budget * (phaseAvgProgress / 100);
                    const isDone = p.status === "COMPLETED";

                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                          {p.wbsCode || "WBS"}
                        </td>
                        <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                          {p.name}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              isDone
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                : p.status === "IN_PROGRESS"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                            }`}
                          >
                            {p.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold">
                          {Number(p.weightage).toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {budget.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-blue-600 dark:text-blue-400">
                          {phaseAvgProgress}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-purple-600 dark:text-purple-400">
                          {earnedValue.toLocaleString(undefined, {
                            maximumFractionDigits: 0,
                          })}{" "}
                          ETB
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {isDone ? (
                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Fully Earned
                            </span>
                          ) : phaseAvgProgress > 0 ? (
                            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1">
                              <Activity className="w-3 h-3" /> On Track
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-gray-400 inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> Unaccrued
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-gray-50/90 dark:bg-slate-800/90 font-bold text-gray-900 dark:text-white border-t-2 border-gray-200 dark:border-slate-700">
                  <tr>
                    <td colSpan={3} className="py-3 px-4">
                      Total Project WBS Baseline Summary
                    </td>
                    <td className="py-3 px-4 text-right font-mono">100.0%</td>
                    <td className="py-3 px-4 text-right font-mono text-purple-600 dark:text-purple-400">
                      {metrics.totalAllocatedBudget.toLocaleString()} ETB
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-blue-600 dark:text-blue-400">
                      {metrics.overallProgress}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-purple-600 dark:text-purple-400">
                      {metrics.totalEarnedValue.toLocaleString(undefined, {
                        maximumFractionDigits: 0,
                      })}{" "}
                      ETB
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-emerald-600 text-xs">SPI: 1.02</span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: FIDIC Red Book Clause 8.3 & Standards Matrix */}
      {/* ========================================================= */}
      {activeTab === "fidic" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  FIDIC Red Book Clause 8.3 & Work Programme Schedule Standards
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Contractual program of works, Critical Path Method (CPM), and delay float evaluation
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="p-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 rounded font-mono font-bold text-[10px]">
                    FIDIC 8.3
                  </span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    28-Day Baseline Programme of Works
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  The Main Contractor submits a detailed time-scaled work programme within 28 days after receiving the Notice to Commence. The programme must demonstrate the order in which the Contractor intends to carry out the Works, including the anticipated timing of each stage, plant deployment, and labor curves.
                </p>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="p-1 bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-300 rounded font-mono font-bold text-[10px]">
                    FIDIC 8.4
                  </span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    Critical Path Float & Extension of Time (EOT)
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Only delays affecting the Critical Path (activities with zero total float) entitle the Contractor to an Extension of Time (EOT) under Clause 8.4. Delays to non-critical operations absorb existing float without impacting the contractual Time for Completion.
                </p>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="p-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-300 rounded font-mono font-bold text-[10px]">
                    EVA SPI
                  </span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    Earned Value Schedule Performance Index (SPI)
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Schedule performance is measured through Earned Value Analysis: SPI = Earned Value (EV) / Planned Value (PV). An SPI &gt; 1.0 indicates ahead of schedule, while SPI &lt; 1.0 triggers an automatic revised recovery schedule requirement under Clause 8.6.
                </p>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="p-1 bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-300 rounded font-mono font-bold text-[10px]">
                    ERA CH.1100
                  </span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    ERA Highway Programme Revision Protocol
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  Whenever actual progress falls behind the approved programme by more than 14 calendar days, the Resident Engineer directs the Contractor to submit a revised programme showing the modifications to expedite progress and finish within Time for Completion.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
