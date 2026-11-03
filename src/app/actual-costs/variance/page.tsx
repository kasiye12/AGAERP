import React from "react";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { calculateCostVariance } from "@/lib/engineering";
import { ActualCostVarianceClientView } from "./ActualCostVarianceClientView";

export const dynamic = "force-dynamic";

interface VariancePageProps {
  searchParams: Promise<{
    projectId?: string;
  }>;
}

export default async function ActualCostVariancePage({ searchParams }: VariancePageProps) {
  const params = await searchParams;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  // 1. Fetch projects
  const projects = await prisma.project.findMany({
    where: projectWhere,
    select: { id: true, name: true, code: true },
    orderBy: { name: "asc" },
  });

  // Default project selection: either from URL or first accessible project with items, or first project
  let selectedProjectId = params.projectId;
  if (selectedProjectId && accessibleProjectIds !== null && !accessibleProjectIds.includes(selectedProjectId)) {
    selectedProjectId = undefined; // Deny access to unauthorized project
  }

  if (!selectedProjectId && projects.length > 0) {
    const projectWithItems = await prisma.project.findFirst({
      where: {
        id: accessibleProjectIds !== null ? { in: accessibleProjectIds } : undefined,
        boqItems: { some: {} },
      },
      select: { id: true },
    });
    selectedProjectId = projectWithItems?.id || projects[0]?.id;
  }

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null;

  // 2. Fetch BOQ items with cost category, resources, and actual costs
  const rawItems = await prisma.boqItem.findMany({
    where: selectedProjectId ? { projectId: selectedProjectId } : undefined,
    include: {
      costCategory: true,
      laborResources: { select: { amount: true } },
      materialResources: { select: { amount: true } },
      equipmentResources: { select: { amount: true } },
      actualCosts: {
        select: {
          id: true,
          amount: true,
          costType: true,
          description: true,
          costDate: true,
        },
      },
      project: { select: { id: true, name: true, code: true } },
    },
    orderBy: [
      { costCategory: { displayOrder: "asc" } },
      { displayOrder: "asc" },
      { itemNumber: "asc" },
    ],
  });

  // 3. Fetch general overhead costs (costs without boqItemId)
  const rawOverheadCosts = selectedProjectId
    ? await prisma.actualCost.findMany({
        where: {
          projectId: selectedProjectId,
          boqItemId: null,
        },
        select: {
          id: true,
          costType: true,
          description: true,
          amount: true,
          costDate: true,
          vendor: true,
          invoiceNumber: true,
        },
        orderBy: { costDate: "desc" },
      })
    : [];

  // 4. Map & calculate variance per item
  const processedItems = rawItems.map((item) => {
    const laborBudget = item.laborResources.reduce((s, r) => s + Number(r.amount || 0), 0);
    const materialBudget = item.materialResources.reduce((s, r) => s + Number(r.amount || 0), 0);
    const equipmentBudget = item.equipmentResources.reduce((s, r) => s + Number(r.amount || 0), 0);
    const resourceBudget = laborBudget + materialBudget + equipmentBudget;

    const contractSum =
      Number(item.revenueAmount || 0) || Number(item.quantity || 0) * Number(item.unitRate || 0);

    const budget = resourceBudget > 0 ? resourceBudget : contractSum;

    // Actual costs breakdown
    let actualLabor = 0;
    let actualMaterial = 0;
    let actualEquipment = 0;
    let actualOther = 0;

    for (const c of item.actualCosts) {
      const amt = Number(c.amount || 0);
      if (c.costType === "labor") actualLabor += amt;
      else if (c.costType === "material") actualMaterial += amt;
      else if (c.costType === "equipment") actualEquipment += amt;
      else actualOther += amt;
    }

    const actual = actualLabor + actualMaterial + actualEquipment + actualOther;
    const variance = calculateCostVariance(budget, actual);

    return {
      id: item.id,
      itemNumber: item.itemNumber,
      description: item.description,
      unit: item.unit,
      quantity: Number(item.quantity || 0),
      unitRate: Number(item.unitRate || 0),
      budget,
      actual,
      variance: variance.variance,
      percentageUsed: variance.percentageUsed,
      status: variance.status,
      statusBadge: variance.statusBadge,
      actualBreakdown: {
        labor: actualLabor,
        material: actualMaterial,
        equipment: actualEquipment,
        other: actualOther,
      },
      actualCostsCount: item.actualCosts.length,
      categoryName: item.costCategory
        ? `${item.costCategory.code} - ${item.costCategory.name}`
        : "General & Preliminaries",
      categoryId: item.costCategory?.id || "general",
      categoryDisplayOrder: item.costCategory?.displayOrder ?? 999,
      projectId: item.projectId,
      projectName: item.project.name,
      projectCode: item.project.code,
    };
  });

  // 5. Group by category
  interface CategoryGroup {
    id: string;
    name: string;
    displayOrder: number;
    items: typeof processedItems;
    totalBudget: number;
    totalActual: number;
    variance: number;
    percentageUsed: number;
  }

  const categoryMap = new Map<string, CategoryGroup>();

  for (const item of processedItems) {
    if (!categoryMap.has(item.categoryId)) {
      categoryMap.set(item.categoryId, {
        id: item.categoryId,
        name: item.categoryName,
        displayOrder: item.categoryDisplayOrder,
        items: [],
        totalBudget: 0,
        totalActual: 0,
        variance: 0,
        percentageUsed: 0,
      });
    }

    const cat = categoryMap.get(item.categoryId)!;
    cat.items.push(item);
    cat.totalBudget += item.budget;
    cat.totalActual += item.actual;
  }

  const categories = Array.from(categoryMap.values()).sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  for (const cat of categories) {
    const v = calculateCostVariance(cat.totalBudget, cat.totalActual);
    cat.variance = v.variance;
    cat.percentageUsed = v.percentageUsed;
  }

  // 6. Overall Project Totals
  const totalItemBudget = processedItems.reduce((s, i) => s + i.budget, 0);
  const totalItemActual = processedItems.reduce((s, i) => s + i.actual, 0);
  const totalOverheadActual = rawOverheadCosts.reduce((s, c) => s + Number(c.amount || 0), 0);
  const grandTotalActual = totalItemActual + totalOverheadActual;

  const grandVariance = calculateCostVariance(totalItemBudget, grandTotalActual);

  const overheads = rawOverheadCosts.map((c) => ({
    id: c.id,
    costType: c.costType,
    description: c.description,
    amount: Number(c.amount),
    costDate: c.costDate.toISOString(),
    vendor: c.vendor,
    invoiceNumber: c.invoiceNumber,
  }));

  // BOQ options for modal quick-entry
  const boqItemOptions = rawItems.map((item) => ({
    id: item.id,
    itemNumber: item.itemNumber,
    description: item.description,
    projectId: item.projectId,
  }));

  return (
    <ActualCostVarianceClientView
      projects={projects}
      selectedProjectId={selectedProjectId || ""}
      selectedProject={selectedProject}
      categories={categories}
      overheads={overheads}
      totalBudget={totalItemBudget}
      totalActual={grandTotalActual}
      totalItemActual={totalItemActual}
      totalOverheadActual={totalOverheadActual}
      grandVariance={grandVariance}
      boqItemOptions={boqItemOptions}
    />
  );
}
