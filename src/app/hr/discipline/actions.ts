"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  generateDisciplinaryNumber,
  calculateAppealDeadline,
  calculateFineAmount,
} from "@/lib/statutoryDiscipline";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

export async function recordDisciplinaryHearing(
  formData: FormData
): Promise<{ success: boolean; message?: string; recordId?: string }> {
  try {
    const employeeId = (formData.get("employeeId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const incidentDateStr = (formData.get("incidentDate") as string)?.trim();
    const location = (formData.get("location") as string)?.trim();
    const offenseCategory = (formData.get("offenseCategory") as string)?.trim();
    const statutoryArticle = (formData.get("statutoryArticle") as string)?.trim();
    const offenseDetails = (formData.get("offenseDetails") as string)?.trim();
    const witnesses = (formData.get("witnesses") as string)?.trim() || null;
    const employeeStatement = (formData.get("employeeStatement") as string)?.trim() || null;
    const plea = (formData.get("plea") as string)?.trim() || "DENIED";
    const sanctionType = (formData.get("sanctionType") as string)?.trim();
    const fineAmountInput = formData.get("fineAmount");
    const fineDaysInput = formData.get("fineDays");
    const suspensionDaysInput = formData.get("suspensionDays");
    const committeeChair = (formData.get("committeeChair") as string)?.trim() || "Ato Solomon Girma";
    const unionRepName = (formData.get("unionRepName") as string)?.trim() || null;
    const hearingDateStr = (formData.get("hearingDate") as string)?.trim() || null;

    if (!employeeId || !incidentDateStr || !location || !offenseCategory || !statutoryArticle || !offenseDetails || !sanctionType) {
      return { success: false, message: "Missing required disciplinary hearing fields." };
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { id: true, employeeCode: true, firstName: true, lastName: true, basicSalary: true },
    });

    if (!employee) {
      return { success: false, message: "Employee not found." };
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
        committeeChair,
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

export async function updateDisciplinaryStatus(
  id: string,
  newStatus: string,
  remarks?: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const existing = await prisma.disciplinaryRecord.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, message: "Disciplinary record not found." };
    }

    const previousStatus = existing.status;

    await prisma.disciplinaryRecord.update({
      where: { id },
      data: {
        status: newStatus,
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
        entityId: id,
        changes: {
          previousStatus,
          newStatus,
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
    const existing = await prisma.disciplinaryRecord.findUnique({
      where: { id },
      select: { id: true, recordNo: true, employeeId: true, status: true },
    });

    if (!existing) {
      return { success: false, message: "Record not found." };
    }

    await prisma.disciplinaryRecord.delete({
      where: { id },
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
