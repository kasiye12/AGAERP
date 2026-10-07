"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  CreateProgressReportSchema,
  CreateQualityInspectionSchema,
} from "@/lib/validation";

export async function createProgressReport(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const vResult = validateFormData(CreateProgressReportSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { projectId, reportType, reportDate: reportDateStr, completionLevel, activitiesDone } = vResult.data;
    const reportDate = reportDateStr ? new Date(reportDateStr) : new Date();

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
    const vResult = validateFormData(CreateQualityInspectionSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { projectId, inspectionType, date: dateStr, inspector, result, remarks } = vResult.data;
    const date = dateStr ? new Date(dateStr) : new Date();

    const inspection = await prisma.qualityInspection.create({
      data: {
        projectId,
        inspectionType,
        date,
        inspector: (inspector || "Lead QA/QC Materials Engineer").trim(),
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
