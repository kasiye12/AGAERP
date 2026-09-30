"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  calculateStatutoryIncidentCompensation,
  generateIncidentNumber,
  INCIDENT_SEVERITY_LEVELS,
} from "@/lib/statutorySafety";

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
    const employeeId = (formData.get("employeeId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const incidentDateStr = (formData.get("incidentDate") as string)?.trim();
    const incidentDateEth = (formData.get("incidentDateEth") as string)?.trim() || "18/01/2016 ዓ.ም";
    const timeOfDay = (formData.get("timeOfDay") as string)?.trim() || "10:30 AM";
    const exactLocation = (formData.get("exactLocation") as string)?.trim();
    const shiftType = (formData.get("shiftType") as string)?.trim() || "DAY";

    const severity = (formData.get("severity") as string)?.trim() || "FIRST_AID";
    const injuryNature = (formData.get("injuryNature") as string)?.trim() || "NONE_NEAR_MISS";
    const bodyPartAffected = (formData.get("bodyPartAffected") as string)?.trim() || "NONE";

    const incidentDescription = (formData.get("incidentDescription") as string)?.trim();
    const immediateCauses = (formData.get("immediateCauses") as string)?.trim() || "UNSAFE_ACT";
    const rootCauses = (formData.get("rootCauses") as string)?.trim() || "SUPERVISORY_LAPSE";
    const correctiveActions = (formData.get("correctiveActions") as string)?.trim() || "Site safety inspection enforced.";
    const preventativeMeasures = (formData.get("preventativeMeasures") as string)?.trim() || "Tool-box briefing conducted.";

    const treatingHospital = (formData.get("treatingHospital") as string)?.trim() || null;
    const attendingPhysician = (formData.get("attendingPhysician") as string)?.trim() || null;
    const medicalCertificateNo = (formData.get("medicalCertificateNo") as string)?.trim() || null;

    const disabilityPercentageRaw = formData.get("disabilityPercentage");
    const disabilityPercentage = disabilityPercentageRaw ? Number(disabilityPercentageRaw) : 0;

    const lostWorkDaysRaw = formData.get("lostWorkDays");
    const lostWorkDays = lostWorkDaysRaw ? parseInt(String(lostWorkDaysRaw), 10) : 0;

    const safetyOfficerName = (formData.get("safetyOfficerName") as string)?.trim() || "Safety Inspector";
    const residentEngineerName = (formData.get("residentEngineerName") as string)?.trim() || "Resident Project Engineer";

    if (!employeeId || !incidentDateStr || !exactLocation || !incidentDescription) {
      return { success: false, message: "Employee, incident date, exact location, and description are mandatory." };
    }

    const incidentDate = new Date(incidentDateStr);
    if (isNaN(incidentDate.getTime())) {
      return { success: false, message: "Invalid incident date format." };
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
    const existing = await prisma.safetyIncident.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, message: "Safety incident not found." };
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
    const existing = await prisma.safetyIncident.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Incident record not found." };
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
    const existing = await prisma.safetyIncident.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Incident not found." };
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
