import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { QualityClientView } from "./QualityClientView";
import { ProjectOption } from "./QualityModals";

export const dynamic = "force-dynamic";

interface QualityInspectionsPageProps {
  searchParams?: Promise<{
    projectId?: string;
    project?: string;
  }>;
}

export default async function QualityInspectionsPage({
  searchParams,
}: QualityInspectionsPageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const requestedProjectId = resolvedParams.projectId || resolvedParams.project;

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

  const [inspectionsRaw, projectsRaw] = await Promise.all([
    prisma.qualityInspection.findMany({
      where: inspectionWhere,
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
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

  // Clean serialization across Next.js Server-to-Client boundary
  const inspections = inspectionsRaw.map((i) => ({
    id: i.id,
    inspectionNo: i.inspectionNo,
    formCode: i.formCode,
    docRef: i.docRef,
    issueNo: i.issueNo,
    projectId: i.projectId,
    project: i.project
      ? {
          id: i.project.id,
          code: i.project.code,
          name: i.project.name,
        }
      : null,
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
    measuredValue: i.measuredValue !== null ? Number(i.measuredValue) : null,
    slumpMm: i.slumpMm !== null ? Number(i.slumpMm) : null,
    sampleAgeDays: i.sampleAgeDays !== null ? Number(i.sampleAgeDays) : null,
    supervisingConsultant: i.supervisingConsultant,
    consultantEngineerName: i.consultantEngineerName,
    ncrIssued: i.ncrIssued,
    ncrNumber: i.ncrNumber,
    ncrResolution: i.ncrResolution,
    qaQcManager: i.qaQcManager,
    siteEngineer: i.siteEngineer,
    createdAt: i.createdAt.toISOString(),
    updatedAt: i.updatedAt.toISOString(),
  }));

  const projects: ProjectOption[] = projectsRaw.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
  }));

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <QualityClientView
        inspections={inspections}
        projects={projects}
        initialProjectId={requestedProjectId}
      />
    </div>
  );
}
