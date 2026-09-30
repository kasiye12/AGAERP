"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  generateClearanceNumber,
  calculateStatutorySeverance,
  calculateStatutoryDailyWage,
} from "@/lib/statutoryClearance";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

export async function initiateClearanceProcess(
  formData: FormData
): Promise<{ success: boolean; message?: string; clearanceId?: string }> {
  try {
    const employeeId = (formData.get("employeeId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const terminationDateStr = (formData.get("terminationDate") as string)?.trim();
    const terminationType = (formData.get("terminationType") as string)?.trim();
    const reasonDescription = (formData.get("reasonDescription") as string)?.trim() || null;
    const unusedLeaveDaysInput = formData.get("unusedLeaveDays");
    const noticeDaysInput = formData.get("noticeDays");
    const deductionsInput = formData.get("deductions");
    const jobSummary = (formData.get("jobSummary") as string)?.trim() || null;
    const conductGrade = (formData.get("conductGrade") as string)?.trim() || "EXCELLENT";
    const certificateNotes = (formData.get("certificateNotes") as string)?.trim() || null;

    if (!employeeId || !terminationDateStr || !terminationType) {
      return { success: false, message: "Missing required clearance fields." };
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      return { success: false, message: "Employee record not found." };
    }

    const terminationDate = new Date(terminationDateStr);
    const terminationDateEth = formatEthiopianDate(terminationDate);
    const hireDate = new Date(employee.hireDate);
    const basicSalary = Number(employee.basicSalary);

    const unusedLeaveDays = unusedLeaveDaysInput ? Number(unusedLeaveDaysInput) : 0;
    const noticeDays = noticeDaysInput ? Number(noticeDaysInput) : 0;
    const deductions = deductionsInput ? Number(deductionsInput) : 0;

    const calc = calculateStatutorySeverance(
      basicSalary,
      hireDate,
      terminationDate,
      terminationType,
      {
        unusedLeaveDays,
        noticeDays,
        deductions,
      }
    );

    const count = await prisma.clearanceRecord.count();
    const clearanceNo = generateClearanceNumber(count + 1);

    const record = await prisma.clearanceRecord.create({
      data: {
        clearanceNo,
        employeeId,
        projectId,
        terminationDate,
        terminationDateEth,
        terminationType,
        reasonDescription,
        hireDateSnapshot: hireDate,
        tenureYears: calc.tenureYears,
        tenureMonths: calc.tenureMonths,
        dailyWage: calc.dailyWage,
        severanceDays: calc.severanceDays,
        severancePay: calc.severancePay,
        unusedLeaveDays: calc.unusedLeaveDays,
        unusedLeavePayout: calc.unusedLeavePayout,
        noticePay: calc.noticePay,
        grossTerminalBenefit: calc.grossTerminalBenefit,
        deductions: calc.deductions,
        netTerminalPay: calc.netTerminalPay,
        jobSummary: jobSummary || `Served with distinction as ${employee.position} in the ${employee.department} department.`,
        conductGrade,
        certificateNotes,
        status: "CLEARANCE_IN_PROGRESS",
      },
    });

    // Update employee status to TERMINATED
    await prisma.employee.update({
      where: { id: employeeId },
      data: { status: "TERMINATED" },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: "INITIATE_CLEARANCE_ORDER",
        entity: "ClearanceRecord",
        entityId: record.id,
        changes: {
          clearanceNo,
          employee: `${employee.firstName} ${employee.lastName}`,
          terminationType,
          netTerminalPay: calc.netTerminalPay,
        },
      },
    });

    revalidatePath("/hr/clearance");
    revalidatePath("/hr");
    revalidatePath(`/hr/employee/${employeeId}`);
    revalidatePath("/hr/directory");

    return {
      success: true,
      message: `Clearance order ${clearanceNo} successfully initiated.`,
      clearanceId: record.id,
    };
  } catch (error: any) {
    console.error("Error initiating clearance:", error);
    return { success: false, message: error.message || "Failed to initiate clearance order." };
  }
}

export async function toggleDepartmentClearance(
  clearanceId: string,
  departmentKey: "siteTools" | "store" | "fleet" | "finance" | "it" | "security",
  officerName: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const existing = await prisma.clearanceRecord.findUnique({
      where: { id: clearanceId },
    });

    if (!existing) {
      return { success: false, message: "Clearance record not found." };
    }

    const fieldMap: Record<
      string,
      { clearedField: string; officerField: string; dateField: string }
    > = {
      siteTools: { clearedField: "siteToolsCleared", officerField: "siteToolsOfficer", dateField: "siteToolsDate" },
      store: { clearedField: "storeInventoryCleared", officerField: "storeKeeperOfficer", dateField: "storeKeeperDate" },
      fleet: { clearedField: "fleetTransportCleared", officerField: "fleetOfficer", dateField: "fleetDate" },
      finance: { clearedField: "financeSettled", officerField: "financeOfficer", dateField: "financeDate" },
      it: { clearedField: "itAccessRevoked", officerField: "itOfficer", dateField: "itDate" },
      security: { clearedField: "securityPassReturned", officerField: "securityOfficer", dateField: "securityDate" },
    };

    const target = fieldMap[departmentKey];
    if (!target) {
      return { success: false, message: "Invalid department key." };
    }

    const currentCleared = (existing as any)[target.clearedField] as boolean;
    const newCleared = !currentCleared;

    const updateData: any = {
      [target.clearedField]: newCleared,
      [target.officerField]: newCleared ? officerName || "Authorized Signatory" : null,
      [target.dateField]: newCleared ? new Date() : null,
    };

    // Check if all 6 departments are now cleared
    const updatedRecordPreview = {
      ...existing,
      ...updateData,
    };

    const allCleared =
      updatedRecordPreview.siteToolsCleared &&
      updatedRecordPreview.storeInventoryCleared &&
      updatedRecordPreview.fleetTransportCleared &&
      updatedRecordPreview.financeSettled &&
      updatedRecordPreview.itAccessRevoked &&
      updatedRecordPreview.securityPassReturned;

    if (allCleared && existing.status === "CLEARANCE_IN_PROGRESS") {
      updateData.status = "DEPARTMENTALLY_CLEARED";
    } else if (!allCleared && existing.status === "DEPARTMENTALLY_CLEARED") {
      updateData.status = "CLEARANCE_IN_PROGRESS";
    }

    await prisma.clearanceRecord.update({
      where: { id: clearanceId },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        action: "TOGGLE_DEPARTMENT_CLEARANCE",
        entity: "ClearanceRecord",
        entityId: clearanceId,
        changes: {
          department: departmentKey,
          cleared: newCleared,
          officerName,
        },
      },
    });

    revalidatePath("/hr/clearance");
    revalidatePath("/hr");
    revalidatePath(`/hr/employee/${existing.employeeId}`);

    return {
      success: true,
      message: `${departmentKey} clearance ${newCleared ? "signed off" : "revoked"}.`,
    };
  } catch (error: any) {
    console.error("Error toggling department clearance:", error);
    return { success: false, message: error.message || "Failed to update clearance status." };
  }
}

export async function disburseTerminalBenefit(
  clearanceId: string,
  approvedBy: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const existing = await prisma.clearanceRecord.findUnique({
      where: { id: clearanceId },
    });

    if (!existing) {
      return { success: false, message: "Clearance record not found." };
    }

    await prisma.clearanceRecord.update({
      where: { id: clearanceId },
      data: {
        status: "TERMINAL_PAY_DISBURSED",
        disbursedAt: new Date(),
        approvedBy: approvedBy || "Finance Controller",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "DISBURSE_TERMINAL_BENEFIT",
        entity: "ClearanceRecord",
        entityId: clearanceId,
        changes: {
          netTerminalPay: Number(existing.netTerminalPay),
          approvedBy,
        },
      },
    });

    revalidatePath("/hr/clearance");
    revalidatePath("/hr");
    revalidatePath(`/hr/employee/${existing.employeeId}`);

    return { success: true, message: `Terminal benefit payment disbursed and certified.` };
  } catch (error: any) {
    console.error("Error disbursing terminal benefit:", error);
    return { success: false, message: error.message || "Failed to disburse terminal benefit." };
  }
}

export async function deleteClearanceRecord(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const existing = await prisma.clearanceRecord.findUnique({
      where: { id },
      select: { id: true, clearanceNo: true, employeeId: true },
    });

    if (!existing) {
      return { success: false, message: "Record not found." };
    }

    await prisma.clearanceRecord.delete({
      where: { id },
    });

    // Check if employee has any other clearance records, if not restore to ACTIVE
    const remainingCount = await prisma.clearanceRecord.count({
      where: { employeeId: existing.employeeId },
    });

    if (remainingCount === 0) {
      await prisma.employee.update({
        where: { id: existing.employeeId },
        data: { status: "ACTIVE" },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "DELETE_CLEARANCE_RECORD",
        entity: "ClearanceRecord",
        entityId: id,
        changes: { clearanceNo: existing.clearanceNo },
      },
    });

    revalidatePath("/hr/clearance");
    revalidatePath("/hr");
    revalidatePath(`/hr/employee/${existing.employeeId}`);
    revalidatePath("/hr/directory");

    return { success: true, message: "Clearance record safely deleted." };
  } catch (error: any) {
    console.error("Error deleting clearance record:", error);
    return { success: false, message: error.message || "Failed to delete clearance record." };
  }
}
