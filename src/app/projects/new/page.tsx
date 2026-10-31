import { createProject } from "../actions";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Briefcase } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  const managers = await prisma.user.findMany({
    select: {
      id: true,
      firstName: true,
      lastName: true,
    },
    orderBy: {
      firstName: "asc",
    },
  });

  async function handleCreate(formData: FormData) {
    "use server";
    const res = await createProject(formData);
    if (res.success && res.projectId) {
      redirect(`/projects/${res.projectId}`);
    } else if (res.success) {
      redirect("/projects");
    } else {
      throw new Error(res.message || "Failed to create project");
    }
  }

  return (
    <div className="max-w-3xl mx-auto pb-16">
      <div className="mb-6">
        <Link
          href="/projects"
          className="inline-flex items-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Project Portfolio
        </Link>
        <div className="flex items-center gap-2">
          <Briefcase className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Register New Construction Project
          </h1>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Create master civil or infrastructural work package under the Enterprise project portfolio.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow-sm rounded-xl border border-gray-200 dark:border-slate-800 p-6 sm:p-8">
        <form action={handleCreate} className="space-y-6">
          <div className="grid grid-cols-1 gap-y-5 gap-x-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="code"
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1"
              >
                Project Code *
              </label>
              <input
                type="text"
                name="code"
                id="code"
                required
                placeholder="e.g. PRJ-2026-05"
                className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="name"
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1"
              >
                Project Name *
              </label>
              <input
                type="text"
                name="name"
                id="name"
                required
                placeholder="e.g. Dire Dawa Industrial Park Ring Road"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="description"
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1"
              >
                Project Description & Engineering Scope
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                placeholder="Detailed scope, structural specifications, and client requirements..."
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="location"
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1"
              >
                Site Location
              </label>
              <input
                type="text"
                name="location"
                id="location"
                placeholder="e.g. Dire Dawa, Ethiopia"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="status"
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1"
              >
                Project Status
              </label>
              <select
                id="status"
                name="status"
                defaultValue="PLANNING"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
              >
                <option value="PLANNING">Planning & Mobilization</option>
                <option value="ACTIVE">Active Construction</option>
                <option value="ON_HOLD">Suspended / On Hold</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="budget"
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1"
              >
                Allocated Capital Budget (ETB)
              </label>
              <input
                type="number"
                step="0.01"
                name="budget"
                id="budget"
                placeholder="e.g. 50000000.00"
                className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="managerId"
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1"
              >
                Project Manager
              </label>
              <select
                id="managerId"
                name="managerId"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Select Project Manager --</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.firstName} {m.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="startDate"
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1"
              >
                Commencement Date
              </label>
              <input
                type="date"
                name="startDate"
                id="startDate"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="endDate"
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1"
              >
                Target Completion Date
              </label>
              <input
                type="date"
                name="endDate"
                id="endDate"
                className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100 dark:border-slate-800">
            <Link
              href="/projects"
              className="px-4 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg border border-gray-300 dark:border-slate-700 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
            >
              Save & Register Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
