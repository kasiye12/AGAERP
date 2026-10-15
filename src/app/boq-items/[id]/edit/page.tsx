import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import BoqItemForm from "../../BoqItemForm";

export const dynamic = "force-dynamic";

export default async function EditBoqItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  let boqItem = await prisma.boqItem.findUnique({
    where: { id: resolvedParams.id },
    include: {
      laborResources: { orderBy: { createdAt: "asc" } },
      materialResources: { orderBy: { createdAt: "asc" } },
      equipmentResources: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!boqItem) {
    boqItem = await prisma.boqItem.findFirst({
      where: { itemNumber: resolvedParams.id },
      include: {
        laborResources: { orderBy: { createdAt: "asc" } },
        materialResources: { orderBy: { createdAt: "asc" } },
        equipmentResources: { orderBy: { createdAt: "asc" } },
      },
    });
  }

  if (!boqItem) {
    notFound();
  }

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

  const formattedBoqItem = {
    id: boqItem.id,
    projectId: boqItem.projectId,
    costCategoryId: boqItem.costCategoryId,
    itemNumber: boqItem.itemNumber,
    description: boqItem.description,
    unit: boqItem.unit,
    quantity: Number(boqItem.quantity),
    unitRate: Number(boqItem.unitRate),
    durationDays: boqItem.durationDays,
    isParent: boqItem.isParent,
    status: boqItem.status,
    laborResources: boqItem.laborResources.map((l) => ({
      tradeName: l.tradeName,
      numberOfWorkers: Number(l.numberOfWorkers),
      totalHours: Number(l.totalHours),
      wagePerDay: Number(l.wagePerDay),
    })),
    materialResources: boqItem.materialResources.map((m) => ({
      description: m.description,
      unit: m.unit,
      quantity: Number(m.quantity),
      unitRate: Number(m.unitRate),
    })),
    equipmentResources: boqItem.equipmentResources.map((e) => ({
      description: e.description,
      durationDays: Number(e.durationDays),
      numberOfUnits: Number(e.numberOfUnits),
      totalHours: Number(e.totalHours),
      ratePerHour: Number(e.ratePerHour),
    })),
  };

  return (
    <BoqItemForm
      initialData={formattedBoqItem}
      projects={projects}
      costCategories={costCategories}
    />
  );
}
