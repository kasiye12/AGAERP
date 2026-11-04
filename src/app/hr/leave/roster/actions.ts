"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  calculateAnnualLeaveRosterEntitlement,
  generateRosterNumber,
  STAGGERED_LEAVE_BATCHES,
} from "@/lib/statutoryLeaveRoster";
import {
  validateInput,
  validateFormData,
  CreateLeaveRosterSchema,
  PostponeAnnualLeaveSchema,
  EndorseRosterSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { checkUserProjectAccess } from "@/lib/projectAccess";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function createLeaveRosterEntry(
  formData: FormData
): Promise<{ success: boolean; message?: string; rosterNo?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_LEAVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(CreateLeaveRosterSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      employeeId,
      projectId,
      calendarYear,
      calendarYearEth,
      staggeredBatch,
      scheduledStart: scheduledStartStr,
      scheduledEnd: scheduledEndStr,
      reliefEmployeeId,
      handoverPlan,
      supervisorName,
    } = vResult.data;

    const scheduledStart = new Date(scheduledStartStr);
    const scheduledEnd = new Date(scheduledEndStr);

    if (auth.userId && projectId && projectId !== "NONE") {
      const access = await checkUserProjectAccess(auth.userId, projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      return { success: false, message: "Selected employee not found in database." };
    }

    let reliefEmployeeName: string | null = null;
    if (reliefEmployeeId) {
      const relief = await prisma.employee.findUnique({
        where: { id: reliefEmployeeId },
      });
      if (relief) {
        reliefEmployeeName = `${relief.firstName} ${relief.lastName} (${relief.employeeCode})`;
      }
    }

    // Check if roster entry already exists for this employee in this calendar year
    const existing = await prisma.annualLeaveRoster.findFirst({
      where: { employeeId, calendarYear },
    });
    if (existing) {
      return {
        success: false,
        message: `Employee ${employee.firstName} ${employee.lastName} already has a scheduled roster entry (${existing.rosterNo}) for year ${calendarYear}.`,
      };
    }

    // Compute statutory entitlement under Article 77
    const entitlement = calculateAnnualLeaveRosterEntitlement(
      employee.hireDate,
      scheduledStart,
      0
    );

    const diffDays = Math.ceil((scheduledEnd.getTime() - scheduledStart.getTime()) / (1000 * 3600 * 24)) + 1;

    // Sequence for Roster Number
    const count = await prisma.annualLeaveRoster.count();
    const rosterNo = generateRosterNumber(count + 1);

    const entry = await prisma.annualLeaveRoster.create({
      data: {
        rosterNo,
        employeeId,
        projectId,
        calendarYear,
        calendarYearEth: calendarYearEth || "2016/2017 ዓ.ም",
        department: employee.department,
        hireDateSnapshot: employee.hireDate,
        tenureYears: entitlement.tenureYears,
        baseStatutoryDays: entitlement.baseStatutoryDays,
        serviceIncrementDays: entitlement.serviceIncrementDays,
        statutoryDays: entitlement.statutoryDays,
        carriedOverDays: 0,
        totalEntitlementDays: entitlement.totalEntitlementDays,
        staggeredBatch: staggeredBatch ?? undefined,
        scheduledStart,
        scheduledEnd,
        scheduledDurationDays: diffDays,
        reliefEmployeeId,
        reliefEmployeeName,
        handoverPlan,
        status: "DRAFT_PROPOSED",
        supervisorName,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_ANNUAL_LEAVE_ROSTER_ENTRY",
        entity: "AnnualLeaveRoster",
        entityId: entry.id,
        changes: {
          rosterNo,
          employee: `${employee.firstName} ${employee.lastName} (${employee.employeeCode})`,
          department: employee.department,
          calendarYear,
          staggeredBatch,
          statutoryDays: entitlement.statutoryDays,
          scheduledDays: diffDays,
        },
      },
    });

    safeRevalidate("/hr/leave/roster");
    safeRevalidate("/hr/leave");
    safeRevalidate(`/hr/employee/${employeeId}`);

    return {
      success: true,
      rosterNo,
      message: `Annual leave roster entry (${rosterNo}) scheduled for ${employee.firstName} ${employee.lastName}. (${entitlement.statutoryDays} working days entitlement).`,
    };
  } catch (error: any) {
    console.error("Error creating annual leave roster entry:", error);
    return { success: false, message: error.message || "Failed to schedule annual leave roster entry." };
  }
}

export async function postponeAnnualLeave(
  id: string,
  postponementReason: "OPERATIONAL_REQUIREMENT" | "EMPLOYEE_REQUEST",
  postponedToDateStr: string,
  postponementJustification: string,
  approvedBy: string = "Resident Engineer / HR Manager"
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_LEAVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateInput(PostponeAnnualLeaveSchema, {
      id,
      postponementReason,
      postponedToDateStr,
      postponementJustification,
      approvedBy,
    });
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const existing = await prisma.annualLeaveRoster.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, message: "Leave roster entry not found." };
    }

    if (auth.userId && existing.projectId) {
      const access = await checkUserProjectAccess(auth.userId, existing.projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    if (existing.consecutivePostponementYears >= 2) {
      return {
        success: false,
        message: "CRITICAL STATUTORY VIOLATION: Under Article 79(3), annual leave cannot be delayed for more than 2 years. Leave must be granted immediately.",
      };
    }

    const postponedToDate = new Date(postponedToDateStr);
    if (isNaN(postponedToDate.getTime())) {
      return { success: false, message: "Invalid postponement target date." };
    }

    const newPostponementYears = existing.consecutivePostponementYears + 1;

    await prisma.annualLeaveRoster.update({
      where: { id },
      data: {
        isPostponed: true,
        postponementReason,
        postponementJustification,
        postponedToDate,
        postponementApprovedBy: approvedBy,
        consecutivePostponementYears: newPostponementYears,
        status: "POSTPONED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "POSTPONE_ANNUAL_LEAVE_ARTICLE_79",
        entity: "AnnualLeaveRoster",
        entityId: id,
        changes: {
          rosterNo: existing.rosterNo,
          employee: `${existing.employee.firstName} ${existing.employee.lastName}`,
          postponementReason,
          postponedToDate: postponedToDateStr,
          consecutivePostponementYears: newPostponementYears,
          approvedBy,
        },
      },
    });

    safeRevalidate("/hr/leave/roster");
    safeRevalidate(`/hr/employee/${existing.employeeId}`);

    return {
      success: true,
      message: `Annual leave ${existing.rosterNo} postponed under Article 79. (Postponement count: ${newPostponementYears}/2 years).`,
    };
  } catch (error: any) {
    console.error("Error postponing annual leave:", error);
    return { success: false, message: error.message || "Failed to postpone leave." };
  }
}

export async function endorseRosterEntry(
  id: string,
  status: "SUPERVISOR_ENDORSED" | "HR_APPROVED" | "COMPLETED_TAKEN",
  endorserName: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "HRM_APPROVE_LEAVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateInput(EndorseRosterSchema, {
      id,
      status,
      endorserName,
    });
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const existing = await prisma.annualLeaveRoster.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Roster entry not found." };
    }

    if (auth.userId && existing.projectId) {
      const access = await checkUserProjectAccess(auth.userId, existing.projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    const dataToUpdate: any = { status };
    if (status === "SUPERVISOR_ENDORSED") {
      dataToUpdate.supervisorName = endorserName;
    } else if (status === "HR_APPROVED") {
      dataToUpdate.hrApproverName = endorserName;
    }

    await prisma.annualLeaveRoster.update({
      where: { id },
      data: dataToUpdate,
    });

    await prisma.auditLog.create({
      data: {
        action: "ENDORSE_ANNUAL_LEAVE_ROSTER",
        entity: "AnnualLeaveRoster",
        entityId: id,
        changes: {
          rosterNo: existing.rosterNo,
          previousStatus: existing.status,
          newStatus: status,
          endorserName,
        },
      },
    });

    safeRevalidate("/hr/leave/roster");

    return {
      success: true,
      message: `Roster entry ${existing.rosterNo} updated to ${status}.`,
    };
  } catch (error: any) {
    console.error("Error endorsing roster entry:", error);
    return { success: false, message: error.message || "Failed to endorse roster entry." };
  }
}

export async function deleteRosterEntry(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_LEAVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, message: "Valid roster entry ID is required." };
    }

    const existing = await prisma.annualLeaveRoster.findUnique({
      where: { id: id.trim() },
    });

    if (!existing) {
      return { success: false, message: "Roster entry not found." };
    }

    if (auth.userId && existing.projectId) {
      const access = await checkUserProjectAccess(auth.userId, existing.projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    if (existing.status === "COMPLETED_TAKEN") {
      return { success: false, message: "Cannot delete a completed annual vacation entry." };
    }

    await prisma.annualLeaveRoster.delete({
      where: { id: id.trim() },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_ANNUAL_LEAVE_ROSTER",
        entity: "AnnualLeaveRoster",
        entityId: id,
        changes: {
          rosterNo: existing.rosterNo,
          employeeId: existing.employeeId,
        },
      },
    });

    safeRevalidate("/hr/leave/roster");

    return {
      success: true,
      message: `Roster entry ${existing.rosterNo} removed from schedule.`,
    };
  } catch (error: any) {
    console.error("Error deleting roster entry:", error);
    return { success: false, message: error.message || "Failed to delete roster entry." };
  }
}

/**
 * Automatically creates draft vacation schedules for all unscheduled employees in a department,
 * balancing them evenly across Q1, Q2, Q3, and Q4 batches under Article 78.
 */
export async function autoGenerateDepartmentRoster(
  department: string,
  calendarYear: number = new Date().getFullYear(),
  calendarYearEth: string = "2016/2017 ዓ.ም"
): Promise<{ success: boolean; message: string; count: number }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_LEAVE");
    if (!auth.allowed) {
      return { success: false, count: 0, message: auth.message || "Unauthorized to generate department roster." };
    }

    if (!department || typeof department !== "string" || !department.trim()) {
      return { success: false, count: 0, message: "Valid department is required." };
    }
    const employees = await prisma.employee.findMany({
      where: {
        status: { in: ["ACTIVE", "ON_LEAVE"] },
        ...(department !== "ALL" ? { department } : {}),
      },
    });

    let generatedCount = 0;
    const batches = ["BATCH_Q1", "BATCH_Q2", "BATCH_Q3", "BATCH_Q4"];

    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i];
      const existing = await prisma.annualLeaveRoster.findFirst({
        where: { employeeId: emp.id, calendarYear },
      });
      if (existing) continue;

      const batch = batches[i % batches.length];
      const entitlement = calculateAnnualLeaveRosterEntitlement(emp.hireDate, new Date());

      // Approximate quarterly vacation dates
      let startMonth = 1; // Jan
      if (batch === "BATCH_Q2") startMonth = 4;
      if (batch === "BATCH_Q3") startMonth = 7;
      if (batch === "BATCH_Q4") startMonth = 10;

      const start = new Date(calendarYear, startMonth - 1, 10);
      const end = new Date(start);
      end.setDate(start.getDate() + entitlement.statutoryDays);

      const count = await prisma.annualLeaveRoster.count();
      const rosterNo = generateRosterNumber(count + 1);

      await prisma.annualLeaveRoster.create({
        data: {
          rosterNo,
          employeeId: emp.id,
          projectId: emp.projectId,
          calendarYear,
          calendarYearEth,
          department: emp.department,
          hireDateSnapshot: emp.hireDate,
          tenureYears: entitlement.tenureYears,
          baseStatutoryDays: entitlement.baseStatutoryDays,
          serviceIncrementDays: entitlement.serviceIncrementDays,
          statutoryDays: entitlement.statutoryDays,
          carriedOverDays: 0,
          totalEntitlementDays: entitlement.totalEntitlementDays,
          staggeredBatch: batch,
          scheduledStart: start,
          scheduledEnd: end,
          scheduledDurationDays: entitlement.statutoryDays,
          status: "DRAFT_PROPOSED",
          remarks: `Auto-generated balanced departmental schedule under Article 78.`,
        },
      });
      generatedCount++;
    }

    safeRevalidate("/hr/leave/roster");

    return {
      success: true,
      count: generatedCount,
      message: `Successfully generated ${generatedCount} annual leave roster entries for ${department} (${calendarYear}).`,
    };
  } catch (error: any) {
    console.error("Error auto-generating department roster:", error);
    return { success: false, count: 0, message: error.message || "Failed to auto-generate roster." };
  }
}
