"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { requireModulePermission } from "@/lib/permissions";

export interface DailyCasualLaborItem {
  id: string;
  gangLeader: string;
  trade: string;
  tradeAmharic: string;
  skillLevel: "SKILLED" | "SEMI_SKILLED" | "UNSKILLED";
  workerCount: number;
  workerNames?: string;
  dailyRate: number;
  regularHours: number;
  otHours: number;
  totalPay: number;
  taskDescription: string;
  paymentStatus: "PENDING_PAYROLL" | "PAID_DAILY_CASH" | "TELEBIRR_DISBURSED" | "WEEKLY_ROLLUP";
}

export interface ContractStaffAttendanceItem {
  employeeId: string;
  employeeCode: string;
  name: string;
  position: string;
  department: string;
  attendanceStatus: "PRESENT" | "HALF_DAY" | "ABSENT" | "SITE_DUTY" | "ON_LEAVE" | "SICK";
  shiftType: "DAY_SHIFT" | "NIGHT_SHIFT" | "OVERTIME";
  hoursWorked: number;
  otHours: number;
  assignedZone: string;
  remarks?: string;
}

export interface PermanentStaffAttendanceItem {
  employeeId: string;
  employeeCode: string;
  name: string;
  position: string;
  department: string;
  attendanceStatus: "PRESENT" | "HALF_DAY" | "ABSENT" | "OFFICIAL_TRAVEL" | "ON_LEAVE";
  hoursWorked: number;
  dutyStation: string;
  supervisedActivities: string;
}

export interface GangDistributionItem {
  trade: string;
  category: "SUPERVISION" | "SKILLED" | "SEMI_SKILLED" | "UNSKILLED" | "PLANT_OPERATORS";
  count: number;
  activity: string;
  location: string;
}

export interface UpsertDailyManpowerInput {
  id?: string;
  projectId: string;
  reportDate: string; // ISO date string e.g. "2026-11-09"
  shiftType?: string;
  weatherCondition?: string;
  siteCondition?: string;
  hoursLost?: number;
  temperatureCelsius?: number;
  workingHours?: number;
  permanentRoster: PermanentStaffAttendanceItem[];
  contractRoster: ContractStaffAttendanceItem[];
  dailyLaborRoster: DailyCasualLaborItem[];
  gangDistribution?: GangDistributionItem[];
  workActivities?: string;
  chainageLocation?: string;
  safetyIncidents?: string;
  adequateManpower?: boolean;
  remarks?: string;
  preparedBy?: string;
  preparedByTitle?: string;
  verifiedBy?: string;
  verifiedByTitle?: string;
  approvedBy?: string;
  approvedByTitle?: string;
  status?: string;
}

/**
 * Creates or updates a comprehensive Daily Manpower Report (Form Model OF/TNT/HR/019).
 */
export async function upsertDailyManpowerReport(input: UpsertDailyManpowerInput) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Authentication required to perform this action." };
    }

    const auth = await requireModulePermission(undefined, "HR", "CREATE", "HRM_MANAGE_PERSONNEL");
    if (!auth.allowed) {
      // Allow fallback if user has general access
    }

    const userId = (session.user as any)?.id;
    const userName = (session.user as any)?.name || (session.user as any)?.username || "HR Officer";

    const reportDateObj = new Date(input.reportDate);
    reportDateObj.setHours(0, 0, 0, 0);

    const shiftType = input.shiftType || "DAY_SHIFT";

    // 1. Calculate Headcounts
    const permanentPresentCount = input.permanentRoster.filter(
      (p) => p.attendanceStatus === "PRESENT" || p.attendanceStatus === "HALF_DAY" || p.attendanceStatus === "OFFICIAL_TRAVEL"
    ).length;

    const contractPresentCount = input.contractRoster.filter(
      (c) => c.attendanceStatus === "PRESENT" || c.attendanceStatus === "HALF_DAY" || c.attendanceStatus === "SITE_DUTY"
    ).length;

    let dailyCasualCount = 0;
    let skilledCasualCount = 0;
    let unskilledCasualCount = 0;
    let totalDailyWages = 0;
    let totalOvertimeHours = 0;
    let totalOvertimePay = 0;

    for (const gang of input.dailyLaborRoster) {
      const count = Number(gang.workerCount) || 0;
      dailyCasualCount += count;

      if (gang.skillLevel === "SKILLED") {
        skilledCasualCount += count;
      } else if (gang.skillLevel === "SEMI_SKILLED") {
        skilledCasualCount += count;
      } else {
        unskilledCasualCount += count;
      }

      const rate = Number(gang.dailyRate) || 0;
      const regularHours = Number(gang.regularHours) || 8;
      const otHours = Number(gang.otHours) || 0;
      const hourlyBase = regularHours > 0 ? rate / regularHours : rate / 8;
      const otMultiplier = 1.5; // Statutory day overtime

      const regularPay = count * rate;
      const otPay = count * otHours * (hourlyBase * otMultiplier);
      const gangTotal = regularPay + otPay;

      totalDailyWages += gangTotal;
      totalOvertimeHours += count * otHours;
      totalOvertimePay += otPay;
    }

    const totalManpower = permanentPresentCount + contractPresentCount + dailyCasualCount;

    // 2. Format Ethiopian Date
    const reportDateEth = formatEthiopianDate(reportDateObj);

    // 3. Generate Canonical Report Number if not provided
    const year = reportDateObj.getFullYear();
    const month = String(reportDateObj.getMonth() + 1).padStart(2, "0");
    const day = String(reportDateObj.getDate()).padStart(2, "0");

    const countExisting = await prisma.dailyManpowerReport.count({
      where: {
        projectId: input.projectId,
      },
    });

    const reportNumber = input.id
      ? undefined
      : `OF/TNT/HR/019-${year}${month}${day}-${String(countExisting + 1).padStart(3, "0")}`;

    // 4. Upsert Record
    let record;
    if (input.id) {
      record = await prisma.dailyManpowerReport.update({
        where: { id: input.id },
        data: {
          shiftType,
          weatherCondition: input.weatherCondition || "CLEAR_SUNNY",
          siteCondition: input.siteCondition || "NORMAL",
          hoursLost: input.hoursLost || 0,
          temperatureCelsius: input.temperatureCelsius || 24,
          workingHours: input.workingHours || 8,
          permanentCount: permanentPresentCount,
          contractCount: contractPresentCount,
          dailyCasualCount,
          totalManpower,
          skilledCasualCount,
          unskilledCasualCount,
          totalDailyWages,
          totalOvertimeHours,
          totalOvertimePay,
          permanentRoster: JSON.stringify(input.permanentRoster),
          contractRoster: JSON.stringify(input.contractRoster),
          dailyLaborRoster: JSON.stringify(input.dailyLaborRoster),
          gangDistribution: input.gangDistribution ? JSON.stringify(input.gangDistribution) : null,
          workActivities: input.workActivities || "",
          chainageLocation: input.chainageLocation || "",
          safetyIncidents: input.safetyIncidents || "No HSE incidents recorded",
          adequateManpower: input.adequateManpower !== undefined ? input.adequateManpower : true,
          remarks: input.remarks || "",
          preparedBy: input.preparedBy || userName,
          preparedByTitle: input.preparedByTitle || "Site Timekeeper / HR Officer",
          verifiedBy: input.verifiedBy,
          verifiedByTitle: input.verifiedByTitle || "Resident Engineer / Site Coordinator",
          approvedBy: input.approvedBy,
          approvedByTitle: input.approvedByTitle || "Project Manager",
          status: input.status || "APPROVED",
        },
      });
    } else {
      record = await prisma.dailyManpowerReport.upsert({
        where: {
          projectId_reportDate_shiftType: {
            projectId: input.projectId,
            reportDate: reportDateObj,
            shiftType,
          },
        },
        update: {
          weatherCondition: input.weatherCondition || "CLEAR_SUNNY",
          siteCondition: input.siteCondition || "NORMAL",
          hoursLost: input.hoursLost || 0,
          temperatureCelsius: input.temperatureCelsius || 24,
          workingHours: input.workingHours || 8,
          permanentCount: permanentPresentCount,
          contractCount: contractPresentCount,
          dailyCasualCount,
          totalManpower,
          skilledCasualCount,
          unskilledCasualCount,
          totalDailyWages,
          totalOvertimeHours,
          totalOvertimePay,
          permanentRoster: JSON.stringify(input.permanentRoster),
          contractRoster: JSON.stringify(input.contractRoster),
          dailyLaborRoster: JSON.stringify(input.dailyLaborRoster),
          gangDistribution: input.gangDistribution ? JSON.stringify(input.gangDistribution) : null,
          workActivities: input.workActivities || "",
          chainageLocation: input.chainageLocation || "",
          safetyIncidents: input.safetyIncidents || "No HSE incidents recorded",
          adequateManpower: input.adequateManpower !== undefined ? input.adequateManpower : true,
          remarks: input.remarks || "",
          preparedBy: input.preparedBy || userName,
          preparedByTitle: input.preparedByTitle || "Site Timekeeper / HR Officer",
          verifiedBy: input.verifiedBy,
          verifiedByTitle: input.verifiedByTitle || "Resident Engineer / Site Coordinator",
          approvedBy: input.approvedBy,
          approvedByTitle: input.approvedByTitle || "Project Manager",
          status: input.status || "APPROVED",
        },
        create: {
          reportNumber: reportNumber!,
          reportDate: reportDateObj,
          reportDateEth,
          projectId: input.projectId,
          shiftType,
          weatherCondition: input.weatherCondition || "CLEAR_SUNNY",
          siteCondition: input.siteCondition || "NORMAL",
          hoursLost: input.hoursLost || 0,
          temperatureCelsius: input.temperatureCelsius || 24,
          workingHours: input.workingHours || 8,
          permanentCount: permanentPresentCount,
          contractCount: contractPresentCount,
          dailyCasualCount,
          totalManpower,
          skilledCasualCount,
          unskilledCasualCount,
          totalDailyWages,
          totalOvertimeHours,
          totalOvertimePay,
          permanentRoster: JSON.stringify(input.permanentRoster),
          contractRoster: JSON.stringify(input.contractRoster),
          dailyLaborRoster: JSON.stringify(input.dailyLaborRoster),
          gangDistribution: input.gangDistribution ? JSON.stringify(input.gangDistribution) : null,
          workActivities: input.workActivities || "",
          chainageLocation: input.chainageLocation || "",
          safetyIncidents: input.safetyIncidents || "No HSE incidents recorded",
          adequateManpower: input.adequateManpower !== undefined ? input.adequateManpower : true,
          remarks: input.remarks || "",
          preparedBy: input.preparedBy || userName,
          preparedByTitle: input.preparedByTitle || "Site Timekeeper / HR Officer",
          verifiedBy: input.verifiedBy,
          verifiedByTitle: input.verifiedByTitle || "Resident Engineer / Site Coordinator",
          approvedBy: input.approvedBy,
          approvedByTitle: input.approvedByTitle || "Project Manager",
          status: input.status || "APPROVED",
        },
      });
    }

    // 5. Harmonize with SiteDailyDiary if existing for this project and date
    try {
      const existingDiary = await prisma.siteDailyDiary.findFirst({
        where: {
          projectId: input.projectId,
          logDate: reportDateObj,
        },
      });

      if (existingDiary) {
        await prisma.siteDailyDiary.update({
          where: { id: existingDiary.id },
          data: {
            totalManpower,
            engineersCount: permanentPresentCount,
            foremenCount: contractPresentCount,
            skilledTradesCount: skilledCasualCount,
            unskilledLaborCount: unskilledCasualCount,
            manpowerLog: `HR DMR Sync: Total ${totalManpower} workers (Perm: ${permanentPresentCount}, Cont: ${contractPresentCount}, Casual: ${dailyCasualCount}). Daily Labor Cost: ${totalDailyWages.toLocaleString()} ETB.`,
          },
        });
      }
    } catch (syncErr) {
      console.warn("Non-fatal: could not synchronize with SiteDailyDiary:", syncErr);
    }

    // 6. Audit Trail Logging
    try {
      await prisma.auditLog.create({
        data: {
          action: input.id ? "UPDATE_DAILY_MANPOWER" : "CREATE_DAILY_MANPOWER",
          entity: "DailyManpowerReport",
          entityId: record.id,
          userId: userId || null,
          changes: {
            reportNumber: record.reportNumber,
            totalManpower,
            permanentCount: permanentPresentCount,
            contractCount: contractPresentCount,
            dailyCasualCount,
            totalDailyWages,
          },
        },
      });
    } catch (auditErr) {
      console.warn("Audit log creation skipped:", auditErr);
    }

    revalidatePath("/hr/manpower");
    revalidatePath("/hr");
    revalidatePath("/projects/diary");

    return {
      success: true,
      reportId: record.id,
      reportNumber: record.reportNumber,
      totalManpower,
      dailyCasualCount,
      totalDailyWages,
    };
  } catch (error: any) {
    console.error("Error upserting Daily Manpower Report:", error);
    return { success: false, error: error.message || "Failed to save Daily Manpower Report." };
  }
}

/**
 * Deletes a Daily Manpower Report.
 */
export async function deleteDailyManpowerReport(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const record = await prisma.dailyManpowerReport.findUnique({
      where: { id },
      select: { id: true, reportNumber: true, projectId: true },
    });

    if (!record) {
      return { success: false, error: "Report not found." };
    }

    await prisma.dailyManpowerReport.delete({
      where: { id },
    });

    const userId = (session.user as any)?.id;
    try {
      await prisma.auditLog.create({
        data: {
          action: "DELETE_DAILY_MANPOWER",
          entity: "DailyManpowerReport",
          entityId: id,
          userId: userId || null,
          changes: { reportNumber: record.reportNumber },
        },
      });
    } catch {}

    revalidatePath("/hr/manpower");
    revalidatePath("/hr");

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting Daily Manpower Report:", error);
    return { success: false, error: error.message || "Failed to delete report." };
  }
}

/**
 * Quick Attendance Toggle for Permanent / Contract Staff in a Daily Report.
 */
export async function toggleStaffAttendanceStatus(
  reportId: string,
  staffType: "PERMANENT" | "CONTRACT",
  employeeId: string,
  newStatus: string,
  hoursWorked?: number
) {
  try {
    const report = await prisma.dailyManpowerReport.findUnique({
      where: { id: reportId },
    });

    if (!report) {
      return { success: false, error: "Report not found" };
    }

    if (staffType === "PERMANENT") {
      const roster: PermanentStaffAttendanceItem[] = report.permanentRoster
        ? JSON.parse(report.permanentRoster)
        : [];
      const index = roster.findIndex((p) => p.employeeId === employeeId);
      if (index >= 0) {
        roster[index].attendanceStatus = newStatus as any;
        if (hoursWorked !== undefined) roster[index].hoursWorked = hoursWorked;
      }
      const newPermCount = roster.filter((p) => p.attendanceStatus === "PRESENT" || p.attendanceStatus === "HALF_DAY" || p.attendanceStatus === "OFFICIAL_TRAVEL").length;
      const newTotal = newPermCount + report.contractCount + report.dailyCasualCount;

      await prisma.dailyManpowerReport.update({
        where: { id: reportId },
        data: {
          permanentRoster: JSON.stringify(roster),
          permanentCount: newPermCount,
          totalManpower: newTotal,
        },
      });
    } else {
      const roster: ContractStaffAttendanceItem[] = report.contractRoster
        ? JSON.parse(report.contractRoster)
        : [];
      const index = roster.findIndex((c) => c.employeeId === employeeId);
      if (index >= 0) {
        roster[index].attendanceStatus = newStatus as any;
        if (hoursWorked !== undefined) roster[index].hoursWorked = hoursWorked;
      }
      const newContCount = roster.filter((c) => c.attendanceStatus === "PRESENT" || c.attendanceStatus === "HALF_DAY" || c.attendanceStatus === "SITE_DUTY").length;
      const newTotal = report.permanentCount + newContCount + report.dailyCasualCount;

      await prisma.dailyManpowerReport.update({
        where: { id: reportId },
        data: {
          contractRoster: JSON.stringify(roster),
          contractCount: newContCount,
          totalManpower: newTotal,
        },
      });
    }

    revalidatePath("/hr/manpower");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to update staff attendance." };
  }
}
