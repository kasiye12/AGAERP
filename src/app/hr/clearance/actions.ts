"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  generateClearanceNumber,
  calculateStatutorySeverance,
  calculateStatutoryDailyWage,
} from "@/lib/statutoryClearance";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import {
  validateInput,
  validateFormData,
  InitiateClearanceSchema,
  UpdateClearanceSchema,
  ToggleDepartmentClearanceSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { checkUserProjectAccess } from "@/lib/projectAccess";

export async function initiateClearanceProcess(
  formData: FormData
): Promise<{ success: boolean; message?: string; clearanceId?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(InitiateClearanceSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      employeeId,
      projectId,
      terminationDate: terminationDateStr,
      terminationType,
      reasonDescription,
      unusedLeaveDays,
      noticeDays,
      deductions,
      jobSummary,
      conductGrade,
      certificateNotes,
    } = vResult.data;

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      return { success: false, message: "Employee record not found." };
    }

    if (auth.userId && projectId && projectId !== "NONE") {
      const access = await checkUserProjectAccess(auth.userId, projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    const terminationDate = new Date(terminationDateStr);
    const terminationDateEth = formatEthiopianDate(terminationDate);
    const hireDate = new Date(employee.hireDate);
    const basicSalary = Number(employee.basicSalary);

    const calc = calculateStatutorySeverance(
      basicSalary,
      hireDate,
      terminationDate,
      terminationType,
      {
        unusedLeaveDays: unusedLeaveDays ?? 0,
        noticeDays: noticeDays ?? 0,
        deductions: deductions ?? 0,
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

export async function updateClearanceRecord(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(UpdateClearanceSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      id,
      terminationDate: terminationDateStr,
      terminationType,
      reasonDescription,
      unusedLeaveDays,
      noticeDays,
      deductions,
      jobSummary,
      conductGrade,
      certificateNotes,
    } = vResult.data;

    const existing = await prisma.clearanceRecord.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, message: "Clearance record not found." };
    }

    if (auth.userId && existing.projectId) {
      const access = await checkUserProjectAccess(auth.userId, existing.projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    if (existing.status === "TERMINAL_PAY_DISBURSED") {
      return { success: false, message: "Cannot edit a clearance record after terminal benefits have been disbursed." };
    }

    const terminationDate = new Date(terminationDateStr);
    const terminationDateEth = formatEthiopianDate(terminationDate);
    const hireDate = new Date(existing.hireDateSnapshot || existing.employee.hireDate);
    const basicSalary = Number(existing.employee.basicSalary);

    const calc = calculateStatutorySeverance(
      basicSalary,
      hireDate,
      terminationDate,
      terminationType,
      {
        unusedLeaveDays: unusedLeaveDays ?? 0,
        noticeDays: noticeDays ?? 0,
        deductions: deductions ?? 0,
      }
    );

    await prisma.clearanceRecord.update({
      where: { id },
      data: {
        terminationDate,
        terminationDateEth,
        terminationType,
        reasonDescription: reasonDescription || null,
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
        jobSummary: jobSummary || existing.jobSummary,
        conductGrade,
        certificateNotes: certificateNotes || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_CLEARANCE_RECORD",
        entity: "ClearanceRecord",
        entityId: id,
        changes: {
          clearanceNo: existing.clearanceNo,
          employee: `${existing.employee.firstName} ${existing.employee.lastName}`,
          terminationType,
          netTerminalPay: calc.netTerminalPay,
        },
      },
    });

    revalidatePath("/hr/clearance");
    revalidatePath("/hr");
    revalidatePath(`/hr/employee/${existing.employeeId}`);

    return {
      success: true,
      message: `Clearance order ${existing.clearanceNo} updated successfully (Net Terminal Pay: ${calc.netTerminalPay.toLocaleString()} ETB).`,
    };
  } catch (error: any) {
    console.error("Error updating clearance record:", error);
    return { success: false, message: error.message || "Failed to update clearance record." };
  }
}

export async function toggleDepartmentClearance(
  clearanceId: string,
  departmentKey: "siteTools" | "store" | "fleet" | "finance" | "it" | "security",
  officerName: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateInput(ToggleDepartmentClearanceSchema, {
      clearanceId,
      departmentKey,
      officerName,
    });
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const existing = await prisma.clearanceRecord.findUnique({
      where: { id: clearanceId.trim() },
    });

    if (!existing) {
      return { success: false, message: "Clearance record not found." };
    }

    if (auth.userId && existing.projectId) {
      const access = await checkUserProjectAccess(auth.userId, existing.projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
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
      where: { id: clearanceId.trim() },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        action: "TOGGLE_DEPARTMENT_CLEARANCE",
        entity: "ClearanceRecord",
        entityId: clearanceId.trim(),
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
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!clearanceId || typeof clearanceId !== "string" || !clearanceId.trim()) {
      return { success: false, message: "Valid clearance ID is required." };
    }

    const existing = await prisma.clearanceRecord.findUnique({
      where: { id: clearanceId.trim() },
    });

    if (!existing) {
      return { success: false, message: "Clearance record not found." };
    }

    if (auth.userId && existing.projectId) {
      const access = await checkUserProjectAccess(auth.userId, existing.projectId);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    await prisma.clearanceRecord.update({
      where: { id: clearanceId.trim() },
      data: {
        status: "TERMINAL_PAY_DISBURSED",
        disbursedAt: new Date(),
        approvedBy: approvedBy || "Finance Controller",
      },
    });

    // 1. Update Employee status to TERMINATED
    await prisma.employee.update({
      where: { id: existing.employeeId },
      data: { status: "TERMINATED" },
    });

    // 2. Settle active employee loans if deductions were allocated
    if (Number(existing.deductions) > 0) {
      const activeLoans = await prisma.employeeLoan.findMany({
        where: {
          employeeId: existing.employeeId,
          status: "ACTIVE",
        },
        include: {
          installments: {
            where: { status: "PENDING" },
            orderBy: { installmentNo: "asc" },
          },
        },
      });

      let remainingDeduction = Number(existing.deductions);

      for (const loan of activeLoans) {
        if (remainingDeduction <= 0) break;
        const loanBalance = Number(loan.outstandingBalance);
        const settleAmount = Math.min(loanBalance, remainingDeduction);

        if (settleAmount > 0) {
          const repCount = await prisma.employeeLoanRepayment.count();
          const repaymentNo = `REP-CLR-${String(repCount + 1).padStart(4, "0")}`;

          await prisma.employeeLoanRepayment.create({
            data: {
              repaymentNo,
              loanId: loan.id,
              amount: settleAmount,
              repaymentDate: new Date(),
              repaymentType: "TERMINATION_CLEARANCE",
              paymentReference: `Clearance No: ${existing.clearanceNo}`,
              recordedBy: approvedBy || "Finance Controller",
              notes: "Settled via terminal benefit exit clearance deductions.",
            },
          });

          const newBalance = Math.max(0, loanBalance - settleAmount);
          const newTotalPaid = Number(loan.totalPaid) + settleAmount;

          await prisma.employeeLoan.update({
            where: { id: loan.id },
            data: {
              outstandingBalance: newBalance,
              totalPaid: newTotalPaid,
              status: newBalance <= 0 ? "COMPLETED" : "ACTIVE",
            },
          });

          if (newBalance <= 0) {
            await prisma.employeeLoanInstallment.updateMany({
              where: { loanId: loan.id, status: "PENDING" },
              data: { status: "PAID", paidAt: new Date() },
            });
          }

          remainingDeduction -= settleAmount;
        }
      }
    }

    await prisma.auditLog.create({
      data: {
        action: "DISBURSE_TERMINAL_BENEFIT",
        entity: "ClearanceRecord",
        entityId: clearanceId.trim(),
        changes: {
          netTerminalPay: Number(existing.netTerminalPay),
          approvedBy,
          employeeTerminated: true,
        },
      },
    });

    revalidatePath("/hr/clearance");
    revalidatePath("/hr/loans");
    revalidatePath("/hr/directory");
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
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, message: "Valid clearance ID is required." };
    }

    const existing = await prisma.clearanceRecord.findUnique({
      where: { id: id.trim() },
      select: { id: true, clearanceNo: true, employeeId: true, projectId: true },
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
