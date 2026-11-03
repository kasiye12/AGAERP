import { prisma } from "@/lib/prisma";
import { RetentionClientView } from "./RetentionClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function RetentionPage() {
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

  const certFilter =
    accessibleProjectIds !== null
      ? { retentionAccount: { projectId: { in: accessibleProjectIds } } }
      : {};

  const bgFilter =
    accessibleProjectIds !== null
      ? { retentionAccount: { projectId: { in: accessibleProjectIds } } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [accounts, certificates, guarantees, projects, subcontractors] =
    await Promise.all([
      prisma.subcontractorRetentionAccount.findMany({
        where: projectFilter,
        include: {
          subContractor: true,
          project: true,
        },
        orderBy: { accountNo: "asc" },
      }),
      prisma.retentionReleaseCertificate.findMany({
        where: certFilter,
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
        where: bgFilter,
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
