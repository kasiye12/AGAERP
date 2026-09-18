import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { FileText, Search, Tag, Calendar, Folder } from "lucide-react";

export default async function DocumentsPage() {
  const documents = await prisma.documentRecord.findMany({
    orderBy: { issueDate: 'desc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Document Vault (DAM-DRS)</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Centralized repository for document records, metadata, and search.</p>
        </div>
        <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
          + Add Document Record
        </button>
      </div>

      <div className="mb-6 bg-white dark:bg-slate-900 p-4 shadow rounded-lg flex gap-4 border border-gray-200 dark:border-slate-800">
        <div className="flex-1 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white dark:bg-slate-900 placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="Search by title, reference number, or tags..."
          />
        </div>
        <select className="block w-48 pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md">
          <option>All Types</option>
          <option>CONTRACT</option>
          <option>MANUAL</option>
          <option>DRAWING</option>
          <option>MEMO</option>
        </select>
        <button className="px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-900 hover:bg-gray-50 dark:bg-slate-950">
          Filter
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {documents.length === 0 ? (
          <div className="col-span-full p-8 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-lg shadow">No documents found.</div>
        ) : documents.map(doc => (
          <div key={doc.id} className="bg-white dark:bg-slate-900 shadow rounded-lg p-5 border border-gray-200 dark:border-slate-800 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center">
                <div className="h-10 w-10 bg-blue-50 rounded-lg flex items-center justify-center mr-3">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-md font-bold text-gray-900 dark:text-white line-clamp-1" title={doc.title}>{doc.title}</h3>
                  <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Ref: {doc.referenceNumber}</div>
                </div>
              </div>
            </div>
            
            <div className="space-y-2 mb-4">
              <div className="flex items-center text-xs text-gray-600">
                <Folder className="w-4 h-4 mr-2 text-gray-400" />
                Class: <span className="font-semibold ml-1">{doc.classId}</span>
                {doc.subClassId && <span className="ml-1 text-gray-400">/ {doc.subClassId}</span>}
              </div>
              <div className="flex items-center text-xs text-gray-600">
                <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                Issued: <span className="font-semibold ml-1">{doc.issueDate.toLocaleDateString()}</span>
              </div>
              <div className="flex items-center text-xs text-gray-600">
                <Tag className="w-4 h-4 mr-2 text-gray-400" />
                Dept: <span className="font-semibold ml-1">{doc.department}</span>
              </div>
            </div>
            
            <div className="flex items-center justify-between border-t border-gray-100 pt-3">
              <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded-full tracking-wider ${doc.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                {doc.status}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-100 px-2 py-1 rounded">
                {doc.documentType}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
