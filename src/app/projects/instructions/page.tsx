import { prisma } from "@/lib/prisma";
import { InstructionsClientView } from "./InstructionsClientView";
import { ProjectOption } from "./InstructionModals";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

interface SiteInstructionsPageProps {
  searchParams?: Promise<{
    projectId?: string;
    project?: string;
  }>;
}

export default async function SiteInstructionsPage({
  searchParams,
}: SiteInstructionsPageProps) {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const requestedProjectId = resolvedParams.projectId || resolvedParams.project;

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const instructionWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [instructionsRaw, projectsRaw] = await Promise.all([
    prisma.siteInstruction.findMany({
      where: instructionWhere,
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        contract: {
          select: {
            id: true,
            contractNo: true,
            title: true,
          },
        },
      },
      orderBy: { issuanceDate: "desc" },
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

  // Clean serialization across Server-to-Client boundary
  const instructions = instructionsRaw.map((i) => ({
    id: i.id,
    instructionNo: i.instructionNo,
    formCode: i.formCode,
    docRef: i.docRef,
    issueNo: i.issueNo,
    title: i.title,
    instructionType: i.instructionType,
    priority: i.priority,
    issuanceDate: i.issuanceDate.toISOString(),
    issuanceDateEth: i.issuanceDateEth,
    complianceDeadline: i.complianceDeadline ? i.complianceDeadline.toISOString() : null,
    statutoryConfirmation2Day: i.statutoryConfirmation2Day ? i.statutoryConfirmation2Day.toISOString() : null,
    isOralConfirmation: i.isOralConfirmation,
    locationChainage: i.locationChainage,
    structureElement: i.structureElement,
    drawingReferences: i.drawingReferences,
    instructionDetails: i.instructionDetails,
    costImpactType: i.costImpactType,
    estimatedCostImpact: i.estimatedCostImpact ? Number(i.estimatedCostImpact) : 0,
    timeImpactType: i.timeImpactType,
    estimatedDelayDays: i.estimatedDelayDays || 0,
    status: i.status,
    linkedVariationOrderRef: i.linkedVariationOrderRef,
    linkedClaimRef: i.linkedClaimRef,
    issuingEngineer: i.issuingEngineer,
    supervisingFirm: i.supervisingFirm,
    contractorRepresentative: i.contractorRepresentative,
    qaQcInspector: i.qaQcInspector,
    commercialQsReviewer: i.commercialQsReviewer,
    acknowledgedAt: i.acknowledgedAt ? i.acknowledgedAt.toISOString() : null,
    acknowledgmentRemarks: i.acknowledgmentRemarks,
    completionNotes: i.completionNotes,
    inspectedAt: i.inspectedAt ? i.inspectedAt.toISOString() : null,
    inspectedBy: i.inspectedBy,
    securityHash: i.securityHash,
    securityLevel: i.securityLevel,
    projectId: i.projectId,
    project: i.project
      ? {
          id: i.project.id,
          code: i.project.code,
          name: i.project.name,
        }
      : null,
    contractId: i.contractId,
    contract: i.contract
      ? {
          id: i.contract.id,
          contractNo: i.contract.contractNo,
          title: i.contract.title,
        }
      : null,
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
      <InstructionsClientView
        instructions={instructions}
        projects={projects}
        initialProjectId={requestedProjectId}
      />
    </div>
  );
}
