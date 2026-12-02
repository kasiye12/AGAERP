import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { generateTimesheetNumber } from "@/lib/statutoryOvertime";
import {
  OF015TimesheetClientView,
  SerializedOF015Timesheet,
} from "./OF015TimesheetClientView";

export const dynamic = "force-dynamic";

export default async function OF015TimesheetReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as { id?: string })?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SITE_DIARY")
    : null;

  const timesheetWhere =
    accessibleProjectIds !== null
      ? {
          OR: [
            { projectId: null },
            { projectId: { in: accessibleProjectIds } },
          ],
        }
      : undefined;

  const timesheetsRaw = await prisma.timeSheet.findMany({
    where: timesheetWhere,
    include: {
      employee: true,
      project: { select: { name: true } },
    },
    orderBy: [{ year: "desc" }, { month: "desc" }, { createdAt: "desc" }],
  });

  const timesheets: SerializedOF015Timesheet[] = timesheetsRaw.map((ts, index) => ({
    id: ts.id,
    timesheetNo: ts.timesheetNo || generateTimesheetNumber(timesheetsRaw.length - index),
    employeeId: ts.employeeId,
    employeeCode: ts.employee.employeeCode,
    employeeName: `${ts.employee.firstName} ${ts.employee.lastName}`,
    employeeNameAmharic: ts.employee.nameAmharic,
    department: ts.employee.department,
    departmentAmharic: ts.employee.departmentAmharic,
    position: ts.employee.position,
    positionAmharic: ts.employee.positionAmharic,
    projectName: ts.project?.name || null,
    workLocation: ts.workLocation || ts.project?.name || "Head Office / Site",
    month: ts.month,
    year: ts.year,
    periodName: ts.periodName,
    basicSalary: Number(ts.employee.basicSalary),
    scheduledDays: ts.scheduledDays,
    daysPresent: ts.daysPresent,
    daysOnLeave: ts.daysOnLeave,
    daysAbsent: ts.daysAbsent,
    regularHours: Number(ts.regularHours),
    dayOtHours: Number(ts.dayOtHours),
    nightOtHours: Number(ts.nightOtHours),
    restDayOtHours: Number(ts.restDayOtHours),
    holidayOtHours: Number(ts.holidayOtHours),
    totalOtHours: Number(ts.totalOtHours),
    hourlyRate: Number(ts.hourlyRate),
    dayOtPay: Number(ts.dayOtPay),
    nightOtPay: Number(ts.nightOtPay),
    restDayOtPay: Number(ts.restDayOtPay),
    holidayOtPay: Number(ts.holidayOtPay),
    grossOtPay: Number(ts.grossOtPay),
    dutyDescription: ts.dutyDescription,
    timekeeperName: ts.timekeeperName,
    supervisorName: ts.supervisorName,
    remarks: ts.remarks,
    status: ts.status,
    syncedToPayroll: ts.syncedToPayroll,
    dateGenerated: ts.createdAt.toISOString(),
  }));

  const generatedBy = session.user.name || session.user.email || "HR Timekeeping Directorate";

  return (
    <OF015TimesheetClientView
      timesheets={timesheets}
      generatedBy={generatedBy}
    />
  );
}
