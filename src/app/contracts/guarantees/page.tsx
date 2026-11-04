import { prisma } from "@/lib/prisma";
import { GuaranteesClientView, ContractOption } from "./GuaranteesClientView";
import { BankGuaranteeData } from "@/components/common/BankGuaranteeModal";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function BankGuaranteesPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const guaranteeWhere =
    accessibleProjectIds !== null
      ? { contract: { projectId: { in: accessibleProjectIds } } }
      : {};

  const contractWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const [guaranteesRaw, contractsRaw] = await Promise.all([
    prisma.bankGuarantee.findMany({
      where: guaranteeWhere,
      include: {
        contract: {
          include: {
            project: {
              select: {
                id: true,
                code: true,
                name: true,
                location: true,
              },
            },
          },
        },
      },
      orderBy: { expiryDate: "asc" },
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

  // Clean serialization for Client Component boundary
  const guarantees: BankGuaranteeData[] = guaranteesRaw.map((g) => ({
    id: g.id,
    guaranteeNo: g.guaranteeNo,
    guaranteeType: g.guaranteeType,
    issuingBank: g.issuingBank,
    bankBranch: g.bankBranch,
    beneficiary: g.beneficiary,
    amount: Number(g.amount),
    amortizedAmount: Number(g.amortizedAmount),
    issueDate: g.issueDate.toISOString(),
    effectiveDate: g.effectiveDate ? g.effectiveDate.toISOString() : null,
    expiryDate: g.expiryDate.toISOString(),
    claimPeriodDays: g.claimPeriodDays,
    status: g.status,
    cpoNumber: g.cpoNumber,
    collateralRef: g.collateralRef,
    remarks: g.remarks,
    contractId: g.contractId,
    contractNo: g.contract?.contractNo || null,
    contractTitle: g.contract?.title || null,
    contractValue: g.contract?.contractValue ? Number(g.contract.contractValue) : null,
    projectCode: g.contract?.project?.code || null,
    projectName: g.contract?.project?.name || null,
    projectLocation: g.contract?.project?.location || null,
  }));

  const contracts: ContractOption[] = contractsRaw.map((c) => ({
    id: c.id,
    contractNo: c.contractNo,
    title: c.title,
    clientName: c.clientName,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <GuaranteesClientView guarantees={guarantees} contracts={contracts} />
    </div>
  );
}
