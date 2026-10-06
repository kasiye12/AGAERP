import { prisma } from "@/lib/prisma";
import { RetentionClientView } from "./RetentionClientView";

export const dynamic = "force-dynamic";

export default async function RetentionPage() {
  const [accounts, certificates, guarantees, projects, subcontractors] =
    await Promise.all([
      prisma.subcontractorRetentionAccount.findMany({
        include: {
          subContractor: true,
          project: true,
        },
        orderBy: { accountNo: "asc" },
      }),
      prisma.retentionReleaseCertificate.findMany({
        include: {
          retentionAccount: {
            include: {
              subContractor: true,
              project: true,
            },
          },
        },
        orderBy: { releaseDate: "desc" },
      }),
      prisma.retentionBankGuarantee.findMany({
        include: {
          retentionAccount: {
            include: {
              subContractor: true,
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
        },
        orderBy: { name: "asc" },
      }),
    ]);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <RetentionClientView
        accounts={accounts}
        certificates={certificates}
        guarantees={guarantees}
        projects={projects}
        subcontractors={subcontractors}
      />
    </div>
  );
}
