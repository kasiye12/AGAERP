import React from "react";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { calculateCostVariance } from "@/lib/engineering";
import { ActualCostsClientView } from "./ActualCostsClientView";

export const dynamic = "force-dynamic";

interface ActualCostsPageProps {
  searchParams: Promise<{
    projectId?: string;
    costType?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }>;
}

export default async function ActualCostsPage({ searchParams }: ActualCostsPageProps) {
  const params = await searchParams;
  const filterProjectId = params.projectId || undefined;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  let costProjectFilter = filterProjectId ? { projectId: filterProjectId } : undefined;
  if (accessibleProjectIds !== null) {
    if (filterProjectId) {
      if (!accessibleProjectIds.includes(filterProjectId)) {
        costProjectFilter = { projectId: "__NONE__" }; // Blocked from viewing unauthorized project
      }
    } else {
      costProjectFilter = { projectId: { in: accessibleProjectIds } } as any;
    }
  }

  // 1. Fetch projects
  const projects = await prisma.project.findMany({
    where: projectWhere,
    select: { id: true, name: true, code: true },
    orderBy: { name: "asc" },
  });

  // 2. Fetch BOQ items for modal and reference
  const boqItems = await prisma.boqItem.findMany({
    where: accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : undefined,
    select: {
      id: true,
      itemNumber: true,
      description: true,
      projectId: true,
    },
    orderBy: { itemNumber: "asc" },
  });

  // 3. Fetch all actual costs
  const rawCosts = await prisma.actualCost.findMany({
    where: costProjectFilter,
    include: {
      project: { select: { id: true, name: true, code: true } },
      boqItem: { select: { id: true, itemNumber: true, description: true } },
    },
    orderBy: [{ costDate: "desc" }, { createdAt: "desc" }],
  });

  // 4. Calculate total budget from BOQ items
  const boqBudgetItems = await prisma.boqItem.findMany({
    where: costProjectFilter,
    select: {
      id: true,
      quantity: true,
      unitRate: true,
      revenueAmount: true,
      laborResources: { select: { amount: true } },
      materialResources: { select: { amount: true } },
      equipmentResources: { select: { amount: true } },
    },
  });

  let totalBudget = 0;
  for (const item of boqBudgetItems) {
    const laborSum = item.laborResources.reduce((s, r) => s + Number(r.amount || 0), 0);
    const matSum = item.materialResources.reduce((s, r) => s + Number(r.amount || 0), 0);
    const eqSum = item.equipmentResources.reduce((s, r) => s + Number(r.amount || 0), 0);
    const resourceSum = laborSum + matSum + eqSum;
    const revSum = Number(item.revenueAmount || 0) || Number(item.quantity || 0) * Number(item.unitRate || 0);

    totalBudget += resourceSum > 0 ? resourceSum : revSum;
  }

  // 5. Serialize actual costs for Client Component
  const costs = rawCosts.map((c) => ({
    id: c.id,
    projectId: c.projectId,
    project: {
      id: c.project.id,
      name: c.project.name,
      code: c.project.code,
    },
    boqItemId: c.boqItemId,
    boqItem: c.boqItem
      ? {
          id: c.boqItem.id,
          itemNumber: c.boqItem.itemNumber,
          description: c.boqItem.description,
        }
      : null,
    costType: c.costType as "labor" | "material" | "equipment" | "other",
    description: c.description,
    amount: Number(c.amount),
    costDate: c.costDate.toISOString(),
    vendor: c.vendor,
    invoiceNumber: c.invoiceNumber,
    createdAt: c.createdAt.toISOString(),
  }));

  const totalActual = costs.reduce((s, c) => s + c.amount, 0);
  const varianceResult = calculateCostVariance(totalBudget, totalActual);

  return (
    <ActualCostsClientView
      initialCosts={costs}
      projects={projects}
      boqItems={boqItems}
      totalBudget={totalBudget}
      totalActual={totalActual}
      varianceResult={varianceResult}
      initialFilterProjectId={filterProjectId}
      initialFilterCostType={params.costType}
      initialFilterSearch={params.search}
      initialFilterDateFrom={params.dateFrom}
      initialFilterDateTo={params.dateTo}
    />
  );
}
