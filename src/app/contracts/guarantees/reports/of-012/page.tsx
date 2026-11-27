import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { redirect } from "next/navigation";
import { OF012ClientView, SerializedBankGuarantee } from "./OF012ClientView";

export const dynamic = "force-dynamic";

export default async function OF012GuaranteeReportPage() {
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

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [guaranteesRaw, projects] = await Promise.all([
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
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedGuarantees: SerializedBankGuarantee[] = guaranteesRaw.map((g) => ({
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
    projectId: g.contract?.project?.id || null,
    projectCode: g.contract?.project?.code || null,
    projectName: g.contract?.project?.name || null,
    projectLocation: g.contract?.project?.location || null,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <OF012ClientView
        guarantees={serializedGuarantees}
        projects={projects}
      />
    </div>
  );
}
