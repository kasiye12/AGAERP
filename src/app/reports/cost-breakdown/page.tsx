import { prisma } from "@/lib/prisma";
import { CostBreakdownClientView } from "./CostBreakdownClientView";
import { CANONICAL_CATEGORIES } from "./data";
import { CategoryGroup, CostBreakdownLineItem } from "./types";
import {
  calculateLaborAmount,
  calculateMaterialAmount,
  calculateEquipmentAmount,
  calculateProfitLoss,
} from "@/lib/engineering";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "30-Column Budget & Cost Breakdown Report | AGA Construction ERP",
  description:
    "Engineering Standard 30-Column BOQ Rate vs Labour, Material & Equipment Resource Breakdown with Profitability Analysis",
};

interface CostBreakdownPageProps {
  searchParams?: Promise<{
    projectId?: string;
    project?: string;
    demo?: string;
  }>;
}

export default async function CostBreakdownPage({
  searchParams,
}: CostBreakdownPageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  if (accessibleProjectIds !== null && accessibleProjectIds.length === 0) {
    redirect("/unauthorized");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const requestedParam = resolvedParams.projectId || resolvedParams.project;
  const isDemo = resolvedParams.demo === "true";

  const projectWhere = accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined;

  // 1. Fetch accessible projects with BOQ items count
  const [projects, companySetting] = await Promise.all([
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        name: true,
        code: true,
        status: true,
        budget: true,
        _count: { select: { boqItems: true } },
      },
      orderBy: [{ code: "asc" }, { name: "asc" }],
    }),
    getCompanySettings(),
  ]);

  // 2. If demo mode explicitly requested, serve canonical benchmark
  if (isDemo) {
    return (
      <CostBreakdownClientView
        initialCategories={CANONICAL_CATEGORIES}
        projects={projects.map((p) => ({
          id: p.id,
          name: p.name,
          code: p.code,
          boqItemsCount: p._count.boqItems,
        }))}
        companySetting={companySetting}
        selectedProjectId="demo"
        selectedProjectName="Sample Road Construction Benchmark (Demo Template)"
        isDemo={true}
      />
    );
  }

  // 3. Resolve active project
  let targetProject = requestedParam && requestedParam !== "all"
    ? projects.find(
        (p) =>
          p.id === requestedParam ||
          p.code.toLowerCase() === requestedParam.toLowerCase() ||
          p.name.toLowerCase() === requestedParam.toLowerCase()
      ) || null
    : null;

  // If no project specified in URL, auto-select the first project that has BOQ items, or the first project
  if (!requestedParam && projects.length > 0) {
    const projectWithItems = projects.find((p) => p._count.boqItems > 0);
    targetProject = projectWithItems || projects[0];
  }

  // 4. Query real database BOQ items
  // If specific project selected, strictly load that project; if 'all', load accessible projects
  let boqWhere: any = undefined;
  if (targetProject) {
    boqWhere = { projectId: targetProject.id };
  } else if (accessibleProjectIds !== null) {
    boqWhere = { projectId: { in: accessibleProjectIds } };
  }

  const [boqItemsRaw, projectCostCategories] = await Promise.all([
    prisma.boqItem.findMany({
      where: boqWhere,
      include: {
        project: { select: { id: true, name: true, code: true } },
        costCategory: { select: { id: true, code: true, name: true, displayOrder: true } },
        laborResources: { orderBy: { createdAt: "asc" } },
        materialResources: { orderBy: { createdAt: "asc" } },
        equipmentResources: { orderBy: { createdAt: "asc" } },
      },
      orderBy: [
        { costCategory: { displayOrder: "asc" } },
        { displayOrder: "asc" },
        { itemNumber: "asc" },
      ],
    }),
    prisma.costCategory.findMany({
      where: targetProject ? { projectId: targetProject.id } : undefined,
      orderBy: { displayOrder: "asc" },
    }),
  ]);

  // 5. Transform real database items into 30-column format
  const dbLineItems: CostBreakdownLineItem[] = boqItemsRaw.map((item) => {
    const quantity = Number(item.quantity || 0);
    const unitRate = Number(item.unitRate || 0);
    const revenue = Number(item.revenueAmount || 0) || quantity * unitRate;

    const labour = item.laborResources.map((l) => {
      const workers = Number(l.numberOfWorkers || 1);
      const hours = Number(l.totalHours || 8);
      const wage = Number(l.wagePerDay || 0);
      const amount = Number(l.amount || 0) || calculateLaborAmount(workers, hours, wage);
      return {
        trade: l.tradeName,
        no: workers,
        hours,
        wage,
        amount,
      };
    });

    const material = item.materialResources.map((m) => {
      const qty = Number(m.quantity || 0);
      const rate = Number(m.unitRate || 0);
      const amount = Number(m.amount || 0) || calculateMaterialAmount(qty, rate);
      return {
        desc: m.description,
        unit: m.unit,
        qty,
        rate,
        amount,
      };
    });

    const equipment = item.equipmentResources.map((e) => {
      const days = Number(e.durationDays || 1);
      const no = Number(e.numberOfUnits || 1);
      const hours = Number(e.totalHours || 8);
      const rate = Number(e.ratePerHour || 0);
      const amount = Number(e.amount || 0) || calculateEquipmentAmount(hours, rate);
      return {
        desc: e.description,
        days,
        no,
        hours,
        rate,
        amount,
      };
    });

    const totalLabor = labour.reduce((sum, l) => sum + (l.amount || 0), 0);
    const totalMaterial = material.reduce((sum, m) => sum + (m.amount || 0), 0);
    const totalEquipment = equipment.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalBudget = totalLabor + totalMaterial + totalEquipment;
    const { profitLoss, marginPercent, status } = calculateProfitLoss(
      revenue,
      totalBudget
    );

    return {
      id: item.id,
      category: item.costCategory?.code || "A",
      itemNo: item.itemNumber,
      description: item.description,
      unit: item.unit,
      rate: unitRate,
      qty: quantity,
      revenue,
      duration: item.durationDays,
      startDate: item.plannedStartDate
        ? item.plannedStartDate.toISOString().split("T")[0]
        : null,
      endDate: item.plannedEndDate
        ? item.plannedEndDate.toISOString().split("T")[0]
        : null,
      labour,
      material,
      equipment,
      totalBudget,
      pl: profitLoss,
      marginPercent,
      status,
      projectId: item.projectId,
      projectName: item.project?.name,
    };
  });

  // 6. Dynamic Category Groups
  const categoryGroups: CategoryGroup[] = [];
  const uncategorizedItems: CostBreakdownLineItem[] = [];
  const catMap = new Map<string, CategoryGroup>();

  for (const cat of projectCostCategories) {
    const groupTitle = cat.name.startsWith(cat.code) ? cat.name : `${cat.code}. ${cat.name}`;
    const group: CategoryGroup = {
      id: cat.id,
      title: groupTitle,
      totalRevenue: 0,
      totalBudget: 0,
      totalPl: 0,
      marginPercent: 0,
      items: [],
    };
    catMap.set(cat.id, group);
    catMap.set(cat.code.toUpperCase(), group);
    categoryGroups.push(group);
  }

  // Populate items into respective categories
  for (const item of dbLineItems) {
    const rawItem = boqItemsRaw.find((b) => b.id === item.id);
    let matchedGroup: CategoryGroup | undefined;

    if (rawItem?.costCategoryId && catMap.has(rawItem.costCategoryId)) {
      matchedGroup = catMap.get(rawItem.costCategoryId);
    } else if (item.category && catMap.has(item.category.toUpperCase())) {
      matchedGroup = catMap.get(item.category.toUpperCase());
    }

    if (matchedGroup) {
      matchedGroup.items.push(item);
    } else {
      uncategorizedItems.push(item);
    }
  }

  if (uncategorizedItems.length > 0) {
    categoryGroups.push({
      id: "uncategorized",
      title: "Uncategorized & Preliminaries",
      totalRevenue: 0,
      totalBudget: 0,
      totalPl: 0,
      marginPercent: 0,
      items: uncategorizedItems,
    });
  }

  // If no categories were configured in database, but items exist, show as General BOQ Items
  if (categoryGroups.length === 0 && dbLineItems.length > 0) {
    categoryGroups.push({
      id: "general",
      title: "General BOQ Items",
      totalRevenue: 0,
      totalBudget: 0,
      totalPl: 0,
      marginPercent: 0,
      items: dbLineItems,
    });
  }

  // Calculate totals per category
  for (const group of categoryGroups) {
    group.totalRevenue = group.items.reduce((s, i) => s + i.revenue, 0);
    group.totalBudget = group.items.reduce((s, i) => s + i.totalBudget, 0);
    group.totalPl = group.totalRevenue - group.totalBudget;
    group.marginPercent =
      group.totalRevenue > 0
        ? Number(((group.totalPl / group.totalRevenue) * 100).toFixed(1))
        : 0;
  }

  // Only present populated category groups in the matrix
  const populatedCategoryGroups = categoryGroups.filter((g) => g.items.length > 0);

  return (
    <CostBreakdownClientView
      initialCategories={populatedCategoryGroups}
      projects={projects.map((p) => ({
        id: p.id,
        name: p.name,
        code: p.code,
        boqItemsCount: p._count.boqItems,
      }))}
      companySetting={companySetting}
      selectedProjectId={targetProject ? targetProject.id : "all"}
      selectedProjectName={targetProject ? `${targetProject.code} - ${targetProject.name}` : "All Projects Portfolio"}
      targetProject={
        targetProject
          ? {
              id: targetProject.id,
              name: targetProject.name,
              code: targetProject.code,
              budget: Number(targetProject.budget || 0),
              status: targetProject.status,
              boqItemsCount: targetProject._count.boqItems,
            }
          : null
      }
    />
  );
}
