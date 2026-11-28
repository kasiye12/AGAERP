import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF045ClientView,
  SerializedContractClaim,
} from "./OF045ClientView";

export const dynamic = "force-dynamic";

export default async function OF045ClaimReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const claimWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [claimsRaw, projects] = await Promise.all([
    prisma.contractClaim.findMany({
      where: claimWhere,
      include: {
        contract: true,
        project: true,
        costs: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: {
        noticeDate: "desc",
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

  const serializedClaims: SerializedContractClaim[] = claimsRaw.map((c) => ({
    id: c.id,
    claimNo: c.claimNo,
    formCode: c.formCode,
    docRef: c.docRef,
    issueNo: c.issueNo,
    contractId: c.contractId,
    contractNo: c.contract?.contractNo || "Central Contract",
    contractTitle: c.contract?.title || "Main Project Works",
    clientName: c.contract?.clientName || "Public Authority Client",
    projectId: c.projectId,
    projectName: c.project?.name || "Corporate Project",
    projectCode: c.project?.code || "HO",
    claimTitle: c.claimTitle,
    clauseReference: c.clauseReference,
    claimCategory: c.claimCategory,
    eventStartDate: c.eventStartDate.toISOString(),
    eventEndDate: c.eventEndDate ? c.eventEndDate.toISOString() : null,
    noticeDate: c.noticeDate.toISOString(),
    noticeRef: c.noticeRef,
    detailedSubmissionDate: c.detailedSubmissionDate ? c.detailedSubmissionDate.toISOString() : null,
    eotDaysClaimed: c.eotDaysClaimed,
    financialAmountClaimed: Number(c.financialAmountClaimed),
    eotDaysApproved: c.eotDaysApproved,
    financialAmountApproved: Number(c.financialAmountApproved),
    status: c.status,
    justification: c.justification,
    contemporaryRecords: c.contemporaryRecords,
    engineerDeterminationRef: c.engineerDeterminationRef,
    engineerDeterminationNotes: c.engineerDeterminationNotes,
    leadClaimEngineer: c.leadClaimEngineer,
    approvedBy: c.approvedBy,
    costs: c.costs.map((k) => ({
      id: k.id,
      costCategory: k.costCategory,
      description: k.description,
      quantity: Number(k.quantity),
      unit: k.unit,
      unitRate: Number(k.unitRate),
      claimedTotal: Number(k.claimedTotal),
      approvedTotal: Number(k.approvedTotal),
      remarks: k.remarks,
    })),
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <OF045ClientView
        claims={serializedClaims}
        projects={projects}
      />
    </div>
  );
}
