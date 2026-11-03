import { prisma } from "@/lib/prisma";
import { FinalAccountClientView } from "./FinalAccountClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function FinalAccountPage() {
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

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [finalAccounts, subcontractors, projects] = await Promise.all([
    prisma.subcontractorFinalAccount.findMany({
      where: projectFilter,
      include: {
        subContractor: true,
        project: true,
        paymentVoucher: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.subContractor.findMany({
      where: projectFilter,
      include: {
        project: {
          select: { id: true, code: true, name: true },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Serialize Prisma Decimals & Dates for React Client Component
  const serializedFinalAccounts = JSON.parse(JSON.stringify(finalAccounts));
  const serializedSubcontractors = JSON.parse(JSON.stringify(subcontractors));
  const serializedProjects = JSON.parse(JSON.stringify(projects));

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <FinalAccountClientView
        finalAccounts={serializedFinalAccounts}
        subcontractors={serializedSubcontractors}
        projects={serializedProjects}
      />
    </div>
  );
}
