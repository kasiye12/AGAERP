"use client";

import { useState } from "react";
import { addTask, updateTaskStatus } from "./actions";

export function TaskList({ phaseId, projectId, tasks }: { phaseId: string, projectId: string, tasks: any[] }) {
  const [isAdding, setIsAdding] = useState(false);

  return (
    <div className="mt-4 space-y-3">
      {tasks.length === 0 ? (
        <p className="text-xs text-gray-500 dark:text-gray-400 italic">No tasks yet.</p>
      ) : (
        tasks.map(task => (
          <div key={task.id} className="bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded p-3 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-gray-900 dark:text-white">{task.name}</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">Progress: {task.progress}%</span>
            </div>
            
            <div className="flex items-center gap-2">
              <select 
                value={task.status}
                onChange={(e) => updateTaskStatus(task.id, projectId, e.target.value, e.target.value === 'DONE' ? 100 : task.progress)}
                className="text-xs border-gray-300 rounded px-2 py-1"
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>
              
              <select
                value={task.progress}
                onChange={(e) => updateTaskStatus(task.id, projectId, task.status, parseInt(e.target.value))}
                className="text-xs border-gray-300 rounded px-2 py-1"
                disabled={task.status === 'DONE'}
              >
                <option value={0}>0%</option>
                <option value={25}>25%</option>
                <option value={50}>50%</option>
                <option value={75}>75%</option>
                <option value={100}>100%</option>
              </select>
            </div>
          </div>
        ))
      )}

      {isAdding ? (
        <form action={(fd) => { addTask(phaseId, projectId, fd); setIsAdding(false); }} className="flex gap-2">
          <input type="text" name="name" required placeholder="Task name..." className="flex-1 text-sm border-gray-300 rounded px-2 py-1" />
          <button type="submit" className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700">Add</button>
          <button type="button" onClick={() => setIsAdding(false)} className="bg-gray-200 text-gray-700 dark:text-gray-300 px-3 py-1 rounded text-sm hover:bg-gray-300">Cancel</button>
        </form>
      ) : (
        <button onClick={() => setIsAdding(true)} className="text-sm text-blue-600 hover:text-blue-800 font-medium">+ Add Task</button>
      )}
    </div>
  );
}
