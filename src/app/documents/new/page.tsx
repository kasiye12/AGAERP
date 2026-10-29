import Link from "next/link";
import { ArrowLeft, FileUp } from "lucide-react";
import { createDocumentRecord } from "./actions";

export default function NewDocumentPage() {
  const defaultRef = `DOC-AGA-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16">
      <div>
        <Link
          href="/documents"
          className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Document Vault
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <FileUp className="w-6 h-6 text-blue-600" />
          Register Document Record
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Catalog blueprints, subcontract agreements, compliance certificates, and technical specifications.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-md border border-gray-200 dark:border-slate-800 p-6 sm:p-8">
        <form action={createDocumentRecord} className="space-y-6">
          {/* Document Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Document Title *
            </label>
            <input
              type="text"
              name="title"
              required
              placeholder="e.g. Addis-Bole Flyover Structural Reinforcement Blueprint"
              className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500 font-medium"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Document Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Document Category *
              </label>
              <select
                name="documentType"
                required
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500 font-medium"
              >
                <option value="DRAWING">Technical Drawing / Blueprint</option>
                <option value="CONTRACT">Contract & Legal Agreement</option>
                <option value="COMPLIANCE">Safety & Compliance Certificate</option>
                <option value="MANUAL">SOP & Operational Manual</option>
                <option value="MEMO">Official Executive Memo</option>
                <option value="SPECIFICATION">Technical Specification (BoQ)</option>
              </select>
            </div>

            {/* Reference Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Reference / Archive Code *
              </label>
              <input
                type="text"
                name="referenceNumber"
                defaultValue={defaultRef}
                required
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Class ID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Classification Class ID *
              </label>
              <input
                type="text"
                name="classId"
                defaultValue="CIVIL-ENG"
                required
                placeholder="e.g. CIVIL-ENG, ARCH-PLANS, LEGAL"
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500 uppercase"
              />
            </div>

            {/* Sub-class ID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Sub-Class ID (Optional)
              </label>
              <input
                type="text"
                name="subClassId"
                placeholder="e.g. FOUNDATION-SEC"
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500 uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Department */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Issuing Department *
              </label>
              <select
                name="department"
                required
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              >
                <option value="Engineering">Civil & Structural Engineering</option>
                <option value="Contract Admin">Contract Administration</option>
                <option value="Procurement">Procurement & Logistics</option>
                <option value="Quality Assurance">Quality Assurance & Safety</option>
                <option value="Finance">Finance & Cost Control</option>
                <option value="Executive">Managing Director's Office</option>
              </select>
            </div>

            {/* Issue Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Official Issue Date *
              </label>
              <input
                type="date"
                name="issueDate"
                defaultValue={todayStr}
                required
                className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Search Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Index Tags (Comma-separated)
            </label>
            <input
              type="text"
              name="tags"
              placeholder="e.g. soil-test, borehole, geotechnical, sector-b"
              className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:ring-blue-500"
            />
          </div>

          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-3">
            <Link
              href="/documents"
              className="px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-sm transition-colors"
            >
              Archive & Catalog Document
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
