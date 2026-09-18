"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function addPhase(projectId: string, formData: FormData) {
  const name = formData.get("name") as string;
  if (!name) return { error: "Phase name is required" };

  await prisma.projectPhase.create({
    data: {
      name,
      projectId,
      status: "PENDING"
    }
  });

  revalidatePath(`/projects/${projectId}/phases`);
  return { success: true };
}

export async function addTask(phaseId: string, projectId: string, formData: FormData) {
  const name = formData.get("name") as string;
  if (!name) return { error: "Task name is required" };

  await prisma.task.create({
    data: {
      name,
      phaseId,
      status: "TODO",
      progress: 0
    }
  });

  revalidatePath(`/projects/${projectId}/phases`);
  return { success: true };
}

export async function updateTaskStatus(taskId: string, projectId: string, status: string, progress: number) {
  await prisma.task.update({
    where: { id: taskId },
    data: { status, progress }
  });

  revalidatePath(`/projects/${projectId}/phases`);
  return { success: true };
}
