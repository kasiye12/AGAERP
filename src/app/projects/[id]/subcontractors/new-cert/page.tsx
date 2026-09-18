import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileCheck } from "lucide-react";
import { createCertificate } from "./actions";

export default async function NewCertificatePage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ subContractorId?: string }>;
}) {
  const { id: projectId } = await params;
  const { subContractorId } = await searchParams;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      subContractors: true
    }
  });

  if (!project) {
    notFound();
  }

  const defaultCertNo = `IPC-${project.code}-${Date.now().toString().slice(-4)}`;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16">
      <div>
        <Link
          href={`/projects/${projectId}/subcontractors`}
          className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Subcontractors
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <FileCheck className="w-6 h-6 text-blue-600" />
          Issue Interim Payment Certificate (IPC)
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Project: {project.name} ({project.code})
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-md border border-gray-200 dark:border-slate-800 p-6 sm:p-8">
        <form action={createCertificate.bind(null, projectId)} className="space-y-6">
          {/* Subcontractor selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Select Subcontractor *
            </label>
            <select
              name="subContractorId"
              defaultValue={subContractorId || ""}
              required
              className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
            >
              <option value="">Select Subcontractor...</option>
              {project.subContractors.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name} ({sc.trade})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Certificate Number *
              </label>
              <input
                type="text"
                name="certificateNo"
                defaultValue={defaultCertNo}
                required
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Unit of Measurement *
              </label>
              <input
                type="text"
                name="unit"
                defaultValue="M3"
                required
                placeholder="e.g. M3, M2, TON, LS"
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Work / BoQ Item Description *
            </label>
            <textarea
              name="description"
              required
              rows={2}
              placeholder="e.g. Mass concrete casting in sub-foundation pads as per Section 4.2"
              className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Contract Rate (ETB) *
              </label>
              <input
                type="number"
                step="0.01"
                name="rate"
                required
                placeholder="e.g. 1450.00"
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Previous Qty Certified
              </label>
              <input
                type="number"
                step="0.01"
                name="previousQty"
                defaultValue="0"
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Current Qty Claimed *
              </label>
              <input
                type="number"
                step="0.01"
                name="currentQty"
                required
                placeholder="e.g. 120"
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-3">
            <Link
              href={`/projects/${projectId}/subcontractors`}
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-sm transition-colors"
            >
              Generate Certificate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
