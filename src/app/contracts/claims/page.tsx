import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { ClaimsClientView } from "./ClaimsClientView";
import { ContractOption, ProjectOption } from "./ClaimModals";

export const dynamic = "force-dynamic";

export default async function ContractClaimsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const [claimsRaw, contractsRaw, projectsRaw] = await Promise.all([
    prisma.contractClaim.findMany({
      where:
        accessibleProjectIds !== null
          ? { projectId: { in: accessibleProjectIds } }
          : undefined,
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
        costs: {
          orderBy: { createdAt: "asc" },
        },
        cadWeeklyReports: {
          select: {
            id: true,
            reportNo: true,
            weekStartDate: true,
            weekEndDate: true,
            weekNo: true,
            status: true,
          },
        },
      },
      orderBy: { noticeDate: "desc" },
    }),
    prisma.contract.findMany({
      where:
        accessibleProjectIds !== null
          ? {
              OR: [
                { projectId: null },
                { projectId: { in: accessibleProjectIds } },
              ],
            }
          : undefined,
      select: {
        id: true,
        contractNo: true,
        title: true,
        clientName: true,
        projectId: true,
      },
      orderBy: { contractNo: "asc" },
    }),
    prisma.project.findMany({
      where:
        accessibleProjectIds !== null
          ? { id: { in: accessibleProjectIds } }
          : undefined,
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

  // Clean serialization for Client Component boundary
  const claims = claimsRaw.map((c) => ({
    id: c.id,
    claimNo: c.claimNo,
    formCode: c.formCode,
    docRef: c.docRef,
    issueNo: c.issueNo,
    contractId: c.contractId,
    projectId: c.projectId,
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
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    contract: c.contract,
    project: c.project,
    costs: c.costs.map((item) => ({
      id: item.id,
      claimId: item.claimId,
      costCategory: item.costCategory,
      description: item.description,
      quantity: Number(item.quantity),
      unit: item.unit,
      unitRate: Number(item.unitRate),
      claimedTotal: Number(item.claimedTotal),
      approvedTotal: Number(item.approvedTotal),
      remarks: item.remarks,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    })),
  }));

  const contracts: ContractOption[] = contractsRaw.map((c) => ({
    id: c.id,
    contractNo: c.contractNo,
    title: c.title,
    clientName: c.clientName,
    projectId: c.projectId,
  }));

  const projects: ProjectOption[] = projectsRaw.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <ClaimsClientView
        claims={claims}
        contracts={contracts}
        projects={projects}
      />
    </div>
  );
}
