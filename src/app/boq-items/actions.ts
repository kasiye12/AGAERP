"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

export interface LaborResourceInput {
  tradeName: string;
  numberOfWorkers: number;
  totalHours: number;
  wagePerDay: number;
}

export interface MaterialResourceInput {
  description: string;
  unit: string;
  quantity: number;
  unitRate: number;
}

export interface EquipmentResourceInput {
  description: string;
  durationDays: number;
  numberOfUnits: number;
  totalHours: number;
  ratePerHour: number;
}

export interface SaveBoqItemInput {
  id?: string;
  projectId: string;
  costCategoryId?: string | null;
  itemNumber: string;
  description: string;
  unit: string;
  quantity: number;
  unitRate: number;
  durationDays?: number;
  isParent?: boolean;
  status: string;
  labor?: LaborResourceInput[];
  materials?: MaterialResourceInput[];
  equipment?: EquipmentResourceInput[];
}

export async function saveBoqItem(data: SaveBoqItemInput) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    const actorId = (session.user as any)?.id;
    if (actorId && data.projectId) {
      const access = await requireProjectTaskAccess(actorId, data.projectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    const qty = Math.max(0, Number(data.quantity) || 0);
    const rate = Math.max(0, Number(data.unitRate) || 0);
    const revenueAmount = Math.round(qty * rate * 100) / 100;

    let boqItemId = data.id;

    if (boqItemId) {
      // Update existing item
      await prisma.$transaction(async (tx) => {
        await tx.boqItem.update({
          where: { id: boqItemId },
          data: {
            projectId: data.projectId,
            costCategoryId: data.costCategoryId || null,
            itemNumber: data.itemNumber,
            description: data.description,
            unit: data.unit,
            quantity: qty,
            unitRate: rate,
            revenueAmount,
            durationDays: Number(data.durationDays) || 0,
            isParent: Boolean(data.isParent),
            status: data.status,
          },
        });

        // Replace Labor Resources
        await tx.laborResource.deleteMany({ where: { boqItemId } });
        if (data.labor && data.labor.length > 0) {
          const validLabor = data.labor
            .filter((l) => l.tradeName.trim().length > 0)
            .map((l) => {
              const workers = Math.max(0, Number(l.numberOfWorkers) || 0);
              const hours = Math.max(0, Number(l.totalHours) || 0);
              const wage = Math.max(0, Number(l.wagePerDay) || 0);
              const amount = Math.round(((workers * hours * wage) / 8) * 100) / 100;
              return {
                boqItemId: boqItemId!,
                tradeName: l.tradeName.trim(),
                numberOfWorkers: workers,
                totalHours: hours,
                wagePerDay: wage,
                amount,
              };
            });
          if (validLabor.length > 0) {
            await tx.laborResource.createMany({ data: validLabor });
          }
        }

        // Replace Material Resources
        await tx.materialResource.deleteMany({ where: { boqItemId } });
        if (data.materials && data.materials.length > 0) {
          const validMaterials = data.materials
            .filter((m) => m.description.trim().length > 0)
            .map((m) => {
              const mQty = Math.max(0, Number(m.quantity) || 0);
              const mRate = Math.max(0, Number(m.unitRate) || 0);
              const amount = Math.round(mQty * mRate * 100) / 100;
              return {
                boqItemId: boqItemId!,
                description: m.description.trim(),
                unit: m.unit || "pcs",
                quantity: mQty,
                unitRate: mRate,
                amount,
              };
            });
          if (validMaterials.length > 0) {
            await tx.materialResource.createMany({ data: validMaterials });
          }
        }

        // Replace Equipment Resources
        await tx.equipmentResource.deleteMany({ where: { boqItemId } });
        if (data.equipment && data.equipment.length > 0) {
          const validEquipment = data.equipment
            .filter((e) => e.description.trim().length > 0)
            .map((e) => {
              const days = Math.max(0, Number(e.durationDays) || 0);
              const units = Math.max(1, Number(e.numberOfUnits) || 1);
              const hours = Math.max(0, Number(e.totalHours) || 0);
              const eqRate = Math.max(0, Number(e.ratePerHour) || 0);
              const amount = Math.round(hours * eqRate * 100) / 100;
              return {
                boqItemId: boqItemId!,
                description: e.description.trim(),
                durationDays: days,
                numberOfUnits: units,
                totalHours: hours,
                ratePerHour: eqRate,
                amount,
              };
            });
          if (validEquipment.length > 0) {
            await tx.equipmentResource.createMany({ data: validEquipment });
          }
        }
      });
    } else {
      // Create new BOQ item
      const created = await prisma.boqItem.create({
        data: {
          projectId: data.projectId,
          costCategoryId: data.costCategoryId || null,
          itemNumber: data.itemNumber,
          description: data.description,
          unit: data.unit,
          quantity: qty,
          unitRate: rate,
          revenueAmount,
          durationDays: Number(data.durationDays) || 0,
          isParent: Boolean(data.isParent),
          status: data.status,
          laborResources: {
            create: (data.labor || [])
              .filter((l) => l.tradeName.trim().length > 0)
              .map((l) => {
                const workers = Math.max(0, Number(l.numberOfWorkers) || 0);
                const hours = Math.max(0, Number(l.totalHours) || 0);
                const wage = Math.max(0, Number(l.wagePerDay) || 0);
                return {
                  tradeName: l.tradeName.trim(),
                  numberOfWorkers: workers,
                  totalHours: hours,
                  wagePerDay: wage,
                  amount: Math.round(((workers * hours * wage) / 8) * 100) / 100,
                };
              }),
          },
          materialResources: {
            create: (data.materials || [])
              .filter((m) => m.description.trim().length > 0)
              .map((m) => {
                const mQty = Math.max(0, Number(m.quantity) || 0);
                const mRate = Math.max(0, Number(m.unitRate) || 0);
                return {
                  description: m.description.trim(),
                  unit: m.unit || "pcs",
                  quantity: mQty,
                  unitRate: mRate,
                  amount: Math.round(mQty * mRate * 100) / 100,
                };
              }),
          },
          equipmentResources: {
            create: (data.equipment || [])
              .filter((e) => e.description.trim().length > 0)
              .map((e) => {
                const days = Math.max(0, Number(e.durationDays) || 0);
                const units = Math.max(1, Number(e.numberOfUnits) || 1);
                const hours = Math.max(0, Number(e.totalHours) || 0);
                const eqRate = Math.max(0, Number(e.ratePerHour) || 0);
                return {
                  description: e.description.trim(),
                  durationDays: days,
                  numberOfUnits: units,
                  totalHours: hours,
                  ratePerHour: eqRate,
                  amount: Math.round(hours * eqRate * 100) / 100,
                };
              }),
          },
        },
      });
      boqItemId = created.id;
    }

    revalidatePath("/boq-items");
    revalidatePath(`/boq-items/${boqItemId}`);
    revalidatePath(`/boq-items/${boqItemId}/edit`);
    revalidatePath("/reports/cost-breakdown");

    return { success: true, id: boqItemId };
  } catch (error: any) {
    console.error("Error saving BOQ Item:", error);
    return { success: false, error: error.message || "Failed to save BOQ item" };
  }
}

export async function deleteBoqItem(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    const existing = await prisma.boqItem.findUnique({
      where: { id },
      select: { projectId: true },
    });
    if (!existing) {
      return { success: false, error: "BOQ item not found." };
    }
    const actorId = (session.user as any)?.id;
    if (actorId && existing.projectId) {
      const access = await requireProjectTaskAccess(actorId, existing.projectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    await prisma.boqItem.delete({ where: { id } });
    revalidatePath("/boq-items");
    revalidatePath("/reports/cost-breakdown");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting BOQ Item:", error);
    return { success: false, error: error.message || "Failed to delete BOQ item" };
  }
}

export interface CreateCostCategoryInput {
  code: string;
  name: string;
  description?: string;
  displayOrder?: number;
  projectId?: string | null;
}

export async function createCostCategory(data: CreateCostCategoryInput) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    const actorId = (session.user as any)?.id;
    if (actorId && data.projectId) {
      const access = await requireProjectTaskAccess(actorId, data.projectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    const code = data.code.trim().toUpperCase();
    const name = data.name.trim();

    if (!code || !name) {
      return { success: false, error: "Category code and name are required." };
    }

    const created = await prisma.costCategory.create({
      data: {
        code,
        name,
        description: data.description?.trim() || null,
        displayOrder: Number(data.displayOrder) || 0,
        projectId: data.projectId || null,
      },
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        displayOrder: true,
        projectId: true,
      },
    });

    revalidatePath("/boq-items");
    revalidatePath("/boq-items/new");
    revalidatePath("/reports/cost-breakdown");
    revalidatePath("/reports/cost-breakdown-30-col");
    if (data.projectId) {
      revalidatePath(`/projects/${data.projectId}`);
    }

    return { success: true, category: created };
  } catch (error: any) {
    console.error("Error creating cost category:", error);
    return { success: false, error: error.message || "Failed to create cost category" };
  }
}

export async function deleteCostCategory(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { success: false, error: "Unauthorized: Active session required." };
    }
    const existingCat = await prisma.costCategory.findUnique({ where: { id } });
    if (!existingCat) {
      return { success: false, error: "Cost category not found." };
    }
    const actorId = (session.user as any)?.id;
    if (actorId && existingCat.projectId) {
      const access = await requireProjectTaskAccess(actorId, existingCat.projectId, "VIEW_FINANCIALS");
      if (!access.allowed) {
        return { success: false, error: access.message || "Access Restricted: You lack VIEW_FINANCIALS clearance for this project." };
      }
    }

    const itemsCount = await prisma.boqItem.count({
      where: { costCategoryId: id },
    });

    if (itemsCount > 0) {
      return {
        success: false,
        error: `Cannot delete category: ${itemsCount} BOQ item(s) are currently assigned to it. Please reassign or delete those items first.`,
      };
    }

    const cat = await prisma.costCategory.delete({ where: { id } });

    revalidatePath("/boq-items");
    revalidatePath("/boq-items/new");
    revalidatePath("/reports/cost-breakdown");
    revalidatePath("/reports/cost-breakdown-30-col");
    if (cat.projectId) {
      revalidatePath(`/projects/${cat.projectId}`);
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting cost category:", error);
    return { success: false, error: error.message || "Failed to delete cost category" };
  }
}

export async function getProjectCostCategories(projectId?: string) {
  try {
    const categories = await prisma.costCategory.findMany({
      where: projectId
        ? {
            OR: [{ projectId }, { projectId: null }],
          }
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
    });
    return { success: true, categories };
  } catch (error: any) {
    return { success: false, error: error.message, categories: [] };
  }
}

