"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  createProject,
  updateProject,
  updateProjectStatus,
  deleteProject,
  assignProjectUser,
  assignProjectTeamMember,
  removeProjectTeamMember,
} from "./actions";
import { PROJECT_ROLES, TASK_PERMISSION_DEFS } from "@/lib/projectAccess";
import {
  Plus,
  Briefcase,
  X,
  AlertTriangle,
  Calendar,
  DollarSign,
  MapPin,
  User,
  Trash2,
  Edit,
  Eye,
  ExternalLink,
  CheckCircle2,
  Clock,
  PauseCircle,
  UserCheck,
  Search,
  Star,
  Users,
  Check,
  ShieldCheck,
  Printer,
} from "lucide-react";

interface ManagerSummary {
  id: string;
  firstName: string;
  lastName: string;
}

interface ProjectData {
  id: string;
  code: string;
  name: string;
  description: string | null;
  location: string | null;
  status: string;
  budget: number | any;
  startDate: string | Date | null;
  endDate: string | Date | null;
  managerId: string | null;
}

export function NewProjectModal({ managers }: { managers: ManagerSummary[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createProject(formData);
      if (res.success) {
        setIsOpen(false);
        if (res.projectId) {
          router.push(`/projects/${res.projectId}`);
        } else {
          router.refresh();
        }
      } else {
        setError(res.message || "Failed to create project.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors"
      >
        <Plus className="-ml-0.5 mr-1.5 h-3.5 w-3.5" />
        New Project
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Register New Construction Project
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Enterprise Construction Portfolio Master Record
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Project Code *
                  </label>
                  <input
                    type="text"
                    name="code"
                    required
                    placeholder="e.g. PRJ-2026-04"
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Project Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. Modjo-Hawassa Highway Interchange Lot 3"
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Project Site / Location
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      name="location"
                      placeholder="e.g. Oromia Region, Modjo"
                      className="w-full pl-8 pr-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Project Status
                  </label>
                  <select
                    name="status"
                    defaultValue="PLANNING"
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="PLANNING">Planning & Mobilization</option>
                    <option value="ACTIVE">Active Construction</option>
                    <option value="ON_HOLD">Suspended / On Hold</option>
                    <option value="COMPLETED">Substantially Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Allocated Budget (ETB)
                  </label>
                  <div className="relative">
                    <DollarSign className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="number"
                      step="0.01"
                      name="budget"
                      placeholder="e.g. 75000000.00"
                      className="w-full pl-8 pr-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Assigned Project Manager
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <select
                      name="managerId"
                      className="w-full pl-8 pr-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Select Project Manager --</option>
                      {managers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.firstName} {m.lastName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Commencement Date
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Target Completion Date
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Scope Summary & Contract Narrative
                </label>
                <textarea
                  name="description"
                  rows={2}
                  placeholder="Detailed engineering scope, client employer requirements, and structural specifications..."
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Creating..." : "Save & Register Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditProjectModal({
  project,
  managers,
  variant = "button",
}: {
  project: ProjectData;
  managers: ManagerSummary[];
  variant?: "button" | "icon";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateProject(project.id, formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update project.");
      }
    });
  };

  const startDateFormatted = project.startDate
    ? new Date(project.startDate).toISOString().split("T")[0]
    : "";
  const endDateFormatted = project.endDate
    ? new Date(project.endDate).toISOString().split("T")[0]
    : "";

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title={`Edit ${project.code}`}
          className="p-1.5 text-gray-500 hover:text-blue-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Edit className="w-4 h-4" />
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 shadow-2xs transition-colors"
        >
          <Edit className="w-3.5 h-3.5 mr-1 text-gray-500" />
          Edit Project
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Project: {project.code}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Update scope, schedule dates, and assigned leadership
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Project Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={project.name}
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Location / Site
                  </label>
                  <input
                    type="text"
                    name="location"
                    defaultValue={project.location || ""}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    name="status"
                    defaultValue={project.status}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    <option value="PLANNING">Planning & Mobilization</option>
                    <option value="ACTIVE">Active Construction</option>
                    <option value="ON_HOLD">Suspended / On Hold</option>
                    <option value="COMPLETED">Substantially Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Allocated Budget (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="budget"
                    defaultValue={project.budget ? Number(project.budget) : ""}
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Project Manager
                  </label>
                  <select
                    name="managerId"
                    defaultValue={project.managerId || ""}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- Unassigned --</option>
                    {managers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.firstName} {m.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Commencement Date
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    defaultValue={startDateFormatted}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Completion Date
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    defaultValue={endDateFormatted}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Scope & Narrative Description
                </label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={project.description || ""}
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Saving..." : "Update Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ProjectStatusButton({
  projectId,
  currentStatus,
}: {
  projectId: string;
  currentStatus: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleStatusChange = (newStatus: string) => {
    if (newStatus === currentStatus) return;
    startTransition(async () => {
      await updateProjectStatus(projectId, newStatus);
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800";
      case "COMPLETED":
        return "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800";
      case "ON_HOLD":
        return "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800";
      default:
        return "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800";
    }
  };

  return (
    <div className="inline-flex items-center">
      <select
        value={currentStatus}
        disabled={isPending}
        onChange={(e) => handleStatusChange(e.target.value)}
        className={`px-2.5 py-1 text-xs font-semibold rounded-full border cursor-pointer focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-all ${getStatusColor(
          currentStatus
        )}`}
      >
        <option value="PLANNING">Planning</option>
        <option value="ACTIVE">Active Construction</option>
        <option value="ON_HOLD">Suspended / On Hold</option>
        <option value="COMPLETED">Completed</option>
      </select>
    </div>
  );
}

export function DeleteProjectButton({
  projectId,
  projectCode,
  disabled,
  variant = "icon",
}: {
  projectId: string;
  projectCode: string;
  disabled: boolean;
  variant?: "icon" | "button";
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleDelete = () => {
    if (
      !confirm(
        `Are you sure you want to delete project ${projectCode}? This action cannot be undone.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await deleteProject(projectId);
      if (res.success) {
        router.push("/projects");
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  return variant === "button" ? (
    <button
      type="button"
      onClick={handleDelete}
      disabled={disabled || isPending}
      title={
        disabled
          ? "Cannot delete project with active contracts or subcontractors"
          : `Delete Project ${projectCode}`
      }
      className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <Trash2 className="w-3.5 h-3.5 mr-1" />
      Delete
    </button>
  ) : (
    <button
      type="button"
      onClick={handleDelete}
      disabled={disabled || isPending}
      title={
        disabled
          ? "Cannot delete project with active contracts or subcontractors"
          : "Delete Project"
      }
      className="p-1.5 text-gray-400 hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}

export function ViewProjectModal({
  project,
  variant = "icon",
}: {
  project: any;
  variant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title={`View Details: ${project.code}`}
          className="p-1.5 text-gray-500 hover:text-indigo-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Eye className="w-4 h-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 shadow-2xs transition-colors"
        >
          <Eye className="w-3.5 h-3.5 mr-1 text-gray-500" />
          View
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl text-indigo-600 dark:text-indigo-400">
                  <Briefcase className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                      {project.code}
                    </span>
                    <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                      {project.region || "Ethiopia"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {project.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                    {project.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {project.description && (
              <div className="mt-4 p-3.5 bg-gray-50 dark:bg-slate-800/60 rounded-xl text-xs text-gray-700 dark:text-gray-300 leading-relaxed border border-gray-100 dark:border-slate-800">
                <span className="font-semibold text-gray-900 dark:text-white block mb-1">
                  Scope of Works & Operational Summary:
                </span>
                {project.description}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 mt-4">
              <div className="p-3 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Site Location</span>
                <span className="text-xs font-semibold text-gray-900 dark:text-white flex items-center gap-1.5 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="truncate">{project.location || "Unspecified Site"}</span>
                </span>
              </div>
              <div className="p-3 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Project Manager</span>
                <span className="text-xs font-semibold text-gray-900 dark:text-white flex items-center gap-1.5 mt-1">
                  <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="truncate">
                    {project.manager ? `${project.manager.firstName} ${project.manager.lastName}` : "Unassigned"}
                  </span>
                </span>
              </div>
              <div className="p-3 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Contract Budget</span>
                <span className="text-xs font-mono font-bold text-gray-900 dark:text-white flex items-center gap-1.5 mt-1">
                  <DollarSign className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  {project.budget ? Number(project.budget).toLocaleString() + " ETB" : "0.00 ETB"}
                </span>
              </div>
              <div className="p-3 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Commencement</span>
                <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5 mt-1">
                  <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  {project.startDate ? new Date(project.startDate).toLocaleDateString() : "Pending"}
                </span>
              </div>
              <div className="p-3 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Target Completion</span>
                <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5 mt-1">
                  <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  {project.endDate ? new Date(project.endDate).toLocaleDateString() : "Open"}
                </span>
              </div>
              <div className="p-3 bg-gray-50/70 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Progress</span>
                <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1.5 mt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  {typeof project.progressPercent === "number" ? project.progressPercent.toFixed(0) + "%" : "0%"}
                </span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <Link
                href={`/projects/${project.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
              >
                <span>360° Control Hub</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3.5 py-2 border border-gray-300 dark:border-slate-700 rounded-xl text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function AssignProjectUserModal({
  projectId,
  projectCode,
  projectName,
  currentManagerId,
  managers,
  size = "md",
}: {
  projectId: string;
  projectCode: string;
  projectName: string;
  currentManagerId: string | null;
  managers: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string | null;
    jobTitle?: string | null;
    roleName?: string | null;
  }[];
  size?: "sm" | "md";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>(
    currentManagerId || ""
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const currentManager = managers.find((m) => m.id === currentManagerId);

  const filteredManagers = managers.filter((m) => {
    const q = searchQuery.toLowerCase();
    const fullName = `${m.firstName} ${m.lastName}`.toLowerCase();
    const title = (m.jobTitle || "").toLowerCase();
    const email = (m.email || "").toLowerCase();
    const role = (m.roleName || "").toLowerCase();
    return (
      fullName.includes(q) ||
      title.includes(q) ||
      email.includes(q) ||
      role.includes(q)
    );
  });

  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedUserId(currentManagerId || "");
    setError(null);
    setSearchQuery("");
    setIsOpen(true);
  };

  const handleAssign = () => {
    setError(null);
    startTransition(async () => {
      const res = await assignProjectUser(
        projectId,
        selectedUserId ? selectedUserId : null
      );
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to assign user to project.");
      }
    });
  };

  return (
    <>
      {currentManager ? (
        <button
          type="button"
          onClick={handleOpen}
          title={`Click to reassign manager for ${projectCode}`}
          className={`group inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-300 dark:hover:border-blue-700 transition-all cursor-pointer shadow-2xs ${
            size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
          }`}
        >
          <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[130px]">
            {currentManager.firstName} {currentManager.lastName}
          </span>
          <Edit className="w-3 h-3 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors shrink-0" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleOpen}
          title={`Assign a responsible manager to ${projectCode}`}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-dashed border-amber-300 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/60 text-amber-700 dark:text-amber-400 font-semibold transition-all cursor-pointer shadow-2xs ${
            size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
          }`}
        >
          <User className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>+ Assign User</span>
        </button>
      )}

      {isOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Assign Project Manager / Lead
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {projectCode}
                    </span>{" "}
                    • {projectName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search staff by name, title, or role..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* List of Managers / Users */}
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
              {/* Unassigned Option */}
              <div
                onClick={() => setSelectedUserId("")}
                className={`flex items-center justify-between p-3 cursor-pointer transition-colors ${
                  selectedUserId === ""
                    ? "bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200"
                    : "hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300"
                }`}
              >
                <div className="flex items-center gap-2.5 pointer-events-none">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 font-bold text-xs">
                    —
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Unassigned / None
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Clear current project manager assignment
                    </div>
                  </div>
                </div>
                <input
                  type="radio"
                  name="assignedUserRadio"
                  checked={selectedUserId === ""}
                  readOnly
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 pointer-events-none"
                />
              </div>

              {/* Staff List */}
              {filteredManagers.map((m) => {
                const isSelected = selectedUserId === m.id;
                const isCurrent = currentManagerId === m.id;

                return (
                  <div
                    key={m.id}
                    onClick={() => setSelectedUserId(m.id)}
                    className={`flex items-center justify-between p-3 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-blue-50/70 dark:bg-blue-950/40"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pointer-events-none">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                        {m.firstName.charAt(0)}
                        {m.lastName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                          <span>
                            {m.firstName} {m.lastName}
                          </span>
                          {isCurrent && (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              Current
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2 truncate mt-0.5">
                          <span>{m.jobTitle || m.roleName || "Staff Member"}</span>
                          {m.email && (
                            <>
                              <span>•</span>
                              <span className="truncate">{m.email}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="assignedUserRadio"
                      checked={isSelected}
                      readOnly
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 shrink-0 ml-3 pointer-events-none"
                    />
                  </div>
                );
              })}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isPending}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAssign}
                disabled={isPending}
                className="px-4 py-2 text-xs font-bold rounded-xl text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                {isPending ? (
                  <>
                    <Clock className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirm Assignment</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export interface ProjectTeamAssignmentItem {
  id: string;
  userId: string;
  projectRole: string;
  isPrimary: boolean;
  canMaterialRequests: boolean;
  canMaterialTransfers: boolean;
  canPurchaseRequests: boolean;
  canEquipmentRequests: boolean;
  canQualityReports: boolean;
  canSiteDiary: boolean;
  canMeasurements: boolean;
  canSubcontractors: boolean;
  canViewFinancials: boolean;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    username?: string | null;
    email?: string | null;
    phone?: string | null;
    jobTitle?: string | null;
    role?: { name: string } | null;
  };
}

export function ProjectTeamRosterModal({
  projectId,
  projectCode,
  projectName,
  assignments,
  allUsers,
}: {
  projectId: string;
  projectCode: string;
  projectName: string;
  assignments: ProjectTeamAssignmentItem[];
  allUsers: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email?: string | null;
    jobTitle?: string | null;
    roleName?: string | null;
  }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"roster" | "assign">("roster");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const router = useRouter();

  // Form state for adding/editing a team member
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<string>("OFFICE_ENGINEER");
  const [isPrimary, setIsPrimary] = useState<boolean>(false);
  const [tasks, setTasks] = useState({
    canMaterialRequests: true,
    canMaterialTransfers: false,
    canPurchaseRequests: true,
    canEquipmentRequests: false,
    canQualityReports: false,
    canSiteDiary: false,
    canMeasurements: false,
    canSubcontractors: false,
    canViewFinancials: false,
  });

  const handleApplyPreset = (preset: "coordinator" | "engineer" | "storekeeper" | "procurement" | "full") => {
    switch (preset) {
      case "coordinator":
        setSelectedRole("OFFICE_ENGINEER");
        setTasks({
          canMaterialRequests: true,
          canMaterialTransfers: true,
          canPurchaseRequests: true,
          canEquipmentRequests: true,
          canQualityReports: true,
          canSiteDiary: true,
          canMeasurements: true,
          canSubcontractors: true,
          canViewFinancials: true,
        });
        break;
      case "engineer":
        setSelectedRole("SITE_ENGINEER");
        setTasks({
          canMaterialRequests: true,
          canMaterialTransfers: false,
          canPurchaseRequests: false,
          canEquipmentRequests: true,
          canQualityReports: true,
          canSiteDiary: true,
          canMeasurements: true,
          canSubcontractors: true,
          canViewFinancials: false,
        });
        break;
      case "storekeeper":
        setSelectedRole("STOREKEEPER");
        setTasks({
          canMaterialRequests: true,
          canMaterialTransfers: true,
          canPurchaseRequests: false,
          canEquipmentRequests: false,
          canQualityReports: false,
          canSiteDiary: false,
          canMeasurements: false,
          canSubcontractors: false,
          canViewFinancials: false,
        });
        break;
      case "procurement":
        setSelectedRole("PROCUREMENT_OFFICER");
        setTasks({
          canMaterialRequests: false,
          canMaterialTransfers: false,
          canPurchaseRequests: true,
          canEquipmentRequests: false,
          canQualityReports: false,
          canSiteDiary: false,
          canMeasurements: false,
          canSubcontractors: false,
          canViewFinancials: true,
        });
        break;
      case "full":
        setSelectedRole("PROJECT_MANAGER");
        setTasks({
          canMaterialRequests: true,
          canMaterialTransfers: true,
          canPurchaseRequests: true,
          canEquipmentRequests: true,
          canQualityReports: true,
          canSiteDiary: true,
          canMeasurements: true,
          canSubcontractors: true,
          canViewFinancials: true,
        });
        break;
    }
  };

  const handleSaveMember = () => {
    if (!selectedUserId) {
      setError("Please select a staff member to assign.");
      return;
    }
    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await assignProjectTeamMember(projectId, selectedUserId, {
        projectRole: selectedRole,
        isPrimary,
        ...tasks,
      });

      if (res.success) {
        setSuccessMsg(res.message || "Team member assignment saved successfully.");
        setSelectedUserId("");
        setActiveTab("roster");
        router.refresh();
      } else {
        setError(res.message || "Failed to assign team member.");
      }
    });
  };

  const handleRemoveMember = (userId: string, name: string) => {
    if (!confirm(`Are you sure you want to remove ${name} from ${projectCode}?`)) return;
    setError(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await removeProjectTeamMember(projectId, userId);
      if (res.success) {
        setSuccessMsg(res.message || "Team member assignment removed.");
        router.refresh();
      } else {
        setError(res.message || "Failed to remove assignment.");
      }
    });
  };

  const roleLabel = (val: string) => {
    return PROJECT_ROLES.find((r) => r.value === val)?.label || val.replace(/_/g, " ");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          setError(null);
          setSuccessMsg(null);
        }}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-all cursor-pointer shadow-2xs"
      >
        <Users className="w-3.5 h-3.5" />
        <span>Manage Team &amp; Task Roles</span>
        <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-blue-200 dark:bg-blue-900 text-blue-900 dark:text-blue-100 font-mono">
          {assignments.length}
        </span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-850">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Project Personnel &amp; Operational Roles
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {projectCode} — {projectName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 px-5 pt-3 gap-4 bg-slate-50/30 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setActiveTab("roster")}
                className={`pb-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
                  activeTab === "roster"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Assigned Staff Roster ({assignments.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("assign")}
                className={`pb-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
                  activeTab === "assign"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400"
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Assign Staff Member &amp; Permissions</span>
              </button>
            </div>

            {/* Alerts */}
            {error && (
              <div className="mx-5 mt-4 p-3 bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {successMsg && (
              <div className="mx-5 mt-4 p-3 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {activeTab === "roster" ? (
                <div className="space-y-3">
                  {assignments.length === 0 ? (
                    <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                      No staff members assigned to this project yet. Click &quot;Assign Staff Member&quot; to assign Head Office coordinators or site engineers.
                    </div>
                  ) : (
                    assignments.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                              {item.user.firstName.charAt(0)}
                              {item.user.lastName.charAt(0)}
                            </div>
                            <div>
                              <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <span>{item.user.firstName} {item.user.lastName}</span>
                                {item.isPrimary && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                    <Star className="w-2.5 h-2.5 fill-current" /> Primary Lead
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                                <span className="font-medium text-blue-600 dark:text-blue-400">
                                  {roleLabel(item.projectRole)}
                                </span>
                                {item.user.email && (
                                  <>
                                    <span>•</span>
                                    <span>{item.user.email}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveMember(item.userId, `${item.user.firstName} ${item.user.lastName}`)}
                            disabled={isPending}
                            className="self-end sm:self-center p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors text-xs flex items-center gap-1 font-semibold"
                            title="Remove assignment from this project"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Remove</span>
                          </button>
                        </div>

                        {/* Task badges */}
                        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-wrap gap-1.5">
                          {TASK_PERMISSION_DEFS.map((t) => {
                            const hasTask = Boolean(item[t.field]);
                            return (
                              <span
                                key={t.key}
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 ${
                                  hasTask
                                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50"
                                    : "bg-slate-100 text-slate-400 border border-transparent dark:bg-slate-800 dark:text-slate-500 line-through opacity-60"
                                }`}
                              >
                                {hasTask && <Check className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />}
                                <span>{t.label}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                /* Assign New Member Form */
                <div className="space-y-4">
                  {/* Select User */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Select Staff Member *
                    </label>
                    <select
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Choose Employee --</option>
                      {allUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.firstName} {u.lastName} ({u.jobTitle || u.roleName || "Staff"}) — {u.email}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Select Role */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Project Role / Duty
                      </label>
                      <select
                        value={selectedRole}
                        onChange={(e) => setSelectedRole(e.target.value)}
                        className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      >
                        {PROJECT_ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center pt-6">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={isPrimary}
                          onChange={(e) => setIsPrimary(e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                        />
                        <span>Designate as Primary Project Lead / PM</span>
                      </label>
                    </div>
                  </div>

                  {/* Role Presets */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Quick Operational Responsibility Presets
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleApplyPreset("coordinator")}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900"
                      >
                        Head Office Coordinator
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyPreset("engineer")}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900"
                      >
                        Site Resident Engineer
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyPreset("storekeeper")}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900"
                      >
                        Storekeeper &amp; Materials
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyPreset("procurement")}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900"
                      >
                        Procurement Officer
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyPreset("full")}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-900"
                      >
                        Full Project Manager
                      </button>
                    </div>
                  </div>

                  {/* Task Permissions Grid */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Granular Operational Task Responsibilities
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {TASK_PERMISSION_DEFS.map((t) => {
                        const checked = Boolean(tasks[t.field]);
                        return (
                          <label
                            key={t.key}
                            className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                              checked
                                ? "bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/60"
                                : "bg-slate-50/40 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setTasks((prev) => ({
                                  ...prev,
                                  [t.field]: e.target.checked,
                                }))
                              }
                              className="mt-0.5 w-4 h-4 text-blue-600 rounded focus:ring-blue-500 shrink-0"
                            />
                            <div>
                              <div className="font-bold text-slate-800 dark:text-slate-200">
                                {t.label}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                                {t.description}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab("roster")}
                      className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      Back to Roster
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveMember}
                      disabled={isPending}
                      className="px-5 py-2 text-xs font-bold rounded-xl text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isPending ? (
                        <>
                          <Clock className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Assign Staff Member</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function PrintStaffDelegationModal({
  project,
  companySetting,
}: {
  project: {
    id: string;
    code: string;
    name: string;
    location: string | null;
    status: string;
    startDate?: string | Date | null;
    endDate?: string | Date | null;
    userAssignments: Array<{
      id: string;
      projectRole: string;
      isPrimary: boolean;
      canMaterialRequests: boolean;
      canMaterialTransfers: boolean;
      canPurchaseRequests: boolean;
      canEquipmentRequests: boolean;
      canQualityReports: boolean;
      canSiteDiary: boolean;
      canMeasurements: boolean;
      canSubcontractors: boolean;
      canViewFinancials: boolean;
      user: {
        id: string;
        username: string;
        firstName: string;
        lastName: string;
        jobTitle?: string | null;
        phoneNumber?: string | null;
        email?: string | null;
        role?: { name: string } | null;
      };
    }>;
  };
  companySetting?: any;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const primaryLead = project.userAssignments?.find((a) => a.isPrimary);

  const companyNameEn = companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE";
  const companyNameAm = companySetting?.companyNameAm || "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ";

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 shadow-2xs transition-all"
        title="Print Official Form PR-001: Site Staff Delegation & Operational Clearances Schedule"
      >
        <Printer className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
        <span>Form PR-001</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] overflow-hidden">
            {/* Modal Actions Bar (Hidden during print) */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Form PR-001: Site Staff Delegation &amp; Operational Clearances Schedule
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Document</span>
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Document Body */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-10 space-y-6 text-slate-900 dark:text-slate-100 print:p-0 print:m-0 print:overflow-visible">
              {/* Header Block */}
              <div className="border-b-2 border-slate-900 dark:border-white pb-4 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-950 text-amber-400 font-black flex items-center justify-center text-lg border border-amber-400/40 shrink-0">
                    AGA
                  </div>
                  <div>
                    <h2 className="text-base font-black uppercase tracking-tight text-slate-900 dark:text-white">
                      {companyNameEn}
                    </h2>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {companyNameAm}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
                        GRADE 1 GENERAL CONTRACTOR (GC-1)
                      </span>
                      <span className="text-[10px] text-slate-500">
                        ISO 9001:2015 Clause 5.3 Quality System
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right text-[11px] font-mono border-l pl-4 border-slate-300 dark:border-slate-700 space-y-0.5 shrink-0">
                  <div className="font-bold text-slate-900 dark:text-white">FORM PR-001</div>
                  <div>Doc Ref: AGA/PR-001/{new Date().getFullYear()}</div>
                  <div>Issue: 01 / Rev. 02</div>
                  <div>Date: {new Date().toLocaleDateString("en-GB")}</div>
                </div>
              </div>

              {/* Title Banner */}
              <div className="text-center py-2 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
                <h1 className="text-sm font-black uppercase tracking-wide text-slate-900 dark:text-white">
                  SITE STAFF DELEGATION &amp; OPERATIONAL AUTHORITY MATRIX
                </h1>
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  የፕሮጀክት ሳይት ሰራተኞች የሥራ ድርሻና የውክልና ስምሪት ማረጋገጫ ሰነድ
                </p>
              </div>

              {/* Project Metadata Details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Project Code &amp; Name</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    [{project.code}] {project.name}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Site Location</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {project.location || "Site Unspecified"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Designated Site Lead</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                    {primaryLead ? `${primaryLead.user.firstName} ${primaryLead.user.lastName}` : "Not Designated"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Staffing Strength</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {project.userAssignments?.length || 0} Authorized Personnel
                  </span>
                </div>
              </div>

              {/* Staff Schedule Table */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-2.5 w-8 text-center border-r border-slate-200 dark:border-slate-700">#</th>
                      <th className="p-2.5 border-r border-slate-200 dark:border-slate-700">Authorized Personnel</th>
                      <th className="p-2.5 border-r border-slate-200 dark:border-slate-700">Assigned Project Role</th>
                      <th className="p-2.5 border-r border-slate-200 dark:border-slate-700 text-center">Status</th>
                      <th className="p-2 text-center border-r border-slate-200 dark:border-slate-700 font-mono text-[10px]" title="Material Requests">MR</th>
                      <th className="p-2 text-center border-r border-slate-200 dark:border-slate-700 font-mono text-[10px]" title="Material Transfers (Model 21)">STV</th>
                      <th className="p-2 text-center border-r border-slate-200 dark:border-slate-700 font-mono text-[10px]" title="Purchase Requisitions">PR</th>
                      <th className="p-2 text-center border-r border-slate-200 dark:border-slate-700 font-mono text-[10px]" title="Equipment Deployment">EQ</th>
                      <th className="p-2 text-center border-r border-slate-200 dark:border-slate-700 font-mono text-[10px]" title="ASTM Quality & Lab">QC</th>
                      <th className="p-2 text-center border-r border-slate-200 dark:border-slate-700 font-mono text-[10px]" title="Site Daily Diary (OF-028)">OF-28</th>
                      <th className="p-2 text-center border-r border-slate-200 dark:border-slate-700 font-mono text-[10px]" title="Joint Measurements (MS-01)">MS-01</th>
                      <th className="p-2 text-center border-r border-slate-200 dark:border-slate-700 font-mono text-[10px]" title="Subcontractor Supervision">SC</th>
                      <th className="p-2 text-center font-mono text-[10px]" title="Financials & Cost Variance">FIN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-[11px]">
                    {(project.userAssignments || []).map((a, idx) => {
                      const roleDef = PROJECT_ROLES.find((r) => r.value === a.projectRole);
                      const roleName = roleDef?.label || a.projectRole.replace(/_/g, " ");

                      return (
                        <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="p-2 text-center font-mono text-slate-400 border-r border-slate-200 dark:border-slate-800">
                            {idx + 1}
                          </td>
                          <td className="p-2 border-r border-slate-200 dark:border-slate-800">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {a.user.firstName} {a.user.lastName}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {a.user.jobTitle || a.user.role?.name || "Staff"} • {a.user.phoneNumber || a.user.email || `@${a.user.username}`}
                            </div>
                          </td>
                          <td className="p-2 font-semibold text-slate-800 dark:text-slate-200 border-r border-slate-200 dark:border-slate-800">
                            {roleName}
                          </td>
                          <td className="p-2 text-center border-r border-slate-200 dark:border-slate-800">
                            {a.isPrimary ? (
                              <span className="font-bold text-amber-700 dark:text-amber-400 text-[10px]">
                                ★ Primary Lead
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[10px]">Site Team</span>
                            )}
                          </td>
                          <td className="p-1.5 text-center border-r border-slate-200 dark:border-slate-800 font-bold">{a.canMaterialRequests ? "✓" : "-"}</td>
                          <td className="p-1.5 text-center border-r border-slate-200 dark:border-slate-800 font-bold">{a.canMaterialTransfers ? "✓" : "-"}</td>
                          <td className="p-1.5 text-center border-r border-slate-200 dark:border-slate-800 font-bold">{a.canPurchaseRequests ? "✓" : "-"}</td>
                          <td className="p-1.5 text-center border-r border-slate-200 dark:border-slate-800 font-bold">{a.canEquipmentRequests ? "✓" : "-"}</td>
                          <td className="p-1.5 text-center border-r border-slate-200 dark:border-slate-800 font-bold">{a.canQualityReports ? "✓" : "-"}</td>
                          <td className="p-1.5 text-center border-r border-slate-200 dark:border-slate-800 font-bold">{a.canSiteDiary ? "✓" : "-"}</td>
                          <td className="p-1.5 text-center border-r border-slate-200 dark:border-slate-800 font-bold">{a.canMeasurements ? "✓" : "-"}</td>
                          <td className="p-1.5 text-center border-r border-slate-200 dark:border-slate-800 font-bold">{a.canSubcontractors ? "✓" : "-"}</td>
                          <td className="p-1.5 text-center font-bold">{a.canViewFinancials ? "✓" : "-"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Operational Clearance Legend */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-[10px] space-y-1">
                <span className="font-bold text-slate-700 dark:text-slate-300">Task Clearance Code Definition:</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-0.5 text-slate-500">
                  <div><strong>MR</strong>: Material Requisitions &amp; SIV Execution</div>
                  <div><strong>STV</strong>: Inter-Store Material Transfers (Model 21)</div>
                  <div><strong>PR</strong>: Purchase Requisitions &amp; Procurement Orders</div>
                  <div><strong>EQ</strong>: Heavy Machinery Deployment &amp; Transfers</div>
                  <div><strong>QC</strong>: ASTM Lab Compressive Cube &amp; QA Tests</div>
                  <div><strong>OF-28</strong>: Site Daily Diary (Manpower, Weather, Plant)</div>
                  <div><strong>MS-01</strong>: Joint Site Measurements &amp; Take-Off</div>
                  <div><strong>SC</strong>: Subcontractor Supervision &amp; IPC Review</div>
                  <div><strong>FIN</strong>: Project Financials, Actual Cost &amp; EVM</div>
                </div>
              </div>

              {/* Formal Statutory Endorsement & Seals Matrix */}
              <div className="pt-6 border-t-2 border-slate-900 dark:border-white grid grid-cols-3 gap-6 text-center text-xs">
                <div className="space-y-1">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Prepared By</div>
                  <div className="font-bold text-slate-900 dark:text-white">Site Office Engineer / Coordinator</div>
                  <div className="h-12 border-b border-dashed border-slate-400 mx-auto w-3/4" />
                  <div className="text-[10px] text-slate-400 pt-1">Signature &amp; Date</div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Verified By</div>
                  <div className="font-bold text-slate-900 dark:text-white">Project Manager / Resident Lead</div>
                  <div className="h-12 border-b border-dashed border-slate-400 mx-auto w-3/4" />
                  <div className="text-[10px] text-slate-400 pt-1">Signature &amp; Date</div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Approved By</div>
                  <div className="font-bold text-slate-900 dark:text-white">Operations Director / Managing Director</div>
                  <div className="h-12 border-b border-dashed border-slate-400 mx-auto w-3/4 relative flex items-center justify-center">
                    <span className="text-[8px] font-mono text-slate-400 uppercase tracking-widest border border-slate-300 rounded px-1.5 py-0.5">
                      ★ GENERAL CONTRACTOR ★
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 pt-1">Corporate Seal &amp; Date</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

