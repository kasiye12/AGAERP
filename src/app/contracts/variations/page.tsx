import { prisma } from "@/lib/prisma";
import { VariationClientView } from "./VariationClientView";

export const dynamic = "force-dynamic";

export default async function SubcontractorVariationsPage() {
  const [variations, projects, subcontractors] = await Promise.all([
    prisma.subcontractorVariationOrder.findMany({
      include: {
        subContractor: true,
        project: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.subContractor.findMany({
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
