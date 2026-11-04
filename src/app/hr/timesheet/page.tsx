import { prisma } from "@/lib/prisma";
import TimeSheetClientView, { SerializedTimeSheet } from "./TimeSheetClientView";
import { TimeSheetEmployeeOption } from "./TimeSheetModals";
import { generateTimesheetNumber } from "@/lib/statutoryOvertime";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function TimeSheetManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SITE_DIARY")
    : null;

  const timesheetWhere = accessibleProjectIds !== null
    ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
    : undefined;
  const projectWhere = accessibleProjectIds !== null
    ? { id: { in: accessibleProjectIds } }
    : undefined;

  const [timesheets, employees, projects] = await Promise.all([
    prisma.timeSheet.findMany({
      where: timesheetWhere,
      include: {
        employee: true,
        project: true,
      },
      orderBy: [{ year: "desc" }, { month: "desc" }, { timesheetNo: "asc" }],
    }),
    prisma.employee.findMany({
      where: { status: { in: ["ACTIVE", "ON_LEAVE"] } },
      orderBy: { employeeCode: "asc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const timeSheetEmployees: TimeSheetEmployeeOption[] = employees.map((emp) => ({
    id: emp.id,
    employeeCode: emp.employeeCode,
    firstName: emp.firstName,
    lastName: emp.lastName,
    nameAmharic: emp.nameAmharic,
    department: emp.department,
    position: emp.position,
    basicSalary: Number(emp.basicSalary),
    projectId: emp.projectId,
  }));

  const departments = Array.from(new Set(employees.map((e) => e.department).filter(Boolean)));

  const serializedTimesheets: SerializedTimeSheet[] = timesheets.map((ts, index) => {
    return {
      id: ts.id,
      timesheetNo: ts.timesheetNo || generateTimesheetNumber(timesheets.length - index),
      employeeId: ts.employeeId,
      employeeCode: ts.employee.employeeCode,
      employeeName: `${ts.employee.firstName} ${ts.employee.lastName}`,
      employeeNameAmharic: ts.employee.nameAmharic,
      department: ts.employee.department,
      departmentAmharic: ts.employee.departmentAmharic,
      position: ts.employee.position,
      positionAmharic: ts.employee.positionAmharic,
      projectName: ts.project?.name || null,
      workLocation: ts.workLocation,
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
    };
  });

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <TimeSheetClientView
        timesheets={serializedTimesheets}
        employees={timeSheetEmployees}
        projects={projects}
        departments={departments}
      />
    </div>
  );
}
