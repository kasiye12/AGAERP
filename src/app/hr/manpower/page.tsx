import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import DailyManpowerClientView from "./DailyManpowerClientView";
import {
  SerializedDailyManpowerReport,
  ProjectOption,
  EmployeeOption,
} from "./DailyManpowerModals";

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

  const [projects, employees, rawReports, companySetting] = await Promise.all([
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
    prisma.companySetting.findFirst(),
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

  const letterheadSettings = companySetting
    ? {
        companyNameEn: companySetting.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE",
        companyNameAm: companySetting.companyNameAm || "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ",
        grade: companySetting.grade || "GRADE 1 GENERAL CONTRACTOR (GC-1)",
        tinNumber: companySetting.tinNumber || "0001234567",
        vatNumber: companySetting.vatNumber || "9876543210",
        phone: companySetting.phone || "+251 11 000 0000",
        email: companySetting.email || "info@generalcontractor.et",
        address: companySetting.address || "Addis Ababa, Ethiopia",
        poBox: companySetting.poBox || "1000",
        logoUrl: companySetting.logoUrl,
      }
    : undefined;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <DailyManpowerClientView
        reports={serializedReports}
        projects={projectOptions}
        employees={employeeOptions}
        letterheadSettings={letterheadSettings}
      />
    </div>
  );
}
