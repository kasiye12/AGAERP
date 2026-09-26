import { prisma } from "@/lib/prisma";
import { BudgetClientView } from "./BudgetClientView";

export default async function BudgetPage() {
  const [budgets, projects] = await Promise.all([
    prisma.budget.findMany({
      include: { project: true },
      orderBy: { fiscalYear: "desc" },
    }),
    prisma.project.findMany({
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
