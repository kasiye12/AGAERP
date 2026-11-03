import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { VariationClientView } from "./VariationClientView";

export const dynamic = "force-dynamic";

export default async function SubcontractorVariationsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SUBCONTRACTORS")
    : null;

  const [variations, projects, subcontractors] = await Promise.all([
    prisma.subcontractorVariationOrder.findMany({
      where: accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : undefined,
      include: {
        subContractor: true,
        project: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.project.findMany({
      where: accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.subContractor.findMany({
      where: accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : undefined,
      include: {
        project: {
          select: { id: true, name: true, code: true },
        },
      },
      orderBy: { name: "asc" },
    }),
  ]);

  // Serialize Prisma Decimals and Date fields for clean client rendering
  const serializedVariations = JSON.parse(JSON.stringify(variations));
  const serializedProjects = JSON.parse(JSON.stringify(projects));
  const serializedSubcontractors = JSON.parse(JSON.stringify(subcontractors));

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <VariationClientView
        variations={serializedVariations}
        projects={serializedProjects}
        subcontractors={serializedSubcontractors}
      />
    </div>
  );
}
