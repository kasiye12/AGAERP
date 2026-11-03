import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  ContractsClientView,
  ContractItemData,
  ProjectOption,
} from "./ContractsClientView";

export const dynamic = "force-dynamic";

export default async function ContractsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const [contractsRaw, projectsRaw] = await Promise.all([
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
      include: {
        project: {
          select: { id: true, code: true, name: true, location: true },
        },
        variationOrders: {
          orderBy: { approvalDate: "desc" },
        },
        bankGuarantees: {
          orderBy: { issueDate: "desc" },
        },
      },
      orderBy: { signingDate: "desc" },
    }),
    prisma.project.findMany({
      where:
        accessibleProjectIds !== null
          ? { id: { in: accessibleProjectIds } }
          : undefined,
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

    const bankGuarantees = (c.bankGuarantees || []).map((bg) => ({
      id: bg.id,
      guaranteeNo: bg.guaranteeNo,
      guaranteeType: bg.guaranteeType,
      issuingBank: bg.issuingBank,
      bankBranch: bg.bankBranch,
      beneficiary: bg.beneficiary,
      amount: Number(bg.amount),
      amortizedAmount: Number(bg.amortizedAmount),
      issueDate: bg.issueDate.toISOString(),
      effectiveDate: bg.effectiveDate ? bg.effectiveDate.toISOString() : null,
      expiryDate: bg.expiryDate.toISOString(),
      claimPeriodDays: bg.claimPeriodDays,
      status: bg.status,
      cpoNumber: bg.cpoNumber,
      collateralRef: bg.collateralRef,
      remarks: bg.remarks,
      contractId: bg.contractId,
      contractNo: c.contractNo,
      contractTitle: c.title,
      contractValue: effectiveVal,
      projectCode: c.project?.code,
      projectName: c.project?.name,
      projectLocation: c.project?.location,
    }));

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
      bankGuarantees,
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

  // Bank Guarantees Portfolio Aggregates
  const allBankGuarantees = contracts.flatMap((c) => c.bankGuarantees || []);

  const totalActiveGuaranteesAmount = allBankGuarantees
    .filter((g) => g.status === "ACTIVE" || g.status === "EXTENDED")
    .reduce((sum, g) => sum + (g.amount - g.amortizedAmount), 0);

  const totalAPGAmount = allBankGuarantees
    .filter((g) => g.guaranteeType === "ADVANCE_PAYMENT")
    .reduce((sum, g) => sum + g.amount, 0);

  const totalAPGAmortized = allBankGuarantees
    .filter((g) => g.guaranteeType === "ADVANCE_PAYMENT")
    .reduce((sum, g) => sum + g.amortizedAmount, 0);

  const totalPBAmount = allBankGuarantees
    .filter((g) => g.guaranteeType === "PERFORMANCE_BOND")
    .reduce((sum, g) => sum + g.amount, 0);

  const now = new Date();
  const expiringGuaranteesCount = allBankGuarantees.filter((g) => {
    if (g.status === "RELEASED" || g.status === "AMORTIZED") return false;
    const days = Math.ceil(
      (new Date(g.expiryDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );
    return days >= 0 && days <= 60;
  }).length;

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
        allBankGuarantees={allBankGuarantees}
        totalActiveGuaranteesAmount={totalActiveGuaranteesAmount}
        totalAPGAmount={totalAPGAmount}
        totalAPGAmortized={totalAPGAmortized}
        totalPBAmount={totalPBAmount}
        expiringGuaranteesCount={expiringGuaranteesCount}
      />
    </div>
  );
}
