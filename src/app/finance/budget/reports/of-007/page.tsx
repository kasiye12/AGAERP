import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF007BudgetClientView,
  SerializedBudgetRecord,
} from "./OF007BudgetClientView";

export const dynamic = "force-dynamic";

export default async function OF007BudgetControlReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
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
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [budgetsRaw, projects, actualCostsRaw] = await Promise.all([
    prisma.budget.findMany({
      where: budgetWhere,
      include: {
        project: {
          select: { id: true, code: true, name: true, location: true },
        },
      },
      orderBy: { fiscalYear: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
    prisma.actualCost.findMany({
      where:
        accessibleProjectIds !== null
          ? { projectId: { in: accessibleProjectIds } }
          : undefined,
      select: {
        projectId: true,
        costType: true,
        amount: true,
      },
    }),
  ]);

  // Aggregate ActualCost ledger totals by projectId and costType
  const projectCostMap: Record<
    string,
    {
      total: number;
      labor: number;
      material: number;
      equipment: number;
      other: number;
    }
  > = {};

  actualCostsRaw.forEach((ac) => {
    if (!projectCostMap[ac.projectId]) {
      projectCostMap[ac.projectId] = {
        total: 0,
        labor: 0,
        material: 0,
        equipment: 0,
        other: 0,
      };
    }
    const amt = Number(ac.amount);
    projectCostMap[ac.projectId].total += amt;
    const t = (ac.costType || "other").toLowerCase();
    if (t === "labor") projectCostMap[ac.projectId].labor += amt;
    else if (t === "material") projectCostMap[ac.projectId].material += amt;
    else if (t === "equipment") projectCostMap[ac.projectId].equipment += amt;
    else projectCostMap[ac.projectId].other += amt;
  });

  const serializedBudgets: SerializedBudgetRecord[] = budgetsRaw.map((b) => {
    const ledger = b.projectId ? projectCostMap[b.projectId] : undefined;
    const totalAmount = Number(b.totalAmount);
    const allocatedAmount = Number(b.allocatedAmount);
    const utilizedAmount = Number(b.utilizedAmount);
    const remainingHeadroom = totalAmount - utilizedAmount;
    const burnRatePct =
      totalAmount > 0 ? (utilizedAmount / totalAmount) * 100 : 0;

    return {
      id: b.id,
      budgetCode: b.budgetCode,
      fiscalYear: b.fiscalYear,
      department: b.department || "Corporate Finance & Operations",
      classification: b.projectId ? "PROJECT" : "CORPORATE",
      targetName: b.project
        ? b.project.name
        : b.department || "Corporate Overhead Pool",
      projectId: b.projectId,
      projectCode: b.project?.code || "HO",
      projectName: b.project?.name || null,
      projectLocation: b.project?.location || null,
      totalAmount,
      allocatedAmount,
      utilizedAmount,
      remainingHeadroom,
      burnRatePct,
      status: b.status,
      actualCostLedger: ledger?.total || 0,
      actualLabor: ledger?.labor || 0,
      actualMaterial: ledger?.material || 0,
      actualEquipment: ledger?.equipment || 0,
      actualOther: ledger?.other || 0,
    };
  });

  return (
    <OF007BudgetClientView budgets={serializedBudgets} projects={projects} />
  );
}
