"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  validateFormData,
  CreateProgressReportSchema,
  UpdateProgressReportSchema,
  CreateQualityInspectionSchema,
  UpdateQualityInspectionSchema,
} from "@/lib/validation";

export async function createProgressReport(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "CREATE", "PRJ_TRACK_PROGRESS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(CreateProgressReportSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { projectId, reportType, reportDate: reportDateStr, completionLevel, activitiesDone } = vResult.data;
    if (perm.userId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }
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

export async function updateProgressReport(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "UPDATE", "PRJ_TRACK_PROGRESS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(UpdateProgressReportSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { id, projectId, reportType, reportDate: reportDateStr, completionLevel, activitiesDone } = vResult.data;
    if (perm.userId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }
    const reportDate = reportDateStr ? new Date(reportDateStr) : new Date();

    const updated = await prisma.progressReport.update({
      where: { id },
      data: {
        reportType,
        reportDate,
        completionLevel,
        activitiesDone: activitiesDone.trim(),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PROGRESS_REPORT",
        entity: "ProgressReport",
        entityId: id,
        changes: {
          reportType,
          completionLevel,
          reportDate: reportDate.toISOString(),
        },
      },
    });

    revalidatePath(`/projects/${projectId}/progress`);
    revalidatePath(`/projects/${projectId}`);
    return { success: true, message: "Progress report updated successfully." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update progress report." };
  }
}

export async function deleteProgressReport(id: string, projectId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "DELETE", "PRJ_TRACK_PROGRESS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (perm.userId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const report = await prisma.progressReport.findUnique({ where: { id } });
    if (!report) {
      return { success: false, message: "Progress report not found." };
    }

    await prisma.progressReport.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PROGRESS_REPORT",
        entity: "ProgressReport",
        entityId: id,
        changes: {
          reportType: report.reportType,
          completionLevel: Number(report.completionLevel),
        },
      },
    });

    revalidatePath(`/projects/${projectId}/progress`);
    revalidatePath(`/projects/${projectId}`);
    return { success: true, message: "Progress report deleted successfully." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete progress report." };
  }
}

export async function createQualityInspection(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "CREATE", "PRJ_QUALITY_CONTROL");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const vResult = validateFormData(CreateQualityInspectionSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { projectId, inspectionType, date: dateStr, inspector, result, remarks } = vResult.data;
    if (perm.userId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, projectId, "QUALITY_REPORTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }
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

export async function deleteQualityInspection(id: string, projectId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "PROJECTS", "DELETE", "PRJ_QUALITY_CONTROL");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (perm.userId) {
      const taskAccess = await requireProjectTaskAccess(perm.userId, projectId, "QUALITY_REPORTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    await prisma.qualityInspection.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_QUALITY_INSPECTION",
        entity: "QualityInspection",
        entityId: id,
        changes: { id },
      },
    });

    revalidatePath(`/projects/${projectId}/progress`);
    return { success: true, message: "Inspection deleted successfully." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete inspection." };
  }
}
