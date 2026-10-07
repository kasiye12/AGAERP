import { prisma } from "@/lib/prisma";
import { ClaimsClientView } from "./ClaimsClientView";
import { ContractOption, ProjectOption } from "./ClaimModals";

export const dynamic = "force-dynamic";

export default async function ContractClaimsPage() {
  const [claimsRaw, contractsRaw, projectsRaw] = await Promise.all([
    prisma.contractClaim.findMany({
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
      },
      orderBy: { noticeDate: "desc" },
    }),
    prisma.contract.findMany({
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
