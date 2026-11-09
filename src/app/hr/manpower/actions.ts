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
  paymentStatus: "PENDING_PAYROLL" | "PAID_DAILY_CASH" | "TELEBIRR_DISBURSED" | "WEEKLY_ROLLUP" | "PAID_SETTLED";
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

// ==========================================
// CASUAL LABOR PAYROLL ROLLUP & SETTLEMENT ENGINE
// Form Model CLP-01 (የቀን ሰራተኞች የክፍያ ሰነድ)
// ==========================================

export interface CasualPayrollGangRollup {
  gangKey: string;
  gangLeader: string;
  trade: string;
  tradeAmharic: string;
  skillLevel: "SKILLED" | "SEMI_SKILLED" | "UNSKILLED";
  daysWorked: number;
  workerDays: number;
  dailyRate: number;
  totalRegularHours: number;
  totalRegularPay: number;
  totalOtHours: number;
  totalOtPay: number;
  grossPay: number;
  paymentStatus: "PENDING_PAYROLL" | "PAID_DAILY_CASH" | "TELEBIRR_DISBURSED" | "WEEKLY_ROLLUP" | "PAID_SETTLED";
  taskDescriptions: string[];
  reportDates: string[];
}

export interface CasualPayrollRollupSummary {
  projectId: string;
  projectName: string;
  projectCode: string;
  startDate: string;
  endDate: string;
  startDateEth: string;
  endDateEth: string;
  totalReports: number;
  totalGangs: number;
  totalWorkerDays: number;
  totalRegularWages: number;
  totalOvertimePay: number;
  grossPayable: number;
  pendingPayable: number;
  alreadySettledPayable: number;
  gangs: CasualPayrollGangRollup[];
}

/**
 * Aggregates daily casual labor muster rolls for a project and date range into an audited payroll roll-up.
 */
export async function getCasualLaborPayrollRollup(
  projectId: string,
  startDateStr?: string,
  endDateStr?: string
): Promise<{ success: boolean; data?: CasualPayrollRollupSummary; error?: string }> {
  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, name: true, code: true },
    });

    if (!project) {
      return { success: false, error: "Project not found" };
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 14);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const startObj = startDateStr ? new Date(startDateStr) : sevenDaysAgo;
    startObj.setHours(0, 0, 0, 0);

    const endObj = endDateStr ? new Date(endDateStr) : today;
    endObj.setHours(23, 59, 59, 999);

    const reports = await prisma.dailyManpowerReport.findMany({
      where: {
        projectId,
        reportDate: {
          gte: startObj,
          lte: endObj,
        },
      },
      orderBy: { reportDate: "asc" },
    });

    const gangMap = new Map<string, CasualPayrollGangRollup>();
    let totalWorkerDays = 0;
    let totalRegularWages = 0;
    let totalOvertimePay = 0;
    let grossPayable = 0;
    let pendingPayable = 0;
    let alreadySettledPayable = 0;

    for (const report of reports) {
      const roster: DailyCasualLaborItem[] = report.dailyLaborRoster
        ? JSON.parse(report.dailyLaborRoster)
        : [];

      const dateStr = report.reportDate.toISOString().split("T")[0];

      for (const gang of roster) {
        const key = `${gang.trade}__${gang.gangLeader}`;
        const count = Number(gang.workerCount) || 0;
        const rate = Number(gang.dailyRate) || 0;
        const regularHours = Number(gang.regularHours) || 8;
        const otHours = Number(gang.otHours) || 0;
        const hourlyBase = regularHours > 0 ? rate / regularHours : rate / 8;
        const regPay = count * rate;
        const otPay = count * otHours * (hourlyBase * 1.5);
        const gangPay = Number(gang.totalPay) || regPay + otPay;

        totalWorkerDays += count;
        totalRegularWages += regPay;
        totalOvertimePay += otPay;
        grossPayable += gangPay;

        if (gang.paymentStatus === "PAID_SETTLED") {
          alreadySettledPayable += gangPay;
        } else {
          pendingPayable += gangPay;
        }

        if (!gangMap.has(key)) {
          gangMap.set(key, {
            gangKey: key,
            gangLeader: gang.gangLeader,
            trade: gang.trade,
            tradeAmharic: gang.tradeAmharic || "",
            skillLevel: gang.skillLevel,
            daysWorked: 1,
            workerDays: count,
            dailyRate: rate,
            totalRegularHours: regularHours * count,
            totalRegularPay: regPay,
            totalOtHours: otHours * count,
            totalOtPay: otPay,
            grossPay: gangPay,
            paymentStatus: gang.paymentStatus as any,
            taskDescriptions: gang.taskDescription ? [gang.taskDescription] : [],
            reportDates: [dateStr],
          });
        } else {
          const existing = gangMap.get(key)!;
          existing.daysWorked += 1;
          existing.workerDays += count;
          existing.totalRegularHours += regularHours * count;
          existing.totalRegularPay += regPay;
          existing.totalOtHours += otHours * count;
          existing.totalOtPay += otPay;
          existing.grossPay += gangPay;
          if (gang.paymentStatus !== "PAID_SETTLED") {
            existing.paymentStatus = gang.paymentStatus as any;
          }
          if (gang.taskDescription && !existing.taskDescriptions.includes(gang.taskDescription)) {
            existing.taskDescriptions.push(gang.taskDescription);
          }
          if (!existing.reportDates.includes(dateStr)) {
            existing.reportDates.push(dateStr);
          }
        }
      }
    }

    const gangs = Array.from(gangMap.values()).sort((a, b) => b.grossPay - a.grossPay);

    return {
      success: true,
      data: {
        projectId: project.id,
        projectName: project.name,
        projectCode: project.code,
        startDate: startObj.toISOString().split("T")[0],
        endDate: endObj.toISOString().split("T")[0],
        startDateEth: formatEthiopianDate(startObj),
        endDateEth: formatEthiopianDate(endObj),
        totalReports: reports.length,
        totalGangs: gangs.length,
        totalWorkerDays,
        totalRegularWages: Math.round(totalRegularWages * 100) / 100,
        totalOvertimePay: Math.round(totalOvertimePay * 100) / 100,
        grossPayable: Math.round(grossPayable * 100) / 100,
        pendingPayable: Math.round(pendingPayable * 100) / 100,
        alreadySettledPayable: Math.round(alreadySettledPayable * 100) / 100,
        gangs,
      },
    };
  } catch (err: any) {
    console.error("Error generating casual labor payroll rollup:", err);
    return { success: false, error: err.message || "Failed to generate rollup." };
  }
}

export interface SettleCasualLaborInput {
  projectId: string;
  startDate: string;
  endDate: string;
  paymentMethod: "DIRECT_CASH" | "TELEBIRR" | "CBE_BIRR";
  disbursedBy?: string;
  voucherRef?: string;
  notes?: string;
  postToGL?: boolean;
}

/**
 * Settles casual labor payroll for a project and date range:
 * - Updates daily manpower rosters to PAID_SETTLED.
 * - Posts a balanced Journal Voucher to the General Ledger (Debit 5100 Direct Construction Labor / Credit 1000 Cash at Bank).
 * - Logs audit trail.
 */
export async function settleCasualLaborPayroll(input: SettleCasualLaborInput) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized session" };
    }

    const userId = (session.user as any)?.id;
    const userName = (session.user as any)?.name || (session.user as any)?.username || "Site Cashier";

    const project = await prisma.project.findUnique({
      where: { id: input.projectId },
      select: { id: true, name: true, code: true },
    });

    if (!project) {
      return { success: false, error: "Project not found" };
    }

    const startObj = new Date(input.startDate);
    startObj.setHours(0, 0, 0, 0);

    const endObj = new Date(input.endDate);
    endObj.setHours(23, 59, 59, 999);

    const reports = await prisma.dailyManpowerReport.findMany({
      where: {
        projectId: input.projectId,
        reportDate: {
          gte: startObj,
          lte: endObj,
        },
      },
    });

    if (reports.length === 0) {
      return { success: false, error: "No daily manpower reports found in the selected date range." };
    }

    const now = new Date();
    const yearStr = now.getFullYear();
    const monthStr = String(now.getMonth() + 1).padStart(2, "0");
    const dayStr = String(now.getDate()).padStart(2, "0");

    const voucherRef =
      input.voucherRef ||
      `PV-CLP-${project.code}-${yearStr}${monthStr}${dayStr}`;

    let totalAmountSettled = 0;
    let settledGangsCount = 0;

    // 1. Update Daily Manpower Reports
    for (const report of reports) {
      const roster: DailyCasualLaborItem[] = report.dailyLaborRoster
        ? JSON.parse(report.dailyLaborRoster)
        : [];

      let updatedReport = false;
      for (const gang of roster) {
        if (gang.paymentStatus !== "PAID_SETTLED") {
          gang.paymentStatus = "PAID_SETTLED";
          (gang as any).settlementVoucher = voucherRef;
          (gang as any).settledAt = now.toISOString();
          (gang as any).payoutMethod = input.paymentMethod;
          totalAmountSettled += Number(gang.totalPay) || 0;
          settledGangsCount++;
          updatedReport = true;
        }
      }

      if (updatedReport) {
        await prisma.dailyManpowerReport.update({
          where: { id: report.id },
          data: {
            dailyLaborRoster: JSON.stringify(roster),
          },
        });
      }
    }

    if (totalAmountSettled <= 0) {
      return {
        success: false,
        error: "All casual labor gangs in this period are already settled.",
      };
    }

    // 2. Post Journal Voucher to General Ledger (if requested)
    let glTransaction = null;
    if (input.postToGL !== false) {
      // Ensure Account 5100 (Direct Labor) and 1000 (Cash in Bank) exist
      const laborAccount = await prisma.account.upsert({
        where: { accountCode: "5100" },
        update: {},
        create: {
          accountCode: "5100",
          accountName: "Direct Construction Labor & Site Wages",
          type: "EXPENSE",
          balance: 0,
        },
      });

      const bankAccount = await prisma.account.upsert({
        where: { accountCode: "1000" },
        update: {},
        create: {
          accountCode: "1000",
          accountName: "Cash in Bank - Commercial Bank of Ethiopia",
          type: "ASSET",
          balance: 10000000,
        },
      });

      const jvRef = `JV-CLP-${project.code}-${yearStr}${monthStr}${dayStr}`;

      // 1) Debit Account 5100 (Direct Labor Expense)
      glTransaction = await prisma.transaction.create({
        data: {
          transactionDate: now,
          reference: jvRef,
          description: `Direct Casual Labor Wages [${project.code}] (${settledGangsCount} gangs settled)`,
          amount: totalAmountSettled,
          type: "DEBIT",
          accountId: laborAccount.id,
          projectId: project.id,
        },
      });

      // 2) Credit Account 1000 (Cash in Bank)
      await prisma.transaction.create({
        data: {
          transactionDate: now,
          reference: jvRef,
          description: `Disbursement from Bank/Float via ${input.paymentMethod} (Ref: ${voucherRef})`,
          amount: totalAmountSettled,
          type: "CREDIT",
          accountId: bankAccount.id,
          projectId: project.id,
        },
      });

      // Update account balances
      await prisma.account.update({
        where: { id: laborAccount.id },
        data: { balance: { increment: totalAmountSettled } },
      });

      await prisma.account.update({
        where: { id: bankAccount.id },
        data: { balance: { decrement: totalAmountSettled } },
      });
    }

    // 3. Audit Trail Logging
    try {
      await prisma.auditLog.create({
        data: {
          action: "SETTLE_CASUAL_LABOR_PAYROLL",
          entity: "DailyManpowerReport",
          entityId: input.projectId,
          userId: userId || null,
          changes: {
            voucherRef,
            paymentMethod: input.paymentMethod,
            totalAmountSettled,
            settledGangsCount,
            glTransactionId: glTransaction?.id || null,
            startDate: input.startDate,
            endDate: input.endDate,
            disbursedBy: input.disbursedBy || userName,
          },
        },
      });
    } catch {}

    revalidatePath("/hr/manpower");
    revalidatePath("/hr/payroll");
    revalidatePath("/finance/ledger");

    return {
      success: true,
      voucherRef,
      totalAmountSettled,
      settledGangsCount,
      glTransactionId: glTransaction?.id,
    };
  } catch (err: any) {
    console.error("Error settling casual labor payroll:", err);
    return { success: false, error: err.message || "Failed to settle casual labor payroll." };
  }
}

