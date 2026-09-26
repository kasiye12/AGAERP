import { prisma } from "@/lib/prisma";
import {
  ContractsClientView,
  ContractItemData,
  ProjectOption,
} from "./ContractsClientView";

export const dynamic = "force-dynamic";

export default async function ContractsPage() {
  const [contractsRaw, projectsRaw] = await Promise.all([
    prisma.contract.findMany({
      include: {
        project: {
          select: { id: true, code: true, name: true },
        },
        variationOrders: {
          orderBy: { approvalDate: "desc" },
        },
      },
      orderBy: { signingDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const projects: ProjectOption[] = projectsRaw.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
  }));

  const contracts: ContractItemData[] = contractsRaw.map((c) => {
    const val = Number(c.contractValue);
    const rev = c.revisedValue ? Number(c.revisedValue) : null;
    const effectiveVal = rev || val;
    const retPct = c.retentionPercent ? Number(c.retentionPercent) : 5.0;
    const retAmount = effectiveVal * (retPct / 100);

    const approvedVOs = c.variationOrders.filter((v) => v.status === "APPROVED");
    const totalVODelta = approvedVOs.reduce((sum, v) => sum + Number(v.amount), 0);
    const totalEotDays = approvedVOs.reduce((sum, v) => sum + v.eotDays, 0);

    return {
      id: c.id,
      contractNo: c.contractNo,
      title: c.title,
      clientName: c.clientName,
      contractType: c.contractType,
      contractValue: val,
      revisedValue: rev,
      advancePayment: c.advancePayment ? Number(c.advancePayment) : null,
      advancePaymentCpo: c.advancePaymentCpo,
      retentionPercent: retPct,
      performanceBondNo: c.performanceBondNo,
      performanceBondExpiry: c.performanceBondExpiry
        ? c.performanceBondExpiry.toISOString()
        : null,
      status: c.status,
      signingDate: c.signingDate ? c.signingDate.toISOString().slice(0, 10) : null,
      startDate: c.startDate ? c.startDate.toISOString().slice(0, 10) : null,
      completionDate: c.completionDate
        ? c.completionDate.toISOString().slice(0, 10)
        : null,
      revisedCompletionDate: c.revisedCompletionDate
        ? c.revisedCompletionDate.toISOString().slice(0, 10)
        : null,
      clientTin: c.clientTin,
      clientContact: c.clientContact,
      consultantName: c.consultantName,
      scopeDescription: c.scopeDescription,
      projectId: c.projectId,
      project: c.project
        ? {
            id: c.project.id,
            code: c.project.code,
            name: c.project.name,
          }
        : null,
      variationOrders: c.variationOrders.map((vo) => ({
        id: vo.id,
        voNumber: vo.voNumber,
        title: vo.title,
        description: vo.description,
        amount: Number(vo.amount),
        eotDays: vo.eotDays,
        approvalDate: vo.approvalDate.toISOString().slice(0, 10),
        approvedBy: vo.approvedBy,
        status: vo.status,
        justification: vo.justification,
        contractId: vo.contractId,
      })),
      totalVODelta,
      totalEotDays,
      effectiveValue: effectiveVal,
      retentionAmount: retAmount,
    };
  });

  const totalContracts = contracts.length;
  const totalOriginalValue = contracts.reduce((acc, c) => acc + c.contractValue, 0);
  const totalRevisedValue = contracts.reduce((acc, c) => acc + c.effectiveValue, 0);

  const totalVODelta = contracts.reduce((acc, c) => acc + c.totalVODelta, 0);
  const totalEotDays = contracts.reduce((acc, c) => acc + c.totalEotDays, 0);

  const totalAdvancePayment = contracts.reduce(
    (acc, c) => acc + (c.advancePayment || 0),
    0
  );

  const totalRetentionSecured = contracts.reduce(
    (acc, c) => acc + c.retentionAmount,
    0
  );

  return (
    <div className="max-w-7xl mx-auto">
      <ContractsClientView
        contracts={contracts}
        projects={projects}
        totalContracts={totalContracts}
        totalOriginalValue={totalOriginalValue}
        totalRevisedValue={totalRevisedValue}
        totalVODelta={totalVODelta}
        totalEotDays={totalEotDays}
        totalAdvancePayment={totalAdvancePayment}
        totalRetentionSecured={totalRetentionSecured}
      />
    </div>
  );
}
