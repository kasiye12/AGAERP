import { prisma } from "@/lib/prisma";
import { AdvanceClientView } from "./AdvanceClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdvancePage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SUBCONTRACTORS")
    : null;

  const projectFilter =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const recoveryFilter =
    accessibleProjectIds !== null
      ? { advanceAccount: { projectId: { in: accessibleProjectIds } } }
      : {};

  const guaranteeFilter =
    accessibleProjectIds !== null
      ? { advanceAccount: { projectId: { in: accessibleProjectIds } } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [accounts, recoveries, guarantees, projects, subcontractors] =
    await Promise.all([
      prisma.subcontractorAdvanceAccount.findMany({
        where: projectFilter,
        include: {
          subContractor: true,
          project: true,
          bankGuarantees: true,
        },
        orderBy: { advanceAccountNo: "asc" },
      }),
      prisma.advanceAmortizationRecovery.findMany({
        where: recoveryFilter,
        include: {
          advanceAccount: {
            include: {
              subContractor: true,
              project: true,
              bankGuarantees: true,
            },
          },
        },
        orderBy: { recoveryDate: "desc" },
      }),
      prisma.advanceBankGuarantee.findMany({
        where: guaranteeFilter,
        include: {
          advanceAccount: {
            include: {
              subContractor: true,
              project: true,
            },
          },
        },
        orderBy: { issueDate: "desc" },
      }),
      prisma.project.findMany({
        where: projectWhere,
        select: { id: true, name: true, code: true },
        orderBy: { name: "asc" },
      }),
      prisma.subContractor.findMany({
        where: projectFilter,
        select: {
          id: true,
          name: true,
          trade: true,
          agreementNo: true,
          contractSum: true,
          advancePayment: true,
          recoveredAdvance: true,
        },
        orderBy: { name: "asc" },
      }),
    ]);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <AdvanceClientView
        accounts={accounts}
        recoveries={recoveries}
        guarantees={guarantees}
        projects={projects}
        subcontractors={subcontractors}
      />
    </div>
  );
}
