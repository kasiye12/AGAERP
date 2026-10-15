import { prisma } from "@/lib/prisma";
import BoqItemForm from "../BoqItemForm";

export const dynamic = "force-dynamic";

export default async function NewBoqItemPage({
  searchParams,
}: {
  searchParams?: Promise<{ projectId?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};

  const [projects, costCategories] = await Promise.all([
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.costCategory.findMany({
      select: { id: true, code: true, name: true, projectId: true },
      orderBy: { code: "asc" },
    }),
  ]);

  return (
    <BoqItemForm
      defaultProjectId={resolvedSearchParams.projectId}
      projects={projects}
      costCategories={costCategories}
    />
  );
}
