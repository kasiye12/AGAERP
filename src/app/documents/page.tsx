import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  FileText,
  Search,
  Tag,
  Calendar,
  Folder,
  Plus,
  Filter,
  ShieldCheck,
  FileCode,
  FileCheck,
  Briefcase
} from "lucide-react";

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; dept?: string }>;
}) {
  const { q, type, dept } = await searchParams;

  // Build dynamic where clause
  const where: any = {};

  if (q && q.trim()) {
    where.OR = [
      { title: { contains: q.trim(), mode: "insensitive" } },
      { referenceNumber: { contains: q.trim(), mode: "insensitive" } },
      { tags: { contains: q.trim(), mode: "insensitive" } },
      { classId: { contains: q.trim(), mode: "insensitive" } },
    ];
  }

  if (type && type !== "ALL") {
    where.documentType = type;
  }

  if (dept && dept !== "ALL") {
    where.department = dept;
  }

  // Fetch documents and counts concurrently
  const [documents, totalCount, drawingCount, contractCount, complianceCount] =
    await Promise.all([
      prisma.documentRecord.findMany({
        where,
        orderBy: { issueDate: "desc" },
      }),
      prisma.documentRecord.count(),
      prisma.documentRecord.count({ where: { documentType: "DRAWING" } }),
      prisma.documentRecord.count({ where: { documentType: "CONTRACT" } }),
      prisma.documentRecord.count({ where: { documentType: "COMPLIANCE" } }),
    ]);

  const typeColorMap: Record<string, string> = {
    DRAWING: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300",
    CONTRACT: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
    COMPLIANCE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
    MANUAL: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
    MEMO: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
    SPECIFICATION: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300",
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            <FileCheck className="w-7 h-7 text-blue-600" />
            Document Vault (DAM-DRS)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Enterprise Digital Asset & Record Repository for engineering drawings, legal contracts, and statutory certificates.
          </p>
        </div>
        <Link
          href="/documents/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Document Record
        </Link>
      </div>

      {/* Metric Quick Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 rounded-lg text-blue-600">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Total Cataloged</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{totalCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg text-indigo-600">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Drawings & Plans</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{drawingCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 rounded-lg text-amber-600">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Contracts & Legal</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{contractCount}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 rounded-lg text-emerald-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Safety & Compliance</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{complianceCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800">
        <form method="GET" action="/documents" className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              name="q"
              defaultValue={q || ""}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg leading-5 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              placeholder="Search by title, reference number, class ID, or tags..."
            />
          </div>

          <div className="flex gap-2">
            <select
              name="type"
              defaultValue={type || "ALL"}
              className="block w-40 sm:w-44 px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Categories</option>
              <option value="DRAWING">Drawing / Blueprint</option>
              <option value="CONTRACT">Contract & Agreement</option>
              <option value="COMPLIANCE">Compliance / Cert</option>
              <option value="MANUAL">Manual / SOP</option>
              <option value="MEMO">Executive Memo</option>
              <option value="SPECIFICATION">Specification (BoQ)</option>
            </select>

            <select
              name="dept"
              defaultValue={dept || "ALL"}
              className="block w-36 sm:w-40 px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Depts</option>
              <option value="Engineering">Engineering</option>
              <option value="Contract Admin">Contract Admin</option>
              <option value="Procurement">Procurement</option>
              <option value="Quality Assurance">QA & Safety</option>
              <option value="Finance">Finance</option>
              <option value="Executive">Executive</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 border border-gray-300 dark:border-slate-700 shadow-sm text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <Filter className="w-4 h-4" />
              Filter
            </button>

            {(q || (type && type !== "ALL") || (dept && dept !== "ALL")) && (
              <Link
                href="/documents"
                className="px-3 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 flex items-center"
              >
                Clear
              </Link>
            )}
          </div>
        </form>
      </div>

      {/* Document Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {documents.length === 0 ? (
          <div className="col-span-full p-12 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800">
            <FileText className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
            <p className="text-base font-semibold text-gray-900 dark:text-white">No documents match the current criteria.</p>
            <p className="text-sm mt-1 text-gray-500 dark:text-gray-400">Try adjusting your search terms or filters, or catalog a new document record.</p>
            <div className="mt-4">
              <Link
                href="/documents/new"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                <Plus className="w-4 h-4" /> Add Document Record
              </Link>
            </div>
          </div>
        ) : (
          documents.map((doc) => {
            const badgeClass =
              typeColorMap[doc.documentType] ||
              "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300";

            return (
              <div
                key={doc.id}
                className="bg-white dark:bg-slate-900 shadow-sm hover:shadow-md rounded-xl p-5 border border-gray-200 dark:border-slate-800 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 bg-blue-50 dark:bg-blue-950/60 rounded-lg flex items-center justify-center text-blue-600 shrink-0">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div>
                        <span className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded-md tracking-wider ${badgeClass}`}>
                          {doc.documentType}
                        </span>
                        <div className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                          {doc.referenceNumber}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full tracking-wider shrink-0 ${
                        doc.status === "ACTIVE"
                          ? "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400"
                          : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-400"
                      }`}
                    >
                      {doc.status}
                    </span>
                  </div>

                  <h3
                    className="text-base font-bold text-gray-900 dark:text-white line-clamp-2 mb-3 leading-snug"
                    title={doc.title}
                  >
                    {doc.title}
                  </h3>

                  <div className="space-y-1.5 mb-4 text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-slate-800/50 p-3 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                        <Folder className="w-3.5 h-3.5" /> Class ID:
                      </span>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">
                        {doc.classId}
                        {doc.subClassId && (
                          <span className="text-gray-400 font-normal"> / {doc.subClassId}</span>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                        <Tag className="w-3.5 h-3.5" /> Department:
                      </span>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">
                        {doc.department}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                        <Calendar className="w-3.5 h-3.5" /> Issued:
                      </span>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">
                        {doc.issueDate.toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  </div>

                  {doc.tags && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {doc.tags.split(",").map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 text-[11px] rounded-md"
                        >
                          #{tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-gray-100 dark:border-slate-800 pt-3 mt-2 text-xs text-gray-500 dark:text-gray-400">
                  <span>Record ID: {doc.id.slice(0, 8)}...</span>
                  <span className="text-blue-600 dark:text-blue-400 font-medium hover:underline cursor-pointer">
                    Verified Digital
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
