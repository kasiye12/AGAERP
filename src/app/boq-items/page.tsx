import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import BoqItemsClientView, { BoqItemRow } from "./BoqItemsClientView";
import {
  calculateLaborAmount,
  calculateMaterialAmount,
  calculateEquipmentAmount,
  calculateProfitLoss,
} from "@/lib/engineering";

export const dynamic = "force-dynamic";

export default async function BoqItemsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS") : null;

  const [boqItemsRaw, projects, costCategories] = await Promise.all([
    prisma.boqItem.findMany({
      where: accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : undefined,
      include: {
        project: { select: { id: true, name: true, code: true } },
        costCategory: { select: { id: true, code: true, name: true } },
        laborResources: {
          select: {
            numberOfWorkers: true,
            totalHours: true,
            wagePerDay: true,
          },
        },
        materialResources: {
          select: {
            quantity: true,
            unitRate: true,
          },
        },
        equipmentResources: {
          select: {
            durationDays: true,
            numberOfUnits: true,
            totalHours: true,
            ratePerHour: true,
          },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { itemNumber: "asc" }],
    }),
    prisma.project.findMany({
      where: accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.costCategory.findMany({
      where: accessibleProjectIds !== null
        ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
        : undefined,
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        displayOrder: true,
        projectId: true,
        _count: { select: { boqItems: true } },
      },
      orderBy: [{ displayOrder: "asc" }, { code: "asc" }],
    }),
  ]);

  const formattedItems: BoqItemRow[] = boqItemsRaw.map((item) => {
    const quantity = Number(item.quantity);
    const unitRate = Number(item.unitRate);
    const revenueAmount = Number(item.revenueAmount) || quantity * unitRate;

    const laborTotal = item.laborResources.reduce((sum, l) => {
      return (
        sum +
        calculateLaborAmount(
          Number(l.numberOfWorkers),
          Number(l.totalHours),
          Number(l.wagePerDay)
        )
      );
    }, 0);

    const materialTotal = item.materialResources.reduce((sum, m) => {
      return (
        sum +
        calculateMaterialAmount(
          Number(m.quantity),
          Number(m.unitRate)
        )
      );
    }, 0);

    const equipmentTotal = item.equipmentResources.reduce((sum, e) => {
      return (
        sum +
        calculateEquipmentAmount(
          Number(e.totalHours),
          Number(e.ratePerHour)
        )
      );
    }, 0);

    const budgetTotal = laborTotal + materialTotal + equipmentTotal;
    const { profitLoss, marginPercent } = calculateProfitLoss(
      revenueAmount,
      budgetTotal
    );
    const profitMargin = marginPercent;

    return {
      id: item.id,
      itemNumber: item.itemNumber,
      description: item.description,
      unit: item.unit,
      quantity,
      unitRate,
      revenueAmount,
      durationDays: item.durationDays,
      isParent: item.isParent,
      status: item.status,
      projectId: item.projectId,
      projectName: item.project.name,
      projectCode: item.project.code,
      costCategoryId: item.costCategoryId,
      costCategoryName: item.costCategory?.name || null,
      costCategoryCode: item.costCategory?.code || null,
      laborTotal,
      materialTotal,
      equipmentTotal,
      budgetTotal,
      profitLoss,
      profitMargin,
    };
  });

  return (
    <BoqItemsClientView
      initialItems={formattedItems}
      projects={projects}
      costCategories={costCategories}
    />
  );
}
