import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF028ClientView,
  SerializedSiteInstruction,
} from "./OF028ClientView";

export const dynamic = "force-dynamic";

export default async function OF028SiteInstructionReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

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

  const [instructionsRaw, projects] = await Promise.all([
    prisma.siteInstruction.findMany({
      where: instructionWhere,
      include: {
        project: true,
        contract: true,
      },
      orderBy: {
        issuanceDate: "desc",
      },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: {
        code: "asc",
      },
    }),
  ]);

  const serializedInstructions: SerializedSiteInstruction[] = instructionsRaw.map((inst) => ({
    id: inst.id,
    instructionNo: inst.instructionNo,
    formCode: inst.formCode,
    docRef: inst.docRef,
    issueNo: inst.issueNo,
    title: inst.title,
    instructionType: inst.instructionType,
    priority: inst.priority,
    issuanceDate: inst.issuanceDate.toISOString(),
    issuanceDateEth: inst.issuanceDateEth,
    complianceDeadline: inst.complianceDeadline ? inst.complianceDeadline.toISOString() : null,
    statutoryConfirmation2Day: inst.statutoryConfirmation2Day ? inst.statutoryConfirmation2Day.toISOString() : null,
    isOralConfirmation: inst.isOralConfirmation,
    locationChainage: inst.locationChainage,
    structureElement: inst.structureElement,
    drawingReferences: inst.drawingReferences,
    instructionDetails: inst.instructionDetails,
    costImpactType: inst.costImpactType,
    estimatedCostImpact: inst.estimatedCostImpact !== null && inst.estimatedCostImpact !== undefined ? Number(inst.estimatedCostImpact) : 0,
    timeImpactType: inst.timeImpactType,
    estimatedDelayDays: inst.estimatedDelayDays || 0,
    status: inst.status,
    linkedVariationOrderRef: inst.linkedVariationOrderRef,
    linkedClaimRef: inst.linkedClaimRef,
    issuingEngineer: inst.issuingEngineer,
    supervisingFirm: inst.supervisingFirm,
    contractorRepresentative: inst.contractorRepresentative,
    qaQcInspector: inst.qaQcInspector,
    commercialQsReviewer: inst.commercialQsReviewer,
    acknowledgedAt: inst.acknowledgedAt ? inst.acknowledgedAt.toISOString() : null,
    acknowledgmentRemarks: inst.acknowledgmentRemarks,
    completionNotes: inst.completionNotes,
    inspectedAt: inst.inspectedAt ? inst.inspectedAt.toISOString() : null,
    inspectedBy: inst.inspectedBy,
    securityHash: inst.securityHash,
    securityLevel: inst.securityLevel,
    projectId: inst.projectId,
    projectName: inst.project?.name || "Corporate Project",
    projectCode: inst.project?.code || "HO",
    projectLocation: inst.project?.location || null,
    contractId: inst.contractId,
    contractNo: inst.contract?.contractNo || null,
    contractTitle: inst.contract?.title || null,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <OF028ClientView
        instructions={serializedInstructions}
        projects={projects}
      />
    </div>
  );
}
