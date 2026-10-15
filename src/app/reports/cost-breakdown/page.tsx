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

export const dynamic = "force-dynamic";

export const metadata = {
  title: "30-Column Budget & Cost Breakdown Report | TNT Construction ERP",
  description:
    "Engineering Standard 30-Column BOQ Rate vs Labour, Material & Equipment Resource Breakdown with Profitability Analysis",
};

export default async function CostBreakdownPage({
  searchParams,
}: {
  searchParams?: Promise<{ projectId?: string; project?: string }>;
}) {
  const resolvedParams = searchParams ? await searchParams : {};
  const requestedProjectId = resolvedParams.projectId || resolvedParams.project;

  const [projects, companySetting, boqItemsRaw] = await Promise.all([
    prisma.project.findMany({
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.companySetting.findUnique({
      where: { id: "default" },
    }),
    prisma.boqItem.findMany({
      include: {
        project: { select: { id: true, name: true, code: true } },
        costCategory: { select: { id: true, code: true, name: true } },
        laborResources: { orderBy: { createdAt: "asc" } },
        materialResources: { orderBy: { createdAt: "asc" } },
        equipmentResources: { orderBy: { createdAt: "asc" } },
      },
      orderBy: [{ displayOrder: "asc" }, { itemNumber: "asc" }],
    }),
  ]);

  // Convert database BOQ items into 30-column line items
  const dbLineItems: CostBreakdownLineItem[] = boqItemsRaw.map((item) => {
    const quantity = Number(item.quantity);
    const unitRate = Number(item.unitRate);
    const revenue = Number(item.revenueAmount) || quantity * unitRate;

    const labour = item.laborResources.map((l) => ({
      trade: l.tradeName,
      no: Number(l.numberOfWorkers),
      hours: Number(l.totalHours),
      wage: Number(l.wagePerDay),
      amount: calculateLaborAmount(
        Number(l.numberOfWorkers),
        Number(l.totalHours),
        Number(l.wagePerDay)
      ),
    }));

    const material = item.materialResources.map((m) => ({
      desc: m.description,
      unit: m.unit,
      qty: Number(m.quantity),
      rate: Number(m.unitRate),
      amount: calculateMaterialAmount(
        Number(m.quantity),
        Number(m.unitRate)
      ),
    }));

    const equipment = item.equipmentResources.map((e) => ({
      desc: e.description,
      days: Number(e.durationDays),
      no: Number(e.numberOfUnits),
      hours: Number(e.totalHours),
      rate: Number(e.ratePerHour),
      amount: calculateEquipmentAmount(
        Number(e.totalHours),
        Number(e.ratePerHour)
      ),
    }));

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
      category: item.costCategory?.code?.substring(0, 1) || "A",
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

  // Resolve requested project if searchParam was provided
  const matchedProject = requestedProjectId
    ? projects.find(
        (p) =>
          p.id === requestedProjectId ||
          p.name.toLowerCase() === requestedProjectId.toLowerCase() ||
          p.code.toLowerCase() === requestedProjectId.toLowerCase()
      )
    : null;

  // Merge database items into categories, using canonical items as template baselines
  let initialCategories: CategoryGroup[] = CANONICAL_CATEGORIES;

  if (dbLineItems.length > 0) {
    // Clone canonical categories so we don't mutate static reference
    initialCategories = CANONICAL_CATEGORIES.map((cat) => ({
      ...cat,
      items: [...cat.items],
    }));

    for (const dbItem of dbLineItems) {
      // Find matching group or assign to substructure/superstructure/uncategorized
      const catCode = dbItem.category?.toUpperCase() || "A";
      let targetGroupId = "uncategorized";
      if (catCode.startsWith("A") || catCode.includes("SUB")) {
        targetGroupId = "substructure";
      } else if (catCode.startsWith("B") || catCode.includes("SUPER")) {
        targetGroupId = "superstructure";
      }

      let group = initialCategories.find((g) => g.id === targetGroupId);
      if (!group) {
        group = initialCategories[0];
      }

      if (group) {
        const existingIdx = group.items.findIndex(
          (i) => i.itemNo === dbItem.itemNo || i.id === dbItem.id
        );
        if (existingIdx >= 0) {
          group.items[existingIdx] = dbItem;
        } else {
          group.items.unshift(dbItem);
        }
      }
    }

    // Recalculate group totals
    initialCategories = initialCategories.map((group) => {
      const totalRev = group.items.reduce((sum, i) => sum + i.revenue, 0);
      const totalBud = group.items.reduce((sum, i) => sum + i.totalBudget, 0);
      const totalPl = totalRev - totalBud;
      const marginPercent =
        totalRev > 0 ? Number(((totalPl / totalRev) * 100).toFixed(1)) : 0;
      return {
        ...group,
        totalRevenue: totalRev,
        totalBudget: totalBud,
        totalPl,
        marginPercent,
      };
    });
  }

  return (
    <CostBreakdownClientView
      initialCategories={initialCategories}
      projects={projects}
      companySetting={companySetting}
      defaultProjectId={matchedProject?.id}
      defaultProjectName={matchedProject?.name}
    />
  );
}
