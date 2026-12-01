import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF020ManpowerClientView,
  SerializedManpowerDossier,
} from "./OF020ManpowerClientView";

export const dynamic = "force-dynamic";

function safeJsonArray(raw: string | null): any[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default async function OF020ManpowerReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SITE_DIARY")
    : null;

  const projectWhere =
    accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : {};
  const reportWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const [reportsRaw, projects] = await Promise.all([
    prisma.dailyManpowerReport.findMany({
      where: reportWhere,
      include: {
        project: {
          select: { id: true, code: true, name: true, location: true },
        },
      },
      orderBy: [{ reportDate: "desc" }, { createdAt: "desc" }],
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const serializedReports: SerializedManpowerDossier[] = reportsRaw.map((r) => ({
    id: r.id,
    reportNumber: r.reportNumber,
    reportDate: r.reportDate.toISOString(),
    reportDateEth: r.reportDateEth || "",
    projectId: r.projectId,
    projectCode: r.project?.code || "PRJ",
    projectName: r.project?.name || "Unknown Project",
    projectLocation: r.project?.location || null,
    shiftType: r.shiftType,
    weatherCondition: r.weatherCondition,
    siteCondition: r.siteCondition,
    hoursLost: Number(r.hoursLost),
    temperatureCelsius: r.temperatureCelsius ?? 24,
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
    dailyLaborRoster: safeJsonArray(r.dailyLaborRoster),
    gangDistribution: safeJsonArray(r.gangDistribution),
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
  }));

  return (
    <OF020ManpowerClientView reports={serializedReports} projects={projects} />
  );
}
