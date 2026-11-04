"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  generateDisciplinaryNumber,
  calculateAppealDeadline,
  calculateFineAmount,
} from "@/lib/statutoryDiscipline";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { validateFormData, RecordDisciplinaryHearingSchema, UpdateDisciplinaryHearingSchema } from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { checkUserProjectAccess } from "@/lib/projectAccess";

export async function recordDisciplinaryHearing(
  formData: FormData
): Promise<{ success: boolean; message?: string; recordId?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(RecordDisciplinaryHearingSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      employeeId,
      projectId,
      incidentDate: incidentDateStr,
      location,
      offenseCategory,
      statutoryArticle,
      offenseDetails,
      witnesses,
      employeeStatement,
      plea,
      sanctionType,
      fineAmount: fineAmountInput,
      fineDays: fineDaysInput,
      suspensionDays: suspensionDaysInput,
      committeeChair,
      unionRepName,
      hearingDate: hearingDateStr,
    } = vResult.data;

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { id: true, employeeCode: true, firstName: true, lastName: true, basicSalary: true },
    });

    if (!employee) {
      return { success: false, message: "Employee not found." };
    }

    if (auth.userId && projectId && projectId !== "NONE") {
      const access = await checkUserProjectAccess(auth.userId, projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    const incidentDate = new Date(incidentDateStr);
    const incidentDateEth = formatEthiopianDate(incidentDate);
    const effectiveDate = new Date();
    const appealDeadline = calculateAppealDeadline(effectiveDate);
    const hearingDate = hearingDateStr ? new Date(hearingDateStr) : new Date();

    const count = await prisma.disciplinaryRecord.count();
    const recordNo = generateDisciplinaryNumber(count + 1);

    // Compute fine if fine days were specified
    let fineAmount = fineAmountInput ? Number(fineAmountInput) : 0;
    if ((!fineAmount || fineAmount === 0) && fineDaysInput && Number(fineDaysInput) > 0) {
      fineAmount = calculateFineAmount(Number(employee.basicSalary), Number(fineDaysInput));
    }

    const suspensionDays = suspensionDaysInput ? parseInt(String(suspensionDaysInput), 10) : 0;

    const record = await prisma.disciplinaryRecord.create({
      data: {
        recordNo,
        employeeId,
        projectId,
        incidentDate,
        incidentDateEth,
        location,
        offenseCategory,
        statutoryArticle,
        offenseDetails,
        witnesses,
        employeeStatement,
        plea,
        sanctionType,
        fineAmount: fineAmount > 0 ? fineAmount : null,
        suspensionDays: suspensionDays > 0 ? suspensionDays : null,
        committeeChair: committeeChair || "Ato Solomon Girma",
        unionRepName,
        status: sanctionType === "SUMMARY_DISMISSAL" ? "SANCTION_APPROVED" : "ACTIVE",
        hearingDate,
        effectiveDate,
        appealDeadline,
      },
    });

    // Update employee disciplinary metrics and termination status if dismissal
    await prisma.employee.update({
      where: { id: employeeId },
      data: {
        disciplinaryCount: { increment: 1 },
        ...(sanctionType === "SUMMARY_DISMISSAL" ? { status: "TERMINATED" } : {}),
      },
    });

    // Audit Log
    await prisma.auditLog.create({
      data: {
        action: "RECORD_DISCIPLINARY_ORDER",
        entity: "DisciplinaryRecord",
        entityId: record.id,
        changes: {
          recordNo,
          employee: `${employee.firstName} ${employee.lastName}`,
          sanctionType,
          statutoryArticle,
          fineAmount,
        },
      },
    });

    revalidatePath("/hr/discipline");
    revalidatePath("/hr");
    revalidatePath(`/hr/employee/${employeeId}`);
    revalidatePath("/hr/directory");

    return { success: true, message: `Disciplinary order ${recordNo} successfully issued.`, recordId: record.id };
  } catch (error: any) {
    console.error("Error recording disciplinary hearing:", error);
    return { success: false, message: error.message || "Failed to record disciplinary order." };
  }
}

export async function updateDisciplinaryRecord(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(UpdateDisciplinaryHearingSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      id,
      incidentDate: incidentDateStr,
      location,
      offenseCategory,
      statutoryArticle,
      offenseDetails,
      witnesses,
      employeeStatement,
      plea,
      sanctionType,
      fineAmount: fineAmountInput,
      fineDays: fineDaysInput,
      suspensionDays: suspensionDaysInput,
      committeeChair,
      unionRepName,
      hearingDate: hearingDateStr,
    } = vResult.data;

    const existing = await prisma.disciplinaryRecord.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, message: "Disciplinary record not found." };
    }

    if (auth.userId && existing.projectId) {
      const access = await checkUserProjectAccess(auth.userId, existing.projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    const incidentDate = new Date(incidentDateStr);
    const incidentDateEth = formatEthiopianDate(incidentDate);
    const hearingDate = hearingDateStr ? new Date(hearingDateStr) : existing.hearingDate;

    let fineAmount = fineAmountInput ? Number(fineAmountInput) : 0;
    if ((!fineAmount || fineAmount === 0) && fineDaysInput && Number(fineDaysInput) > 0) {
      fineAmount = calculateFineAmount(Number(existing.employee.basicSalary), Number(fineDaysInput));
    }

    const suspensionDays = suspensionDaysInput ? parseInt(String(suspensionDaysInput), 10) : 0;

    await prisma.disciplinaryRecord.update({
      where: { id },
      data: {
        incidentDate,
        incidentDateEth,
        location,
        offenseCategory,
        statutoryArticle,
        offenseDetails,
        witnesses: witnesses || null,
        employeeStatement: employeeStatement || null,
        plea,
        sanctionType,
        fineAmount: fineAmount > 0 ? fineAmount : null,
        suspensionDays: suspensionDays > 0 ? suspensionDays : null,
        committeeChair: committeeChair || existing.committeeChair,
        unionRepName: unionRepName || null,
        hearingDate,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_DISCIPLINARY_RECORD",
        entity: "DisciplinaryRecord",
        entityId: id,
        changes: {
          recordNo: existing.recordNo,
          employee: `${existing.employee.firstName} ${existing.employee.lastName}`,
          sanctionType,
          statutoryArticle,
          fineAmount,
        },
      },
    });

    revalidatePath("/hr/discipline");
    revalidatePath("/hr");
    revalidatePath(`/hr/employee/${existing.employeeId}`);

    return {
      success: true,
      message: `Disciplinary order ${existing.recordNo} updated successfully.`,
    };
  } catch (error: any) {
    console.error("Error updating disciplinary record:", error);
    return { success: false, message: error.message || "Failed to update disciplinary record." };
  }
}

export async function updateDisciplinaryStatus(
  id: string,
  newStatus: string,
  remarks?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim() || !newStatus || typeof newStatus !== "string") {
      return { success: false, message: "Valid record ID and new status are required." };
    }

    const existing = await prisma.disciplinaryRecord.findUnique({
      where: { id: id.trim() },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, message: "Disciplinary record not found." };
    }

    if (auth.userId && existing.projectId) {
      const access = await checkUserProjectAccess(auth.userId, existing.projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    const previousStatus = existing.status;

    await prisma.disciplinaryRecord.update({
      where: { id: id.trim() },
      data: {
        status: newStatus.trim(),
      },
    });

    // If exonerated, decrement the employee's disciplinaryCount
    if (newStatus === "CLEARED_EXONERATED" && previousStatus !== "CLEARED_EXONERATED") {
      await prisma.employee.update({
        where: { id: existing.employeeId },
        data: {
          disciplinaryCount: { decrement: 1 },
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_DISCIPLINARY_STATUS",
        entity: "DisciplinaryRecord",
        entityId: id.trim(),
        changes: {
          previousStatus,
          newStatus: newStatus.trim(),
          remarks: remarks || null,
        },
      },
    });

    revalidatePath("/hr/discipline");
    revalidatePath("/hr");
    revalidatePath(`/hr/employee/${existing.employeeId}`);

    return { success: true, message: `Disciplinary case status updated to ${newStatus}.` };
  } catch (error: any) {
    console.error("Error updating disciplinary status:", error);
    return { success: false, message: error.message || "Failed to update case status." };
  }
}

export async function deleteDisciplinaryRecord(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, message: "Valid record ID is required." };
    }

    const existing = await prisma.disciplinaryRecord.findUnique({
      where: { id: id.trim() },
      select: { id: true, recordNo: true, employeeId: true, status: true, projectId: true },
    });

    if (!existing) {
      return { success: false, message: "Record not found." };
    }

    if (auth.userId && existing.projectId) {
      const access = await checkUserProjectAccess(auth.userId, existing.projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    await prisma.disciplinaryRecord.delete({
      where: { id: id.trim() },
    });

    // Decrement disciplinaryCount
    if (existing.status !== "CLEARED_EXONERATED") {
      await prisma.employee.update({
        where: { id: existing.employeeId },
        data: {
          disciplinaryCount: { decrement: 1 },
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "DELETE_DISCIPLINARY_RECORD",
        entity: "DisciplinaryRecord",
        entityId: id,
        changes: { recordNo: existing.recordNo },
      },
    });

    revalidatePath("/hr/discipline");
    revalidatePath("/hr");
    revalidatePath(`/hr/employee/${existing.employeeId}`);

    return { success: true, message: "Disciplinary record safely deleted." };
  } catch (error: any) {
    console.error("Error deleting disciplinary record:", error);
    return { success: false, message: error.message || "Failed to delete record." };
  }
}
