"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  calculateStatutoryOvertime,
  calculateRegularHourlyRate,
  generateTimesheetNumber,
} from "@/lib/statutoryOvertime";
import { validateFormData, RecordMonthlyTimesheetSchema, UpdateTimesheetSchema } from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { calculateUnifiedEthiopianPayroll } from "@/lib/ethiopianPayrollTax";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function recordMonthlyTimesheet(
  formData: FormData
): Promise<{ success: boolean; message?: string; timesheetNo?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(RecordMonthlyTimesheetSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      employeeId,
      projectId,
      month,
      year,
      periodName: inputPeriodName,
      scheduledDays,
      daysPresent,
      daysOnLeave,
      daysAbsent,
      regularHours,
      dayOtHours,
      nightOtHours,
      restDayOtHours,
      holidayOtHours,
      workLocation,
      dutyDescription,
      timekeeperName,
      supervisorName,
      remarks,
    } = vResult.data;

    const periodName = inputPeriodName || `Month ${month} / ${year}`;

    if (auth.userId && projectId && projectId !== "NONE") {
      const taskAccess = await requireProjectTaskAccess(auth.userId, projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      return { success: false, message: "Employee not found." };
    }

    const basicSalary = Number(employee.basicSalary);
    const overtimeCalc = calculateStatutoryOvertime(basicSalary, {
      dayOtHours,
      nightOtHours,
      restDayOtHours,
      holidayOtHours,
    });

    // Check existing timesheet for employee + month + year
    const existing = await prisma.timeSheet.findUnique({
      where: {
        employeeId_month_year: {
          employeeId,
          month,
          year,
        },
      },
    });

    let timesheetNo: string;
    let timesheetId: string;

    if (existing) {
      timesheetNo = existing.timesheetNo;
      timesheetId = existing.id;

      await prisma.timeSheet.update({
        where: { id: existing.id },
        data: {
          projectId,
          periodName,
          scheduledDays,
          daysPresent,
          daysOnLeave,
          daysAbsent,
          regularHours,
          dayOtHours,
          nightOtHours,
          restDayOtHours,
          holidayOtHours,
          totalOtHours: overtimeCalc.totalRawOtHours,
          hourlyRate: overtimeCalc.hourlyRate,
          dayOtPay: overtimeCalc.tiers.day.totalPay,
          nightOtPay: overtimeCalc.tiers.night.totalPay,
          restDayOtPay: overtimeCalc.tiers.restDay.totalPay,
          holidayOtPay: overtimeCalc.tiers.holiday.totalPay,
          grossOtPay: overtimeCalc.grossOtPay,
          workLocation,
          dutyDescription,
          timekeeperName,
          supervisorName,
          remarks,
          status: "APPROVED",
        },
      });
    } else {
      const count = await prisma.timeSheet.count();
      timesheetNo = generateTimesheetNumber(count + 1);

      const created = await prisma.timeSheet.create({
        data: {
          timesheetNo,
          employeeId,
          projectId,
          month,
          year,
          periodName,
          scheduledDays,
          daysPresent,
          daysOnLeave,
          daysAbsent,
          regularHours,
          dayOtHours,
          nightOtHours,
          restDayOtHours,
          holidayOtHours,
          totalOtHours: overtimeCalc.totalRawOtHours,
          hourlyRate: overtimeCalc.hourlyRate,
          dayOtPay: overtimeCalc.tiers.day.totalPay,
          nightOtPay: overtimeCalc.tiers.night.totalPay,
          restDayOtPay: overtimeCalc.tiers.restDay.totalPay,
          holidayOtPay: overtimeCalc.tiers.holiday.totalPay,
          grossOtPay: overtimeCalc.grossOtPay,
          workLocation,
          dutyDescription,
          timekeeperName,
          supervisorName,
          remarks,
          status: "APPROVED",
          syncedToPayroll: false,
        },
      });
      timesheetId = created.id;
    }

    await prisma.auditLog.create({
      data: {
        action: existing ? "UPDATE_TIMESHEET" : "RECORD_TIMESHEET",
        entity: "TimeSheet",
        entityId: timesheetId,
        changes: {
          timesheetNo,
          employee: `${employee.firstName} ${employee.lastName} (${employee.employeeCode})`,
          periodName,
          regularHours,
          totalOtHours: overtimeCalc.totalRawOtHours,
          grossOtPay: overtimeCalc.grossOtPay,
        },
      },
    });

    safeRevalidate("/hr/timesheet");
    safeRevalidate("/hr");
    safeRevalidate("/hr/payroll");
    safeRevalidate(`/hr/employee/${employeeId}`);

    return {
      success: true,
      timesheetNo,
      message: `Model TS-01 Timesheet (${timesheetNo}) recorded for ${employee.firstName} ${employee.lastName}: OT ${overtimeCalc.totalRawOtHours} hrs (+${overtimeCalc.grossOtPay.toLocaleString()} ETB).`,
    };
  } catch (error: any) {
    console.error("Error recording monthly timesheet:", error);
    return { success: false, message: error.message || "Failed to record timesheet." };
  }
}

export async function syncTimesheetToMonthlyPayroll(
  timesheetId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!timesheetId || typeof timesheetId !== "string" || !timesheetId.trim()) {
      return { success: false, message: "Valid timesheet ID is required." };
    }

    const timesheet = await prisma.timeSheet.findUnique({
      where: { id: timesheetId.trim() },
      include: { employee: true },
    });

    if (!timesheet) {
      return { success: false, message: "Timesheet not found." };
    }

    if (auth.userId && timesheet.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, timesheet.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const { employeeId, month, year, grossOtPay } = timesheet;
    const basicSalary = Number(timesheet.employee.basicSalary);
    const otAmount = Number(grossOtPay);

    // Find or create PayrollRecord for this employee and period
    const existingPayroll = await prisma.payrollRecord.findUnique({
      where: {
        employeeId_month_year: {
          employeeId,
          month,
          year,
        },
      },
    });

    const isExemptTs =
      existingPayroll?.isPensionExempt ??
      timesheet.employee.isPensionExempt ??
      (existingPayroll && existingPayroll.employeePension !== null && Number(existingPayroll.employeePension) === 0);

    const exemptReasonTs =
      existingPayroll?.pensionExemptReason ??
      timesheet.employee.pensionExemptReason;

    if (existingPayroll) {
      const currentAllowances = Number(existingPayroll.allowances);
      const updatedAllowances = currentAllowances + otAmount;
      const calc = calculateUnifiedEthiopianPayroll({
        basicSalary,
        allowances: updatedAllowances,
        perDiemAllowance: Number(existingPayroll.perDiemAllowance || 0),
        perDiemDays: existingPayroll.perDiemDays || 1,
        perDiemControlMode: existingPayroll.perDiemControlMode,
        loanDeduction: Number(existingPayroll.loanDeduction || 0),
        dateOfBirth: timesheet.employee.dateOfBirth,
        isPensionExempt: isExemptTs,
        pensionExemptReason: exemptReasonTs,
        hasOtherCompanyPension: timesheet.employee.hasOtherCompanyPension,
        salarySheetPensionZero: existingPayroll ? Number(existingPayroll.employeePension) === 0 : false,
      });

      await prisma.payrollRecord.update({
        where: { id: existingPayroll.id },
        data: {
          allowances: updatedAllowances,
          taxAmount: calc.incomeTax,
          deductions: calc.totalStatutoryDeductions,
          employeePension: calc.employeePension7,
          employerPension: calc.employerPension11,
          isPensionExempt: calc.isPensionExempt,
          pensionExemptReason: calc.pensionExemptReason,
          netPay: calc.netPay,
        },
      });
    } else {
      const calc = calculateUnifiedEthiopianPayroll({
        basicSalary,
        allowances: otAmount,
        dateOfBirth: timesheet.employee.dateOfBirth,
        isPensionExempt: isExemptTs,
        pensionExemptReason: exemptReasonTs,
        hasOtherCompanyPension: timesheet.employee.hasOtherCompanyPension,
      });

      await prisma.payrollRecord.create({
        data: {
          employeeId,
          month,
          year,
          basicSalary,
          allowances: otAmount,
          taxAmount: calc.incomeTax,
          deductions: calc.totalStatutoryDeductions,
          employeePension: calc.employeePension7,
          employerPension: calc.employerPension11,
          isPensionExempt: calc.isPensionExempt,
          pensionExemptReason: calc.pensionExemptReason,
          loanDeduction: 0,
          netPay: calc.netPay,
          status: "DRAFT",
        },
      });
    }

    await prisma.timeSheet.update({
      where: { id: timesheetId },
      data: { syncedToPayroll: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "SYNC_TIMESHEET_PAYROLL",
        entity: "TimeSheet",
        entityId: timesheetId,
        changes: {
          timesheetNo: timesheet.timesheetNo,
          employee: `${timesheet.employee.firstName} ${timesheet.employee.lastName}`,
          month,
          year,
          grossOtPay: otAmount,
        },
      },
    });

    safeRevalidate("/hr/timesheet");
    safeRevalidate("/hr/payroll");
    safeRevalidate(`/hr/employee/${employeeId}`);

    return {
      success: true,
      message: `Overtime payment (${otAmount.toLocaleString()} ETB) successfully transferred to Month ${month}/${year} payroll register.`,
    };
  } catch (error: any) {
    console.error("Error syncing timesheet to payroll:", error);
    return { success: false, message: error.message || "Failed to sync to payroll." };
  }
}

export async function updateTimesheet(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(UpdateTimesheetSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      id,
      scheduledDays,
      daysPresent,
      daysOnLeave,
      daysAbsent,
      regularHours,
      dayOtHours,
      nightOtHours,
      restDayOtHours,
      holidayOtHours,
      workLocation,
      dutyDescription,
      timekeeperName,
      supervisorName,
      remarks,
    } = vResult.data;

    const existing = await prisma.timeSheet.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing) {
      return { success: false, message: "Timesheet not found." };
    }

    if (auth.userId && existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, existing.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    if (existing.syncedToPayroll) {
      const payroll = await prisma.payrollRecord.findUnique({
        where: {
          employeeId_month_year: {
            employeeId: existing.employeeId,
            month: existing.month,
            year: existing.year,
          },
        },
      });
      if (payroll && payroll.status === "PAID") {
        return {
          success: false,
          message: "Cannot modify timesheet because payroll for this period has already been disbursed (PAID).",
        };
      }
    }

    const basicSalary = Number(existing.employee.basicSalary);
    const overtimeCalc = calculateStatutoryOvertime(basicSalary, {
      dayOtHours,
      nightOtHours,
      restDayOtHours,
      holidayOtHours,
    });

    await prisma.timeSheet.update({
      where: { id },
      data: {
        scheduledDays,
        daysPresent,
        daysOnLeave,
        daysAbsent,
        regularHours,
        dayOtHours,
        nightOtHours,
        restDayOtHours,
        holidayOtHours,
        totalOtHours: overtimeCalc.totalRawOtHours,
        hourlyRate: overtimeCalc.hourlyRate,
        dayOtPay: overtimeCalc.tiers.day.totalPay,
        nightOtPay: overtimeCalc.tiers.night.totalPay,
        restDayOtPay: overtimeCalc.tiers.restDay.totalPay,
        holidayOtPay: overtimeCalc.tiers.holiday.totalPay,
        grossOtPay: overtimeCalc.grossOtPay,
        workLocation: workLocation !== undefined ? workLocation : existing.workLocation,
        dutyDescription: dutyDescription !== undefined ? dutyDescription : existing.dutyDescription,
        timekeeperName: timekeeperName !== undefined ? timekeeperName : existing.timekeeperName,
        supervisorName: supervisorName !== undefined ? supervisorName : existing.supervisorName,
        remarks: remarks !== undefined ? remarks : existing.remarks,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_TIMESHEET",
        entity: "TimeSheet",
        entityId: id,
        changes: {
          timesheetNo: existing.timesheetNo,
          employee: `${existing.employee.firstName} ${existing.employee.lastName}`,
          periodName: existing.periodName,
          regularHours,
          totalOtHours: overtimeCalc.totalRawOtHours,
          grossOtPay: overtimeCalc.grossOtPay,
        },
      },
    });

    safeRevalidate("/hr/timesheet");
    safeRevalidate("/hr");
    safeRevalidate("/hr/payroll");
    safeRevalidate(`/hr/employee/${existing.employeeId}`);

    return {
      success: true,
      message: `Timesheet ${existing.timesheetNo} updated successfully (+${overtimeCalc.grossOtPay.toLocaleString()} ETB OT).`,
    };
  } catch (error: any) {
    console.error("Error updating timesheet:", error);
    return { success: false, message: error.message || "Failed to update timesheet." };
  }
}

export async function deleteTimesheet(
  timesheetId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!timesheetId || typeof timesheetId !== "string" || !timesheetId.trim()) {
      return { success: false, message: "Valid timesheet ID is required." };
    }

    const timesheet = await prisma.timeSheet.findUnique({
      where: { id: timesheetId.trim() },
      include: { employee: true },
    });

    if (!timesheet) {
      return { success: false, message: "Timesheet not found." };
    }

    if (auth.userId && timesheet.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, timesheet.projectId, "SITE_DIARY");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    if (timesheet.syncedToPayroll) {
      const payroll = await prisma.payrollRecord.findUnique({
        where: {
          employeeId_month_year: {
            employeeId: timesheet.employeeId,
            month: timesheet.month,
            year: timesheet.year,
          },
        },
      });
      if (payroll && payroll.status === "PAID") {
        return {
          success: false,
          message: "Cannot delete timesheet: payroll for this period has already been disbursed (PAID).",
        };
      }
    }

    await prisma.timeSheet.delete({
      where: { id: timesheetId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_TIMESHEET",
        entity: "TimeSheet",
        entityId: timesheetId,
        changes: {
          timesheetNo: timesheet.timesheetNo,
          employee: `${timesheet.employee.firstName} ${timesheet.employee.lastName}`,
          month: timesheet.month,
          year: timesheet.year,
        },
      },
    });

    safeRevalidate("/hr/timesheet");
    safeRevalidate("/hr/payroll");
    safeRevalidate(`/hr/employee/${timesheet.employeeId}`);

    return { success: true, message: `Timesheet ${timesheet.timesheetNo} deleted successfully.` };
  } catch (error: any) {
    console.error("Error deleting timesheet:", error);
    return { success: false, message: error.message || "Failed to delete timesheet." };
  }
}
