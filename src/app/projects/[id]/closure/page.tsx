import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ShieldCheck, Flag } from "lucide-react";

export default async function ClosurePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  
  const project = await prisma.project.findUnique({
    where: { id: resolvedParams.id },
    include: {
      qualityInspections: {
        orderBy: { date: 'desc' }
      },
      closure: true
    }
  });

  if (!project) return <div>Project not found</div>;

  return (
    <div>
      <div className="mb-6">
        <Link href={`/projects/${project.id}`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
          &larr; Back to Project Details
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Quality Assurance & Closure (PA-QA & PA-PCM)</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Project: {project.name}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* QA */}
        <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-slate-800 flex justify-between items-center bg-gray-50 dark:bg-slate-950">
            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white flex items-center">
              <ShieldCheck className="w-5 h-5 mr-2 text-gray-500 dark:text-gray-400" />
              Quality Inspections
            </h3>
            <button className="text-xs border border-gray-300 rounded px-2 py-1 bg-white dark:bg-slate-900 hover:bg-gray-100">
              + Log Inspection
            </button>
          </div>
          
          <div className="p-4">
            {project.qualityInspections.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center">No QA inspections logged.</p>
            ) : (
              <ul className="space-y-3">
                {project.qualityInspections.map(qa => (
                  <li key={qa.id} className="border border-gray-200 dark:border-slate-800 rounded p-3 text-sm">
                    <div className="flex justify-between font-medium text-gray-900 dark:text-white mb-1">
                      <span>{qa.inspectionType}</span>
                      <span className={qa.result === 'PASS' ? 'text-green-600' : 'text-red-600'}>{qa.result}</span>
                    </div>
                    <div className="text-gray-500 dark:text-gray-400 text-xs">
                      Inspector: {qa.inspector} | {qa.date.toLocaleDateString()}
                    </div>
                    {qa.remarks && <div className="mt-2 text-gray-600 italic">"{qa.remarks}"</div>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Closure */}
        <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-950">
            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white flex items-center">
              <Flag className="w-5 h-5 mr-2 text-gray-500 dark:text-gray-400" />
              Project Closure Status
            </h3>
          </div>
          
          <div className="p-6 space-y-6">
            {!project.closure ? (
              <div className="text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Project demobilization and handover has not started.</p>
                <button className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700">
                  Initiate Closure Workflow
                </button>
              </div>
            ) : (
              <dl className="space-y-4">
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Demobilization Status</dt>
                  <dd className="mt-1 text-sm text-gray-900 dark:text-white">{project.closure.demobilizationStatus}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Client Acceptance</dt>
                  <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                    {project.closure.clientAcceptance ? '✅ Accepted' : '❌ Pending'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Handover Date</dt>
                  <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                    {project.closure.handoverDate ? project.closure.handoverDate.toLocaleDateString() : 'N/A'}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
