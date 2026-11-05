"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { checkUserProjectAccess } from "@/lib/projectAccess";

export async function createPhase(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "CREATE", "PRJ_MANAGE_PROJECTS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const projectId = (formData.get("projectId") as string)?.trim();
    const name = (formData.get("name") as string)?.trim();
    const wbsCode = (formData.get("wbsCode") as string)?.trim() || null;
    const startDateStr = formData.get("startDate") as string;
    const endDateStr = formData.get("endDate") as string;
    const allocatedBudgetStr = formData.get("allocatedBudget") as string;
    const weightageStr = formData.get("weightage") as string;
    const status = (formData.get("status") as string) || "PENDING";

    if (!projectId || !name) {
      return { success: false, message: "Project ID and phase title are required." };
    }

    if (perm.userId) {
      const projAccess = await checkUserProjectAccess(perm.userId, projectId);
      if (!projAccess.allowed) {
        return { success: false, message: projAccess.message };
      }
    }

    const startDate = startDateStr ? new Date(startDateStr) : null;
    const endDate = endDateStr ? new Date(endDateStr) : null;
    const allocatedBudget = allocatedBudgetStr ? parseFloat(allocatedBudgetStr) : null;
    const weightage = weightageStr ? parseFloat(weightageStr) : 10.0;

    const phase = await prisma.projectPhase.create({
      data: {
        projectId,
        name,
        wbsCode,
        startDate,
        endDate,
        allocatedBudget,
        weightage,
        status,
      },
      include: { project: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PROJECT_PHASE",
        entity: "ProjectPhase",
        entityId: phase.id,
        changes: {
          wbsCode,
          name,
          projectName: phase.project.name,
          allocatedBudget,
          weightage,
        },
      },
    });

    revalidatePath(`/projects/${projectId}/phases`);
    revalidatePath(`/projects/${projectId}`);
    return { success: true, message: `WBS Phase "${name}" created.` };
  } catch (error: any) {
    console.error("Error creating phase:", error);
    return { success: false, message: error.message || "Failed to create phase." };
  }
}

export async function updatePhase(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "UPDATE", "PRJ_MANAGE_PROJECTS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const phaseId = (formData.get("phaseId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim();
    const name = (formData.get("name") as string)?.trim();
    const wbsCode = (formData.get("wbsCode") as string)?.trim() || null;
    const status = (formData.get("status") as string) || "PENDING";
    const startDateStr = formData.get("startDate") as string;
    const endDateStr = formData.get("endDate") as string;
    const allocatedBudgetStr = formData.get("allocatedBudget") as string;
    const weightageStr = formData.get("weightage") as string;

    if (!phaseId || !name) {
      return { success: false, message: "Phase ID and title are required." };
    }

    if (perm.userId && projectId) {
      const projAccess = await checkUserProjectAccess(perm.userId, projectId);
      if (!projAccess.allowed) {
        return { success: false, message: projAccess.message };
      }
    }

    const startDate = startDateStr ? new Date(startDateStr) : null;
    const endDate = endDateStr ? new Date(endDateStr) : null;
    const allocatedBudget = allocatedBudgetStr ? parseFloat(allocatedBudgetStr) : null;
    const weightage = weightageStr ? parseFloat(weightageStr) : null;

    const updated = await prisma.projectPhase.update({
      where: { id: phaseId },
      data: {
        name,
        wbsCode,
        status,
        startDate,
        endDate,
        allocatedBudget,
        ...(weightage !== null ? { weightage } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PROJECT_PHASE",
        entity: "ProjectPhase",
        entityId: phaseId,
        changes: {
          wbsCode,
          name,
          status,
          allocatedBudget,
        },
      },
    });

    if (projectId) {
      revalidatePath(`/projects/${projectId}/phases`);
      revalidatePath(`/projects/${projectId}`);
    }
    return { success: true, message: `Phase "${name}" updated.` };
  } catch (error: any) {
    console.error("Error updating phase:", error);
    return { success: false, message: error.message || "Failed to update phase." };
  }
}

export async function deletePhase(
  phaseId: string,
  projectId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "DELETE", "PRJ_MANAGE_PROJECTS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (perm.userId && projectId) {
      const projAccess = await checkUserProjectAccess(perm.userId, projectId);
      if (!projAccess.allowed) {
        return { success: false, message: projAccess.message };
      }
    }

    const existing = await prisma.projectPhase.findUnique({
      where: { id: phaseId },
      include: { tasks: true },
    });

    if (!existing) {
      return { success: false, message: "Phase not found." };
    }

    await prisma.task.deleteMany({
      where: { phaseId },
    });

    await prisma.projectPhase.delete({
      where: { id: phaseId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PROJECT_PHASE",
        entity: "ProjectPhase",
        entityId: phaseId,
        changes: {
          wbsCode: existing.wbsCode,
          name: existing.name,
          tasksDeletedCount: existing.tasks.length,
        },
      },
    });

    revalidatePath(`/projects/${projectId}/phases`);
    revalidatePath(`/projects/${projectId}`);
    return { success: true, message: `Phase "${existing.name}" and all associated tasks removed.` };
  } catch (error: any) {
    console.error("Error deleting phase:", error);
    return { success: false, message: error.message || "Failed to delete phase." };
  }
}

export async function createTask(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "CREATE", "PRJ_MANAGE_PROJECTS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const phaseId = (formData.get("phaseId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim();
    const name = (formData.get("name") as string)?.trim();
    const description = (formData.get("description") as string)?.trim() || null;
    const priority = (formData.get("priority") as string) || "MEDIUM";
    const assignedTo = (formData.get("assignedTo") as string)?.trim() || null;
    const startDateStr = formData.get("startDate") as string;
    const endDateStr = formData.get("endDate") as string;

    if (!phaseId || !name) {
      return { success: false, message: "Phase ID and task name are required." };
    }

    if (perm.userId && projectId) {
      const projAccess = await checkUserProjectAccess(perm.userId, projectId);
      if (!projAccess.allowed) {
        return { success: false, message: projAccess.message };
      }
    }

    const startDate = startDateStr ? new Date(startDateStr) : null;
    const endDate = endDateStr ? new Date(endDateStr) : null;

    const task = await prisma.task.create({
      data: {
        phaseId,
        name,
        description,
        priority,
        assignedTo,
        startDate,
        endDate,
        status: "TODO",
        progress: 0,
      },
      include: { phase: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PHASE_TASK",
        entity: "Task",
        entityId: task.id,
        changes: {
          name,
          phaseName: task.phase.name,
          priority,
          assignedTo,
        },
      },
    });

    if (projectId) {
      revalidatePath(`/projects/${projectId}/phases`);
    }
    return { success: true, message: `Task "${name}" added to phase.` };
  } catch (error: any) {
    console.error("Error creating task:", error);
    return { success: false, message: error.message || "Failed to create task." };
  }
}

export async function quickUpdateTask(
  taskId: string,
  projectId: string,
  status: string,
  progress: number
): Promise<{ success: boolean }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "UPDATE", "PRJ_MANAGE_PROJECTS");
    if (!perm.allowed) {
      return { success: false };
    }

    if (perm.userId && projectId) {
      const projAccess = await checkUserProjectAccess(perm.userId, projectId);
      if (!projAccess.allowed) {
        return { success: false };
      }
    }

    await prisma.task.update({
      where: { id: taskId },
      data: {
        status,
        progress: Math.max(0, Math.min(100, progress)),
      },
    });

    revalidatePath(`/projects/${projectId}/phases`);
    return { success: true };
  } catch (error) {
    console.error("Error in quickUpdateTask:", error);
    return { success: false };
  }
}

export async function deleteTask(
  taskId: string,
  projectId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "DELETE", "PRJ_MANAGE_PROJECTS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (perm.userId && projectId) {
      const projAccess = await checkUserProjectAccess(perm.userId, projectId);
      if (!projAccess.allowed) {
        return { success: false, message: projAccess.message };
      }
    }

    const existing = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!existing) {
      return { success: false, message: "Task not found." };
    }

    await prisma.task.delete({
      where: { id: taskId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PHASE_TASK",
        entity: "Task",
        entityId: taskId,
        changes: {
          name: existing.name,
        },
      },
    });

    revalidatePath(`/projects/${projectId}/phases`);
    return { success: true, message: `Task "${existing.name}" removed.` };
  } catch (error: any) {
    console.error("Error deleting task:", error);
    return { success: false, message: error.message || "Failed to delete task." };
  }
}
