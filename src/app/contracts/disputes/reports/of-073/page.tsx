import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF073ClientView,
  SerializedDisputeAdjudication,
} from "./OF073ClientView";

export const dynamic = "force-dynamic";

export default async function OF073DisputeReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const disputeWhere =
    accessibleProjectIds !== null
      ? {
          OR: [
            { projectId: null },
            { projectId: { in: accessibleProjectIds } },
          ],
        }
      : {};

  const contractWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const [disputesRaw, contractsRaw] = await Promise.all([
    prisma.disputeAdjudication.findMany({
      where: disputeWhere,
      include: {
        contract: {
          select: {
            id: true,
            contractNo: true,
            title: true,
            clientName: true,
          },
        },
        project: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        claim: {
          select: {
            id: true,
            claimNo: true,
            claimTitle: true,
          },
        },
      },
      orderBy: { referralDate: "desc" },
    }),
    prisma.contract.findMany({
      where: contractWhere,
      select: {
        id: true,
        contractNo: true,
        title: true,
        clientName: true,
      },
      orderBy: { contractNo: "asc" },
    }),
  ]);

  const disputes: SerializedDisputeAdjudication[] = disputesRaw.map((d) => ({
    id: d.id,
    disputeNo: d.disputeNo,
    formCode: d.formCode || "MODEL DAB-01",
    docRef: d.docRef || "OF/AGA/CON/073",
    issueNo: d.issueNo || "01 • 2026",
    title: d.title,
    disputeType: d.disputeType,
    referralParty: d.referralParty,
    referralDate: d.referralDate.toISOString(),
    referralDateEth: d.referralDateEth,
    statutoryDeadline84: d.statutoryDeadline84.toISOString(),
    dabBoardType: d.dabBoardType,
    chairmanName: d.chairmanName,
    contractorMember: d.contractorMember,
    employerMember: d.employerMember,
    adjudicatorFeePerDay: d.adjudicatorFeePerDay ? Number(d.adjudicatorFeePerDay) : null,
    claimedAmount: Number(d.claimedAmount),
    claimedEotDays: d.claimedEotDays,
    engineerDeterminationAmount: Number(d.engineerDeterminationAmount),
    engineerDeterminationEot: d.engineerDeterminationEot,
    hearingDate: d.hearingDate ? d.hearingDate.toISOString() : null,
    hearingLocation: d.hearingLocation,
    dabDecisionDate: d.dabDecisionDate ? d.dabDecisionDate.toISOString() : null,
    awardedAmount: Number(d.awardedAmount),
    awardedEotDays: d.awardedEotDays,
    dabDecisionSummary: d.dabDecisionSummary,
    interestRate: d.interestRate ? Number(d.interestRate) : null,
    nodSubmitted: d.nodSubmitted,
    nodDate: d.nodDate ? d.nodDate.toISOString() : null,
    nodParty: d.nodParty,
    nodRef: d.nodRef,
    statutoryNodDeadline28: d.statutoryNodDeadline28 ? d.statutoryNodDeadline28.toISOString() : null,
    amicableSettlementExpiry: d.amicableSettlementExpiry ? d.amicableSettlementExpiry.toISOString() : null,
    arbitrationForum: d.arbitrationForum,
    arbitrationRef: d.arbitrationRef,
    arbitrationTribunal: d.arbitrationTribunal,
    arbitrationAwardAmount: d.arbitrationAwardAmount ? Number(d.arbitrationAwardAmount) : null,
    arbitrationAwardEotDays: d.arbitrationAwardEotDays,
    status: d.status,
    contractorRepresentative: d.contractorRepresentative,
    supervisingConsultant: d.supervisingConsultant,
    employerRepresentative: d.employerRepresentative,
    adjudicatorSignatory: d.adjudicatorSignatory,
    contractId: d.contractId,
    contract: d.contract
      ? {
          contractNo: d.contract.contractNo,
          title: d.contract.title,
          clientName: d.contract.clientName,
        }
      : null,
    projectId: d.projectId,
    project: d.project
      ? {
          code: d.project.code,
          name: d.project.name,
        }
      : null,
    claimId: d.claimId,
    claim: d.claim
      ? {
          claimNo: d.claim.claimNo,
          claimTitle: d.claim.claimTitle,
        }
      : null,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));

  const contracts = contractsRaw.map((c) => ({
    id: c.id,
    contractNo: c.contractNo,
    title: c.title,
    clientName: c.clientName,
  }));

  return (
    <OF073ClientView
      disputes={disputes}
      contracts={contracts}
    />
  );
}
