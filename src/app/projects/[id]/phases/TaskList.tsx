"use client";

import React, { useTransition } from "react";
import { quickUpdateTask, deleteTask } from "./actions";
import { NewTaskModal } from "./PhaseModals";
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  User,
  Calendar,
  Flag,
  Circle,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";

interface TaskItem {
  id: string;
  name: string;
  description?: string | null;
  priority?: string | null;
  assignedTo?: string | null;
  startDate?: Date | null;
  endDate?: Date | null;
  progress: number;
  status: string;
}

export function TaskList({
  phaseId,
  projectId,
  phaseName,
  tasks,
}: {
  phaseId: string;
  projectId: string;
  phaseName: string;
  tasks: TaskItem[];
}) {
  const [isPending, startTransition] = useTransition();

  const handleStatusChange = (taskId: string, newStatus: string, currentProgress: number) => {
    const nextProgress = newStatus === "DONE" ? 100 : newStatus === "TODO" ? 0 : currentProgress || 25;
    startTransition(async () => {
      await quickUpdateTask(taskId, projectId, newStatus, nextProgress);
    });
  };

  const handleProgressChange = (taskId: string, currentStatus: string, newProgress: number) => {
    const nextStatus = newProgress === 100 ? "DONE" : newProgress > 0 ? "IN_PROGRESS" : "TODO";
    startTransition(async () => {
      await quickUpdateTask(taskId, projectId, nextStatus, newProgress);
    });
  };

  const handleDeleteTask = (taskId: string, name: string) => {
    if (confirm(`Delete task "${name}"?`)) {
      startTransition(async () => {
        await deleteTask(taskId, projectId);
      });
    }
  };

  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800">
        <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          Deliverable Tasks ({tasks.length})
        </span>
        <NewTaskModal phaseId={phaseId} projectId={projectId} phaseName={phaseName} />
      </div>

      {tasks.length === 0 ? (
        <div className="py-4 text-center text-xs text-gray-400 italic bg-gray-50/50 dark:bg-slate-950/40 rounded-xl border border-dashed border-gray-200 dark:border-slate-800">
          No deliverable tasks defined for this phase yet. Click "+ Add Task" to schedule work.
        </div>
      ) : (
        tasks.map((task) => {
          const isCritical = task.priority === "CRITICAL_PATH";

          return (
            <div
              key={task.id}
              className={`p-3 rounded-xl border transition-all ${
                isCritical
                  ? "bg-red-50/30 dark:bg-red-950/10 border-red-200/80 dark:border-red-900/40"
                  : "bg-gray-50/80 dark:bg-slate-950/80 border-gray-200 dark:border-slate-800"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        isCritical
                          ? "bg-red-100 text-red-700 dark:bg-red-950/80 dark:text-red-300 border border-red-200 dark:border-red-800"
                          : task.priority === "HIGH"
                          ? "bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300"
                          : "bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300"
                      }`}
                    >
                      {isCritical ? "Critical Path" : task.priority || "Standard"}
                    </span>
                    <span className="text-xs font-bold text-gray-900 dark:text-white">
                      {task.name}
                    </span>
                  </div>

                  {task.description && (
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      {task.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[10px] text-gray-400 pt-0.5">
                    {task.assignedTo && (
                      <span className="inline-flex items-center gap-1 text-gray-600 dark:text-gray-300 font-medium">
                        <User className="w-3 h-3 text-gray-400" />
                        {task.assignedTo}
                      </span>
                    )}

                    {task.startDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-gray-400" />
                        {formatDeterministicDate(task.startDate)}
                        {task.endDate && ` - ${formatDeterministicDate(task.endDate)}`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Status & Progress Actions */}
                <div className="flex items-center gap-2 self-end sm:self-center">
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task.id, e.target.value, task.progress)}
                    disabled={isPending}
                    className="text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white px-2 py-1 focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Done</option>
                    <option value="BLOCKED">Blocked</option>
                  </select>

                  {/* Quick percentage buttons */}
                  <div className="hidden sm:flex items-center gap-0.5 bg-gray-200/70 dark:bg-slate-800 p-0.5 rounded-lg text-[10px] font-mono">
                    {[0, 25, 50, 75, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleProgressChange(task.id, task.status, pct)}
                        disabled={isPending}
                        className={`px-1.5 py-0.5 rounded transition-colors font-semibold ${
                          task.progress === pct
                            ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs"
                            : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => handleDeleteTask(task.id, task.name)}
                    disabled={isPending}
                    className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
                    title="Delete Task"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Mini Task Progress Bar */}
              <div className="w-full bg-gray-200 dark:bg-slate-800 rounded-full h-1 mt-2.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    task.progress === 100
                      ? "bg-emerald-500"
                      : isCritical
                      ? "bg-red-500"
                      : "bg-blue-600"
                  }`}
                  style={{ width: `${task.progress}%` }}
                />
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
