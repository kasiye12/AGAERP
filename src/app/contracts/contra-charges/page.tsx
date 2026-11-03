import { prisma } from "@/lib/prisma";
import { ContraChargeClientView } from "./ContraChargeClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ContraChargesPage() {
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

  const [charges, projects, subcontractors] = await Promise.all([
    prisma.subcontractorContraCharge.findMany({
      where: projectFilter,
      include: {
        subContractor: true,
        project: true,
      },
      orderBy: { chargeDate: "desc" },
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
      <ContraChargeClientView
        charges={charges}
        projects={projects}
        subcontractors={subcontractors}
      />
    </div>
  );
}
