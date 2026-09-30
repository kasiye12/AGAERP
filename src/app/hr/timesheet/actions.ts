"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  calculateStatutoryOvertime,
  calculateRegularHourlyRate,
  generateTimesheetNumber,
} from "@/lib/statutoryOvertime";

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
    const employeeId = (formData.get("employeeId") as string)?.trim();
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const month = parseInt((formData.get("month") as string) || "8", 10);
    const year = parseInt((formData.get("year") as string) || "2024", 10);
    const periodName =
      (formData.get("periodName") as string)?.trim() ||
      `Month ${month} / ${year}`;

    const scheduledDays = parseInt((formData.get("scheduledDays") as string) || "26", 10);
    const daysPresent = parseInt((formData.get("daysPresent") as string) || "26", 10);
    const daysOnLeave = parseInt((formData.get("daysOnLeave") as string) || "0", 10);
    const daysAbsent = parseInt((formData.get("daysAbsent") as string) || "0", 10);
    const regularHours = parseFloat((formData.get("regularHours") as string) || "208.0");

    const dayOtHours = parseFloat((formData.get("dayOtHours") as string) || "0");
    const nightOtHours = parseFloat((formData.get("nightOtHours") as string) || "0");
    const restDayOtHours = parseFloat((formData.get("restDayOtHours") as string) || "0");
    const holidayOtHours = parseFloat((formData.get("holidayOtHours") as string) || "0");

    const workLocation = (formData.get("workLocation") as string)?.trim() || null;
    const dutyDescription = (formData.get("dutyDescription") as string)?.trim() || null;
    const timekeeperName = (formData.get("timekeeperName") as string)?.trim() || "Site Attendance Clerk";
    const supervisorName = (formData.get("supervisorName") as string)?.trim() || "Resident Project Engineer";
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!employeeId) {
      return { success: false, message: "Employee selection is required." };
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
    const timesheet = await prisma.timeSheet.findUnique({
      where: { id: timesheetId },
      include: { employee: true },
    });

    if (!timesheet) {
      return { success: false, message: "Timesheet not found." };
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

    if (existingPayroll) {
      const currentAllowances = Number(existingPayroll.allowances);
      const updatedAllowances = currentAllowances + otAmount;
      const totalTaxable = basicSalary + updatedAllowances;

      // Approximate statutory tax calculation
      let tax = 0;
      if (totalTaxable > 10900) tax = totalTaxable * 0.35 - 1500;
      else if (totalTaxable > 7800) tax = totalTaxable * 0.30 - 955;
      else if (totalTaxable > 5250) tax = totalTaxable * 0.25 - 565;
      else if (totalTaxable > 3200) tax = totalTaxable * 0.20 - 302.5;
      else if (totalTaxable > 1650) tax = totalTaxable * 0.15 - 142.5;
      else if (totalTaxable > 600) tax = totalTaxable * 0.10 - 60;

      const employeePension = basicSalary * 0.07;
      const totalDeductions = tax + employeePension;
      const netPay = totalTaxable - totalDeductions;

      await prisma.payrollRecord.update({
        where: { id: existingPayroll.id },
        data: {
          allowances: updatedAllowances,
          taxAmount: Math.round(tax),
          deductions: Math.round(totalDeductions),
          netPay: Math.round(netPay),
        },
      });
    } else {
      const totalTaxable = basicSalary + otAmount;
      let tax = 0;
      if (totalTaxable > 10900) tax = totalTaxable * 0.35 - 1500;
      else if (totalTaxable > 7800) tax = totalTaxable * 0.30 - 955;
      else if (totalTaxable > 5250) tax = totalTaxable * 0.25 - 565;
      else if (totalTaxable > 3200) tax = totalTaxable * 0.20 - 302.5;
      else if (totalTaxable > 1650) tax = totalTaxable * 0.15 - 142.5;
      else if (totalTaxable > 600) tax = totalTaxable * 0.10 - 60;

      const employeePension = basicSalary * 0.07;
      const totalDeductions = tax + employeePension;
      const netPay = totalTaxable - totalDeductions;

      await prisma.payrollRecord.create({
        data: {
          employeeId,
          month,
          year,
          basicSalary,
          allowances: otAmount,
          taxAmount: Math.round(tax),
          deductions: Math.round(totalDeductions),
          netPay: Math.round(netPay),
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

export async function deleteTimesheet(
  timesheetId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const timesheet = await prisma.timeSheet.findUnique({
      where: { id: timesheetId },
      include: { employee: true },
    });

    if (!timesheet) {
      return { success: false, message: "Timesheet not found." };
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
    safeRevalidate(`/hr/employee/${timesheet.employeeId}`);

    return { success: true, message: "Timesheet deleted successfully." };
  } catch (error: any) {
    console.error("Error deleting timesheet:", error);
    return { success: false, message: error.message || "Failed to delete timesheet." };
  }
}
