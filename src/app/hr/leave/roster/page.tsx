import { prisma } from "@/lib/prisma";
import LeaveRosterClientView, { SerializedLeaveRoster } from "./LeaveRosterClientView";
import { RosterEmployeeOption, RosterProjectOption } from "./LeaveRosterModals";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function AnnualLeaveRosterPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const rosterWhere = accessibleProjectIds !== null
    ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
    : undefined;
  const projectWhere = accessibleProjectIds !== null
    ? { id: { in: accessibleProjectIds } }
    : undefined;

  const [rosters, employees, projects] = await Promise.all([
    prisma.annualLeaveRoster.findMany({
      where: rosterWhere,
      include: {
        employee: true,
        project: true,
      },
      orderBy: [
        { calendarYear: "desc" },
        { scheduledStart: "asc" },
      ],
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

  const rosterEmployees: RosterEmployeeOption[] = employees.map((emp) => ({
    id: emp.id,
    employeeCode: emp.employeeCode,
    firstName: emp.firstName,
    lastName: emp.lastName,
    nameAmharic: emp.nameAmharic,
    department: emp.department,
    position: emp.position,
    basicSalary: Number(emp.basicSalary),
    hireDate: emp.hireDate.toISOString(),
    projectId: emp.projectId,
  }));

  const rosterProjects: RosterProjectOption[] = projects.map((proj) => ({
    id: proj.id,
    name: proj.name,
    code: proj.code,
  }));

  const departments = Array.from(
    new Set(employees.map((e) => e.department).filter(Boolean))
  ).sort();

  const serializedRosters: SerializedLeaveRoster[] = rosters.map((r) => ({
    id: r.id,
    rosterNo: r.rosterNo,
    employeeId: r.employeeId,
    employeeCode: r.employee.employeeCode,
    employeeName: `${r.employee.firstName} ${r.employee.lastName}`,
    employeeNameAmharic: r.employee.nameAmharic,
    department: r.department,
    departmentAmharic: r.employee.departmentAmharic,
    position: r.employee.position,
    positionAmharic: r.employee.positionAmharic,
    basicSalary: Number(r.employee.basicSalary),
    projectName: r.project?.name || null,
    calendarYear: r.calendarYear,
    calendarYearEth: r.calendarYearEth,
    hireDateSnapshot: r.hireDateSnapshot.toISOString(),
    tenureYears: r.tenureYears,
    baseStatutoryDays: r.baseStatutoryDays,
    serviceIncrementDays: r.serviceIncrementDays,
    statutoryDays: r.statutoryDays,
    carriedOverDays: r.carriedOverDays,
    totalEntitlementDays: r.totalEntitlementDays,
    staggeredBatch: r.staggeredBatch,
    scheduledStart: r.scheduledStart.toISOString(),
    scheduledEnd: r.scheduledEnd.toISOString(),
    scheduledDurationDays: r.scheduledDurationDays,
    reliefEmployeeId: r.reliefEmployeeId,
    reliefEmployeeName: r.reliefEmployeeName,
    handoverPlan: r.handoverPlan,
    isPostponed: r.isPostponed,
    postponementReason: r.postponementReason,
    postponementJustification: r.postponementJustification,
    postponedToDate: r.postponedToDate ? r.postponedToDate.toISOString() : null,
    postponementApprovedBy: r.postponementApprovedBy,
    consecutivePostponementYears: r.consecutivePostponementYears,
    status: r.status,
    supervisorName: r.supervisorName,
    hrApproverName: r.hrApproverName,
    remarks: r.remarks,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <LeaveRosterClientView
        rosters={serializedRosters}
        employees={rosterEmployees}
        projects={rosterProjects}
        departments={departments}
      />
    </div>
  );
}
