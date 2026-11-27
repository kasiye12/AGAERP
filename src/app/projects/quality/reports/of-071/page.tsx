import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF071QcClientView,
  SerializedQualityInspection,
} from "./OF071QcClientView";

export const dynamic = "force-dynamic";

export default async function OF071QualityReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "QUALITY_REPORTS")
    : null;

  const inspectionWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [inspectionsRaw, projects] = await Promise.all([
    prisma.qualityInspection.findMany({
      where: inspectionWhere,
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
      orderBy: { date: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

  const serializedInspections: SerializedQualityInspection[] = inspectionsRaw.map((i) => ({
    id: i.id,
    inspectionNo: i.inspectionNo,
    formCode: i.formCode,
    docRef: i.docRef,
    issueNo: i.issueNo,
    inspectionType: i.inspectionType,
    date: i.date.toISOString(),
    dateEth: i.dateEth,
    inspector: i.inspector,
    result: i.result,
    remarks: i.remarks,
    rfiNumber: i.rfiNumber,
    chainageLocation: i.chainageLocation,
    structureElement: i.structureElement,
    targetSpecification: i.targetSpecification,
    measuredValue: i.measuredValue ? Number(i.measuredValue) : null,
    slumpMm: i.slumpMm ? Number(i.slumpMm) : null,
    sampleAgeDays: i.sampleAgeDays,
    supervisingConsultant: i.supervisingConsultant,
    consultantEngineerName: i.consultantEngineerName,
    consultantApprovalDate: i.consultantApprovalDate ? i.consultantApprovalDate.toISOString() : null,
    ncrIssued: i.ncrIssued,
    ncrNumber: i.ncrNumber,
    ncrResolution: i.ncrResolution,
    qaQcManager: i.qaQcManager,
    siteEngineer: i.siteEngineer,
    securityHash: i.securityHash,
    projectId: i.projectId,
    projectName: i.project.name,
    projectCode: i.project.code,
    projectLocation: i.project.location || null,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <OF071QcClientView
        inspections={serializedInspections}
        projects={projects}
      />
    </div>
  );
}
