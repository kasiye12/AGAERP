import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF061ClientView,
  SerializedSubcontractFPC,
} from "./OF061ClientView";

export const dynamic = "force-dynamic";

export default async function OF061SubcontractFinalAccountPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SUBCONTRACTORS")
    : null;

  const projectFilter =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : {};

  const [rawFPCs, projects, subcontractors] = await Promise.all([
    prisma.subcontractorFinalAccount.findMany({
      where: projectFilter,
      include: {
        subContractor: {
          select: {
            id: true,
            name: true,
            tinNumber: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: { settlementDate: "desc" },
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
    prisma.subContractor.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const finalAccounts: SerializedSubcontractFPC[] = rawFPCs.map((fpc) => ({
    id: fpc.id,
    fpcNumber: fpc.fpcNumber,
    formCode: fpc.formCode,
    docRef: fpc.docRef,
    issueNo: fpc.issueNo,
    subContractorId: fpc.subContractorId,
    subcontractorName: fpc.subContractor?.name || "Unknown Subcontractor",
    subcontractorTin: fpc.subContractor?.tinNumber || null,
    projectId: fpc.projectId,
    projectName: fpc.project?.name || "Unknown Project",
    projectCode: fpc.project?.code || "N/A",
    title: fpc.title,
    scopeSummary: fpc.scopeSummary,
    originalContractSum: Number(fpc.originalContractSum || 0),
    approvedVariationsSum: Number(fpc.approvedVariationsSum || 0),
    claimsDayworksSum: Number(fpc.claimsDayworksSum || 0),
    finalContractValue: Number(fpc.finalContractValue || 0),
    previousIpcGrossPaid: Number(fpc.previousIpcGrossPaid || 0),
    advancePaid: Number(fpc.advancePaid || 0),
    advanceRecovered: Number(fpc.advanceRecovered || 0),
    advanceUnrecovered: Number(fpc.advanceUnrecovered || 0),
    retentionWithheldTotal: Number(fpc.retentionWithheldTotal || 0),
    retentionReleasedFinal: Number(fpc.retentionReleasedFinal || 0),
    contraChargesTotal: Number(fpc.contraChargesTotal || 0),
    liquidatedDamagesTotal: Number(fpc.liquidatedDamagesTotal || 0),
    otherAdjustments: Number(fpc.otherAdjustments || 0),
    vatRate: Number(fpc.vatRate || 15),
    vatAmountFinal: Number(fpc.vatAmountFinal || 0),
    whtRate: Number(fpc.whtRate || 2),
    whtAmountFinal: Number(fpc.whtAmountFinal || 0),
    netFinalPayable: Number(fpc.netFinalPayable || 0),
    settlementDirection: fpc.settlementDirection,
    takingOverDate: fpc.takingOverDate ? fpc.takingOverDate.toISOString() : null,
    defectLiabilityEndDate: fpc.defectLiabilityEndDate
      ? fpc.defectLiabilityEndDate.toISOString()
      : null,
    defectsRectified: Boolean(fpc.defectsRectified),
    asBuiltSubmitted: Boolean(fpc.asBuiltSubmitted),
    siteCleared: Boolean(fpc.siteCleared),
    dischargeSigned: Boolean(fpc.dischargeSigned),
    dischargeDeedRef: fpc.dischargeDeedRef,
    status: fpc.status,
    settlementDate: fpc.settlementDate.toISOString(),
    preparedBy: fpc.preparedBy,
    verifiedBy: fpc.verifiedBy,
    certifiedBy: fpc.certifiedBy,
    approvedBy: fpc.approvedBy,
    subcontractorRep: fpc.subcontractorRep,
    paymentVoucherId: fpc.paymentVoucherId,
    createdAt: fpc.createdAt.toISOString(),
  }));

  return (
    <OF061ClientView
      finalAccounts={finalAccounts}
      projects={projects}
      subcontractors={subcontractors}
    />
  );
}
