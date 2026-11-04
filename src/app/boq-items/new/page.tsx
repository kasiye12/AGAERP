import { prisma } from "@/lib/prisma";
import BoqItemForm from "../BoqItemForm";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isUserUniversalAdmin, getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function NewBoqItemPage({
  searchParams,
}: {
  searchParams?: Promise<{ projectId?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const isUniversal = isUserUniversalAdmin(session.user);
  const accessibleProjectIds = await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS");

  const resolvedSearchParams = searchParams ? await searchParams : {};

  const [projects, costCategories] = await Promise.all([
    prisma.project.findMany({
      where: accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.costCategory.findMany({
      where: accessibleProjectIds !== null
        ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
        : undefined,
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
