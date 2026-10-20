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
} from "./actions";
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
                    TNT Construction & Trading Portfolio Master Record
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

