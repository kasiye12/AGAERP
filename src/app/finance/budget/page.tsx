import { prisma } from "@/lib/prisma";
import { BudgetClientView } from "./BudgetClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function BudgetPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const budgetWhere =
    accessibleProjectIds !== null
      ? {
          OR: [
            { projectId: null },
            { projectId: { in: accessibleProjectIds } },
          ],
        }
      : undefined;

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : undefined;

  const [budgets, projects] = await Promise.all([
    prisma.budget.findMany({
      where: budgetWhere,
      include: { project: true },
      orderBy: { fiscalYear: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Clean serialization for Client Component boundary
  const serializedBudgets = budgets.map((b) => ({
    id: b.id,
    budgetCode: b.budgetCode,
    fiscalYear: b.fiscalYear,
    department: b.department,
    totalAmount: Number(b.totalAmount),
    allocatedAmount: Number(b.allocatedAmount),
    utilizedAmount: Number(b.utilizedAmount),
    status: b.status,
    projectId: b.projectId,
    targetName: b.project ? b.project.name : b.department || "General Budget",
    projectName: b.project ? b.project.name : null,
    projectCode: b.project ? b.project.code : null,
  }));

  const serializedProjects = projects.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
  }));

  return (
    <BudgetClientView
      budgets={serializedBudgets}
      projects={serializedProjects}
    />
  );
}
