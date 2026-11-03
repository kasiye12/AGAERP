"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  calculateStatutoryIncidentCompensation,
  generateIncidentNumber,
  INCIDENT_SEVERITY_LEVELS,
} from "@/lib/statutorySafety";
import {
  validateFormData,
  RecordSafetyIncidentSchema,
  UpdateSafetyIncidentSchema,
} from "@/lib/validation";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function recordSafetyIncident(
  formData: FormData
): Promise<{ success: boolean; message?: string; incidentNo?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "CREATE", "HSE_MANAGE_INCIDENTS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(RecordSafetyIncidentSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      employeeId,
      projectId,
      incidentDate: incidentDateStr,
      incidentDateEth,
      timeOfDay,
      exactLocation,
      shiftType,
      severity,
      injuryNature,
      bodyPartAffected,
      incidentDescription,
      immediateCauses,
      rootCauses,
      correctiveActions,
      preventativeMeasures,
      treatingHospital,
      attendingPhysician,
      medicalCertificateNo,
      disabilityPercentage,
      lostWorkDays,
      safetyOfficerName,
      residentEngineerName,
    } = vResult.data;

    const incidentDate = new Date(incidentDateStr);
    if (isNaN(incidentDate.getTime())) {
      return { success: false, message: "Invalid incident date format." };
    }

    if (projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      return { success: false, message: "Selected employee not found in database." };
    }

    // Sequence for Incident Number
    const count = await prisma.safetyIncident.count();
    const incidentNo = generateIncidentNumber(count + 1);

    // Calculate Statutory Compensation Liability
    const comp = calculateStatutoryIncidentCompensation(
      Number(employee.basicSalary),
      severity,
      disabilityPercentage,
      lostWorkDays
    );

    const incident = await prisma.safetyIncident.create({
      data: {
        incidentNo,
        employeeId,
        projectId,
        incidentDate,
        incidentDateEth,
        timeOfDay,
        exactLocation,
        shiftType,
        severity,
        injuryNature,
        bodyPartAffected,
        incidentDescription,
        immediateCauses,
        rootCauses,
        correctiveActions,
        preventativeMeasures,
        treatingHospital,
        attendingPhysician,
        medicalCertificateNo,
        disabilityPercentage,
        lostWorkDays,
        estimatedCompensation: comp.totalEstimatedLiability,
        safetyOfficerName,
        residentEngineerName,
        status: "REPORTED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RECORD_SAFETY_INCIDENT",
        entity: "SafetyIncident",
        entityId: incident.id,
        changes: {
          incidentNo,
          employee: `${employee.firstName} ${employee.lastName} (${employee.employeeCode})`,
          severity,
          injuryNature,
          lostWorkDays,
          disabilityPercentage,
          estimatedCompensation: comp.totalEstimatedLiability,
          statutoryFormula: comp.statutoryFormula,
        },
      },
    });

    safeRevalidate("/hse/incidents");
    safeRevalidate("/hr");
    safeRevalidate(`/hr/employee/${employeeId}`);
    safeRevalidate("/general-service/health");

    return {
      success: true,
      incidentNo,
      message: `Statutory accident report (${incidentNo}) lodged for ${employee.firstName} ${employee.lastName}. Estimated Liability: ETB ${comp.totalEstimatedLiability.toLocaleString()}`,
    };
  } catch (error: any) {
    console.error("Error recording safety incident:", error);
    return { success: false, message: error.message || "Failed to record safety incident." };
  }
}

export async function updateInvestigationStatus(
  id: string,
  status: "REPORTED" | "UNDER_INVESTIGATION" | "CORRECTIVE_ACTIONS_ENFORCED" | "CLOSED_CERTIFIED",
  correctiveActions?: string,
  preventativeMeasures?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "UPDATE", "HSE_MANAGE_INCIDENTS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const existing = await prisma.safetyIncident.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, message: "Safety incident not found." };
    }

    if (existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", existing.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const dataToUpdate: any = { status };
    if (correctiveActions) dataToUpdate.correctiveActions = correctiveActions;
    if (preventativeMeasures) dataToUpdate.preventativeMeasures = preventativeMeasures;

    await prisma.safetyIncident.update({
      where: { id },
      data: dataToUpdate,
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SAFETY_INVESTIGATION_STATUS",
        entity: "SafetyIncident",
        entityId: id,
        changes: {
          incidentNo: existing.incidentNo,
          previousStatus: existing.status,
          newStatus: status,
          correctiveActions,
          preventativeMeasures,
        },
      },
    });

    safeRevalidate("/hse/incidents");
    safeRevalidate(`/hr/employee/${existing.employeeId}`);

    return {
      success: true,
      message: `Investigation status for ${existing.incidentNo} updated to ${status}.`,
    };
  } catch (error: any) {
    console.error("Error updating safety investigation status:", error);
    return { success: false, message: error.message || "Failed to update status." };
  }
}

export async function recordMoLSANotification(
  id: string,
  molsaReferenceNo: string,
  noticeDateStr?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "UPDATE", "HSE_MANAGE_INCIDENTS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const existing = await prisma.safetyIncident.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Incident record not found." };
    }

    if (existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", existing.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const noticeDate = noticeDateStr ? new Date(noticeDateStr) : new Date();

    await prisma.safetyIncident.update({
      where: { id },
      data: {
        molsaNotified: true,
        molsaNoticeDate: noticeDate,
        molsaReferenceNo: molsaReferenceNo || `MOLS/OSH/2016/${existing.incidentNo.replace("SAF-", "")}`,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RECORD_MOLSA_STATUTORY_NOTICE",
        entity: "SafetyIncident",
        entityId: id,
        changes: {
          incidentNo: existing.incidentNo,
          molsaNotified: true,
          molsaNoticeDate: noticeDate.toISOString(),
          molsaReferenceNo,
          statutoryCompliance: "Article 110 Notice Lodged with Ministry of Labour and Skills",
        },
      },
    });

    safeRevalidate("/hse/incidents");

    return {
      success: true,
      message: `Statutory 30-day notice under Article 110 successfully registered for ${existing.incidentNo}.`,
    };
  } catch (error: any) {
    console.error("Error recording MoLS notification:", error);
    return { success: false, message: error.message || "Failed to record statutory notice." };
  }
}

export async function deleteSafetyIncident(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "DELETE", "HSE_MANAGE_INCIDENTS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const existing = await prisma.safetyIncident.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Incident not found." };
    }

    if (existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", existing.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    if (existing.status === "CLOSED_CERTIFIED") {
      return { success: false, message: "Cannot delete a certified closed OSH investigation record." };
    }

    await prisma.safetyIncident.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SAFETY_INCIDENT",
        entity: "SafetyIncident",
        entityId: id,
        changes: {
          incidentNo: existing.incidentNo,
          severity: existing.severity,
          employeeId: existing.employeeId,
        },
      },
    });

    safeRevalidate("/hse/incidents");

    return {
      success: true,
      message: `Incident ${existing.incidentNo} removed from safety register.`,
    };
  } catch (error: any) {
    console.error("Error deleting safety incident:", error);
    return { success: false, message: error.message || "Failed to delete incident." };
  }
}

export async function updateSafetyIncident(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HSE", "UPDATE", "HSE_MANAGE_INCIDENTS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(UpdateSafetyIncidentSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      id,
      exactLocation,
      shiftType,
      severity,
      injuryNature,
      bodyPartAffected,
      incidentDescription,
      immediateCauses,
      rootCauses,
      correctiveActions,
      preventativeMeasures,
      treatingHospital,
      attendingPhysician,
      medicalCertificateNo,
      disabilityPercentage,
      lostWorkDays,
      safetyOfficerName,
      residentEngineerName,
    } = vResult.data;

    const existing = await prisma.safetyIncident.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, message: "Safety incident not found." };
    }

    if (existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", existing.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    // Recalculate compensation if severity or disability changed
    const comp = calculateStatutoryIncidentCompensation(
      Number(existing.employee.basicSalary),
      severity,
      disabilityPercentage,
      lostWorkDays
    );

    const updated = await prisma.safetyIncident.update({
      where: { id },
      data: {
        exactLocation,
        shiftType,
        severity,
        injuryNature,
        bodyPartAffected,
        incidentDescription,
        immediateCauses,
        rootCauses,
        correctiveActions,
        preventativeMeasures,
        treatingHospital,
        attendingPhysician,
        medicalCertificateNo,
        disabilityPercentage,
        lostWorkDays,
        safetyOfficerName,
        residentEngineerName,
        estimatedCompensation: comp.totalEstimatedLiability,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SAFETY_INCIDENT",
        entity: "SafetyIncident",
        entityId: id,
        changes: {
          incidentNo: updated.incidentNo,
          severity,
          exactLocation,
          disabilityPercentage,
          lostWorkDays,
        },
      },
    });

    safeRevalidate("/hse/incidents");
    safeRevalidate(`/hr/employee/${existing.employeeId}`);

    return { success: true, message: `Safety incident ${updated.incidentNo} updated successfully.` };
  } catch (error: any) {
    console.error("Error updating safety incident:", error);
    return { success: false, message: error.message || "Failed to update incident." };
  }
}
