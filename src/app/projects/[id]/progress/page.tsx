import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { TrendingUp, FileText } from "lucide-react";

export default async function ProgressPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  
  const project = await prisma.project.findUnique({
    where: { id: resolvedParams.id },
    include: {
      progressReports: {
        orderBy: { reportDate: 'desc' }
      }
    }
  });

  if (!project) return <div>Project not found</div>;

  return (
    <div>
      <div className="mb-6">
        <Link href={`/projects/${project.id}`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
          &larr; Back to Project Details
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Project Progress & Control (PA-PFC)</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Project: {project.name}</p>
      </div>

      <div className="mb-6 flex gap-3">
        <button className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700">
          + Log Daily Report
        </button>
        <button className="bg-white dark:bg-slate-900 border border-gray-300 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-50 dark:bg-slate-950">
          Variation Analysis
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-slate-800">
          <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 text-gray-500 dark:text-gray-400" />
            Progress Reports
          </h3>
        </div>
        
        {project.progressReports.length === 0 ? (
          <div className="p-6 text-center text-gray-500 dark:text-gray-400">No progress reports logged yet.</div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {project.progressReports.map(report => (
              <li key={report.id} className="p-4 hover:bg-gray-50 dark:bg-slate-950">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <FileText className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-sm font-medium text-blue-600">{report.reportType} Report</span>
                    <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">{report.reportDate.toLocaleDateString()}</span>
                  </div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-white">
                    {Number(report.completionLevel).toString()}% Complete
                  </div>
                </div>
                <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                  {report.activitiesDone}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
