import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Circle } from "lucide-react";

export default async function ProjectDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const project = await prisma.project.findUnique({
    where: { id: resolvedParams.id },
    include: {
      manager: true,
      phases: {
        include: {
          tasks: true
        }
      }
    }
  });

  if (!project) notFound();

  return (
    <div>
      <div className="mb-8">
        <Link href="/projects" className="flex items-center text-sm text-blue-600 hover:text-blue-900 mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Projects
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{project.name}</h1>
        <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
          Code: {project.code} | Manager: {project.manager ? `${project.manager.firstName} ${project.manager.lastName}` : 'Unassigned'}
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg mb-8 p-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Project Administration Modules</h3>
        <div className="flex gap-4 flex-wrap">
          <Link href={`/projects/${project.id}/subcontractors`} className="bg-gray-100 border border-gray-300 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-200">
            Subcontractors
          </Link>
          <Link href={`/projects/${project.id}/progress`} className="bg-gray-100 border border-gray-300 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-200">
            Progress Reports
          </Link>
          <Link href={`/projects/${project.id}/phases`} className="bg-gray-100 border border-gray-300 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-200">
            Phases & Tasks
          </Link>
          <Link href={`/projects/${project.id}/closure`} className="bg-gray-100 border border-gray-300 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-200">
            Closure
          </Link>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow overflow-hidden sm:rounded-lg mb-8">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Project Plan Management (Tasks)</h2>
        
        {project.phases.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No phases or tasks defined for this project yet.</p>
        ) : (
          <div className="space-y-8">
            {project.phases.map(phase => (
              <div key={phase.id}>
                <h3 className="text-md font-semibold text-gray-800 border-b pb-2 mb-4">{phase.name}</h3>
                <ul className="space-y-3">
                  {phase.tasks.length === 0 ? (
                    <li className="text-sm text-gray-500 dark:text-gray-400 italic">No tasks in this phase.</li>
                  ) : phase.tasks.map(task => (
                    <li key={task.id} className="flex items-center justify-between bg-gray-50 dark:bg-slate-950 p-3 rounded-md border border-gray-100">
                      <div className="flex items-center">
                        {task.status === 'DONE' ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500 mr-3" />
                        ) : (
                          <Circle className="w-5 h-5 text-gray-400 mr-3" />
                        )}
                        <div>
                          <p className={`text-sm font-medium ${task.status === 'DONE' ? 'text-gray-500 dark:text-gray-400 line-through' : 'text-gray-900 dark:text-white'}`}>
                            {task.name}
                          </p>
                          {task.description && <p className="text-xs text-gray-500 dark:text-gray-400">{task.description}</p>}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="inline-flex rounded-full px-2 py-1 text-xs font-semibold bg-blue-100 text-blue-800">
                          {task.progress}%
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
