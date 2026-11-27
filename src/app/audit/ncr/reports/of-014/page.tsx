import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { OF014ClientView, SerializedNcrRecord } from "./OF014ClientView";

export const dynamic = "force-dynamic";

export default async function OfficialOF014NcrPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "QUALITY_REPORTS")
    : null;

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const inspectionWhere: any = {
    OR: [{ ncrIssued: true }, { result: "FAIL" }, { ncrNumber: { not: null } }],
  };

  if (accessibleProjectIds !== null) {
    inspectionWhere.projectId = { in: accessibleProjectIds };
  }

  const [inspectionsRaw, projectsRaw] = await Promise.all([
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
        code: true,
        name: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

  const serializedRecords: SerializedNcrRecord[] = inspectionsRaw.map((rec) => ({
    id: rec.id,
    inspectionNo: rec.inspectionNo,
    formCode: rec.formCode || "OF/AGA/QAD/014",
    docRef: rec.docRef || "OF/AGA/QAD/014",
    issueNo: rec.issueNo || "01",
    inspectionType: rec.inspectionType,
    date: rec.date.toISOString(),
    dateEth: rec.dateEth,
    inspector: rec.inspector,
    result: rec.result,
    remarks: rec.remarks,
    rfiNumber: rec.rfiNumber,
    chainageLocation: rec.chainageLocation,
    structureElement: rec.structureElement,
    targetSpecification: rec.targetSpecification,
    measuredValue: rec.measuredValue ? Number(rec.measuredValue) : null,
    slumpMm: rec.slumpMm ? Number(rec.slumpMm) : null,
    sampleAgeDays: rec.sampleAgeDays,
    supervisingConsultant: rec.supervisingConsultant,
    consultantEngineerName: rec.consultantEngineerName,
    consultantApprovalDate: rec.consultantApprovalDate
      ? rec.consultantApprovalDate.toISOString()
      : null,
    ncrIssued: rec.ncrIssued,
    ncrNumber: rec.ncrNumber || (rec.inspectionNo ? `NCR-${rec.inspectionNo.replace("QC-", "")}` : "NCR-PENDING"),
    ncrResolution: rec.ncrResolution,
    qaQcManager: rec.qaQcManager || "Eng. Sisay G. (Chief QA/QC Directorate)",
    siteEngineer: rec.siteEngineer || "Site Resident Engineer",
    projectId: rec.projectId,
    project: {
      id: rec.project.id,
      code: rec.project.code,
      name: rec.project.name,
      location: rec.project.location,
    },
  }));

  return (
    <OF014ClientView
      records={serializedRecords}
      projectOptions={projectsRaw}
    />
  );
}
