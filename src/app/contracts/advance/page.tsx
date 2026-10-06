import { prisma } from "@/lib/prisma";
import { AdvanceClientView } from "./AdvanceClientView";

export const dynamic = "force-dynamic";

export default async function AdvancePage() {
  const [accounts, recoveries, guarantees, projects, subcontractors] =
    await Promise.all([
      prisma.subcontractorAdvanceAccount.findMany({
        include: {
          subContractor: true,
          project: true,
          bankGuarantees: true,
        },
        orderBy: { advanceAccountNo: "asc" },
      }),
      prisma.advanceAmortizationRecovery.findMany({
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
        select: { id: true, name: true, code: true },
        orderBy: { name: "asc" },
      }),
      prisma.subContractor.findMany({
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
