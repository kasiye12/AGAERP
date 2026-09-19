"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createProgressReport(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const projectId = formData.get("projectId") as string;
    const reportType = (formData.get("reportType") as string) || "DAILY";
    const reportDateStr = formData.get("reportDate") as string;
    const reportDate = reportDateStr ? new Date(reportDateStr) : new Date();
    const completionLevelStr = formData.get("completionLevel") as string;
    const completionLevel = parseFloat(completionLevelStr);
    const activitiesDone = formData.get("activitiesDone") as string;

    if (!projectId || isNaN(completionLevel) || !activitiesDone) {
      return { success: false, message: "Missing required progress report fields." };
    }

    const report = await prisma.progressReport.create({
      data: {
        projectId,
        reportType,
        reportDate,
        completionLevel,
        activitiesDone: activitiesDone.trim(),
      },
    });

    // Log to Audit trail
    await prisma.auditLog.create({
      data: {
        action: "LOG_PROGRESS_REPORT",
        entity: "ProgressReport",
        entityId: report.id,
        changes: {
          projectId,
          reportType,
          completionLevel,
          reportDate: reportDate.toISOString(),
        },
      },
    });

    revalidatePath(`/projects/${projectId}/progress`);
    revalidatePath(`/projects/${projectId}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to log progress report." };
  }
}

export async function createQualityInspection(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const projectId = formData.get("projectId") as string;
    const inspectionType = formData.get("inspectionType") as string;
    const dateStr = formData.get("date") as string;
    const date = dateStr ? new Date(dateStr) : new Date();
    const inspector = formData.get("inspector") as string;
    const result = (formData.get("result") as string) || "PASS";
    const remarks = (formData.get("remarks") as string) || null;

    if (!projectId || !inspectionType || !inspector) {
      return { success: false, message: "Missing required inspection fields." };
    }

    const inspection = await prisma.qualityInspection.create({
      data: {
        projectId,
        inspectionType,
        date,
        inspector: inspector.trim(),
        result,
        remarks: remarks ? remarks.trim() : null,
      },
    });

    // Log to Audit trail
    await prisma.auditLog.create({
      data: {
        action: "LOG_QUALITY_INSPECTION",
        entity: "QualityInspection",
        entityId: inspection.id,
        changes: {
          projectId,
          inspectionType,
          inspector,
          result,
        },
      },
    });

    revalidatePath(`/projects/${projectId}/progress`);
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to log inspection." };
  }
}
