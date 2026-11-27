import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF071ClientView,
  SerializedSafetyIncident,
  SerializedToolboxTalk,
} from "./OF071ClientView";

export const dynamic = "force-dynamic";

export default async function OF071HseReportPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SITE_DIARY")
    : null;

  const [incidents, toolboxTalks, projects] = await Promise.all([
    prisma.safetyIncident.findMany({
      where:
        accessibleProjectIds !== null
          ? {
              OR: [
                { projectId: null },
                { projectId: { in: accessibleProjectIds } },
              ],
            }
          : undefined,
      include: {
        employee: true,
        project: true,
      },
      orderBy: { incidentDate: "desc" },
    }),
    prisma.toolboxTalkRecord.findMany({
      where:
        accessibleProjectIds !== null
          ? { projectId: { in: accessibleProjectIds } }
          : undefined,
      include: {
        project: true,
      },
      orderBy: { talkDate: "desc" },
    }),
    prisma.project.findMany({
      where:
        accessibleProjectIds !== null
          ? { id: { in: accessibleProjectIds } }
          : undefined,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedIncidents: SerializedSafetyIncident[] = incidents.map((inc) => ({
    id: inc.id,
    incidentNo: inc.incidentNo,
    employeeCode: inc.employee.employeeCode,
    employeeName: `${inc.employee.firstName} ${inc.employee.lastName}`,
    department: inc.employee.department,
    projectId: inc.projectId || "HO",
    projectCode: inc.project?.code || "HO",
    projectName: inc.project?.name || "Head Office / Central Workshop",
    projectLocation: (inc.project as any)?.location || null,
    incidentDate: inc.incidentDate.toISOString(),
    incidentDateEth: inc.incidentDateEth,
    timeOfDay: inc.timeOfDay,
    exactLocation: inc.exactLocation,
    shiftType: inc.shiftType,
    severity: inc.severity,
    injuryNature: inc.injuryNature,
    bodyPartAffected: inc.bodyPartAffected,
    incidentDescription: inc.incidentDescription,
    immediateCauses: inc.immediateCauses,
    rootCauses: inc.rootCauses,
    correctiveActions: inc.correctiveActions,
    preventativeMeasures: inc.preventativeMeasures,
    lostWorkDays: inc.lostWorkDays,
    molsaNotified: inc.molsaNotified,
    safetyOfficerName: inc.safetyOfficerName,
    residentEngineerName: inc.residentEngineerName,
    status: inc.status,
  }));

  const serializedToolboxTalks: SerializedToolboxTalk[] = toolboxTalks.map((tbt) => ({
    id: tbt.id,
    tbtNumber: tbt.tbtNumber,
    projectId: tbt.projectId,
    projectName: tbt.project.name,
    projectCode: tbt.project.code,
    talkDate: tbt.talkDate.toISOString(),
    timeOfDay: tbt.timeOfDay,
    siteLocation: tbt.siteLocation,
    tradeCrew: tbt.tradeCrew,
    topicCategory: tbt.topicCategory,
    topicTitle: tbt.topicTitle,
    keyHazardsIdentified: tbt.keyHazardsIdentified,
    controlMeasuresAgreed: tbt.controlMeasuresAgreed,
    attendeesCount: tbt.attendeesCount,
    attendeeNames: tbt.attendeeNames,
    leaderName: tbt.leaderName,
    supervisorName: tbt.supervisorName,
    verifiedBy: tbt.verifiedBy,
    safetyPledgeSigned: tbt.safetyPledgeSigned,
    status: tbt.status,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <OF071ClientView
        incidents={serializedIncidents}
        toolboxTalks={serializedToolboxTalks}
        projects={projects}
      />
    </div>
  );
}
