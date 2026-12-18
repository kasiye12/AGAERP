import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";
import DailyManpowerClientView from "./DailyManpowerClientView";
import {
  SerializedDailyManpowerReport,
  ProjectOption,
  EmployeeOption,
} from "./DailyManpowerModals";
import {
  SerializedDailyWorker,
  SerializedDailyWorkerAttendance,
} from "./workerTypes";

export const dynamic = "force-dynamic";

export default async function DailyManpowerPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SITE_DIARY")
    : null;

  const projectWhere = accessibleProjectIds !== null
    ? { id: { in: accessibleProjectIds } }
    : undefined;

  const reportWhere = accessibleProjectIds !== null
    ? { projectId: { in: accessibleProjectIds } }
    : undefined;

  const [projects, employees, rawReports, companySetting, rawWorkers, rawAttendances, rawWorkLocations] = await Promise.all([
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        code: true,
        name: true,
        location: true,
      },
      orderBy: { code: "asc" },
    }),
    prisma.employee.findMany({
      where: { status: { in: ["ACTIVE", "ON_LEAVE"] } },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        department: true,
        position: true,
        employmentType: true,
        projectId: true,
      },
      orderBy: { employeeCode: "asc" },
    }),
    prisma.dailyManpowerReport.findMany({
      where: reportWhere,
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
            location: true,
          },
        },
      },
      orderBy: [{ reportDate: "desc" }, { createdAt: "desc" }],
    }),
    getCompanySettings(),
    prisma.dailyWorker.findMany({
      where: accessibleProjectIds !== null
        ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
        : undefined,
      include: {
        project: { select: { id: true, name: true } },
        attendances: {
          select: { approvedDays: true, calculatedWage: true },
        },
      },
      orderBy: { workerCode: "asc" },
    }),
    prisma.dailyWorkerAttendance.findMany({
      where: accessibleProjectIds !== null
        ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
        : undefined,
      include: {
        worker: {
          select: {
            id: true,
            workerCode: true,
            fullName: true,
            trade: true,
            overtimeHourlyRate: true,
          },
        },
        project: { select: { id: true, name: true } },
      },
      orderBy: [{ workDate: "desc" }, { createdAt: "desc" }],
      take: 2500,
    }),
    prisma.workLocation.findMany({
      select: { name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedReports: SerializedDailyManpowerReport[] = rawReports.map((r) => {
    let permanentRoster = [];
    let contractRoster = [];
    let dailyLaborRoster = [];
    let gangDistribution = [];

    try {
      if (r.permanentRoster) permanentRoster = JSON.parse(r.permanentRoster);
    } catch {}
    try {
      if (r.contractRoster) contractRoster = JSON.parse(r.contractRoster);
    } catch {}
    try {
      if (r.dailyLaborRoster) dailyLaborRoster = JSON.parse(r.dailyLaborRoster);
    } catch {}
    try {
      if (r.gangDistribution) gangDistribution = JSON.parse(r.gangDistribution);
    } catch {}

    return {
      id: r.id,
      reportNumber: r.reportNumber,
      reportDate: r.reportDate.toISOString(),
      reportDateEth: r.reportDateEth || "",
      projectId: r.projectId,
      projectName: r.project?.name || "Unknown Project",
      projectCode: r.project?.code || "PRJ",
      projectLocation: r.project?.location || null,
      shiftType: r.shiftType,
      weatherCondition: r.weatherCondition,
      siteCondition: r.siteCondition,
      hoursLost: Number(r.hoursLost),
      temperatureCelsius: r.temperatureCelsius || 24,
      workingHours: Number(r.workingHours),
      permanentCount: r.permanentCount,
      contractCount: r.contractCount,
      dailyCasualCount: r.dailyCasualCount,
      totalManpower: r.totalManpower,
      skilledCasualCount: r.skilledCasualCount,
      unskilledCasualCount: r.unskilledCasualCount,
      totalDailyWages: Number(r.totalDailyWages),
      totalOvertimeHours: Number(r.totalOvertimeHours),
      totalOvertimePay: Number(r.totalOvertimePay),
      permanentRoster,
      contractRoster,
      dailyLaborRoster,
      gangDistribution,
      workActivities: r.workActivities || "",
      chainageLocation: r.chainageLocation || "",
      safetyIncidents: r.safetyIncidents || "No HSE incidents recorded",
      adequateManpower: r.adequateManpower,
      remarks: r.remarks || "",
      preparedBy: r.preparedBy || "Site Timekeeper",
      preparedByTitle: r.preparedByTitle || "Site Timekeeper / HR Officer",
      verifiedBy: r.verifiedBy,
      verifiedByTitle: r.verifiedByTitle || "Resident Engineer / Site Coordinator",
      approvedBy: r.approvedBy,
      approvedByTitle: r.approvedByTitle || "Project Manager",
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    };
  });

  const projectOptions: ProjectOption[] = projects.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    location: p.location,
  }));

  const employeeOptions: EmployeeOption[] = employees.map((e) => ({
    id: e.id,
    employeeCode: e.employeeCode,
    firstName: e.firstName,
    lastName: e.lastName,
    department: e.department,
    position: e.position,
    employmentType: e.employmentType,
    projectId: e.projectId,
  }));

  const letterheadSettings = {
    companyNameEn: companySetting.companyNameEn,
    companyNameAm: companySetting.companyNameAm,
    grade: companySetting.grade,
    tinNumber: companySetting.tinNumber,
    vatNumber: companySetting.vatNumber,
    phone: companySetting.phone,
    email: companySetting.email,
    address: companySetting.address,
    poBox: companySetting.poBox,
    logoUrl: companySetting.logoUrl,
  };

  const serializedWorkers: SerializedDailyWorker[] = rawWorkers.map((w) => {
    const totalDaysWorked = w.attendances.reduce(
      (sum, a) => sum + Number(a.approvedDays || 0),
      0
    );
    const totalEarnedWage = w.attendances.reduce(
      (sum, a) => sum + Number(a.calculatedWage || 0),
      0
    );
    return {
      id: w.id,
      workerCode: w.workerCode,
      fullName: w.fullName,
      fullNameAmharic: w.fullNameAmharic,
      phone: w.phone,
      nationalId: w.nationalId,
      trade: w.trade,
      skillLevel: w.skillLevel,
      department: w.department,
      location: w.location,
      projectId: w.projectId,
      projectName: w.project?.name || null,
      dailyWageRate: Number(w.dailyWageRate),
      overtimeHourlyRate: Number(w.overtimeHourlyRate),
      hireDate: w.hireDate.toISOString(),
      status: w.status,
      notes: w.notes,
      totalDaysWorked,
      totalEarnedWage,
    };
  });

  const serializedWorkerAttendances: SerializedDailyWorkerAttendance[] = rawAttendances.map((a) => ({
    id: a.id,
    workerId: a.workerId,
    workerCode: a.worker.workerCode,
    workerName: a.worker.fullName,
    trade: a.worker.trade,
    workDate: a.workDate.toISOString(),
    workDateKey: a.workDate.toISOString().split("T")[0],
    projectId: a.projectId,
    projectName: a.project?.name || null,
    location: a.location,
    department: a.department,
    attendanceStatus: a.attendanceStatus,
    approvedDays: Number(a.approvedDays),
    regularHours: Number(a.regularHours),
    otHours: Number(a.otHours),
    dailyRateApplied: Number(a.dailyRateApplied),
    overtimeHourlyRate: Number(a.worker.overtimeHourlyRate || 0),
    calculatedWage: Number(a.calculatedWage),
    approvalStatus: a.approvalStatus,
    approvedBy: a.approvedBy,
    approvedAt: a.approvedAt ? a.approvedAt.toISOString() : null,
    remarks: a.remarks,
  }));

  const locations = rawWorkLocations.map((l) => l.name);

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <DailyManpowerClientView
        reports={serializedReports}
        projects={projectOptions}
        employees={employeeOptions}
        dailyWorkers={serializedWorkers}
        workerAttendances={serializedWorkerAttendances}
        locations={locations}
        letterheadSettings={letterheadSettings}
      />
    </div>
  );
}
