import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addPhase } from "./actions";
import { TaskList } from "./TaskList";
import { ArrowLeft, CheckCircle2, Clock, Circle } from "lucide-react";

export default async function PhasesPage({ params }: { params: { id: string } }) {
  const { id } = await params;
  
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      phases: {
        include: {
          tasks: { orderBy: { name: 'asc' } }
        },
        orderBy: { startDate: 'asc' }
      }
    }
  });

  if (!project) notFound();

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link href={`/projects/${project.id}`} className="flex items-center text-sm text-blue-600 hover:text-blue-900 mb-2">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Project
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Phases & Tasks</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{project.code} - {project.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Phases List */}
        <div className="md:col-span-2 space-y-6">
          {project.phases.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-8 text-center text-gray-500 dark:text-gray-400">
              No phases created yet.
            </div>
          ) : project.phases.map(phase => {
            const totalTasks = phase.tasks.length;
            const completedTasks = phase.tasks.filter(t => t.status === 'DONE').length;
            const progress = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

            return (
              <div key={phase.id} className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-5">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="font-semibold text-lg text-gray-900 dark:text-white flex items-center">
                    {progress === 100 ? <CheckCircle2 className="w-5 h-5 text-green-500 mr-2" /> :
                     progress > 0 ? <Clock className="w-5 h-5 text-blue-500 mr-2" /> :
                     <Circle className="w-5 h-5 text-gray-400 mr-2" />}
                    {phase.name}
                  </h3>
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400">{progress}% Done</span>
                </div>
                
                {/* Progress bar */}
                <div className="w-full bg-gray-200 rounded-full h-1.5 mt-4">
                  <div className={`h-1.5 rounded-full ${progress === 100 ? 'bg-green-500' : 'bg-blue-600'}`} style={{ width: `${progress}%` }}></div>
                </div>

                <TaskList phaseId={phase.id} projectId={project.id} tasks={phase.tasks} />
              </div>
            );
          })}
        </div>

        {/* Add Phase Form */}
        <div>
          <div className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-5 sticky top-6">
            <h3 className="font-medium text-gray-900 dark:text-white mb-4">Add New Phase</h3>
            <form action={addPhase.bind(null, project.id)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phase Name</label>
                <input 
                  type="text" 
                  name="name" 
                  required 
                  placeholder="e.g. Foundation Work"
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-3 py-2 border"
                />
              </div>
              <button type="submit" className="w-full bg-slate-900 text-white rounded-md px-4 py-2 text-sm font-medium hover:bg-slate-800">
                Create Phase
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
