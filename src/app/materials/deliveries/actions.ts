"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export interface DeliveryFilterOptions {
  search?: string;
  category?: string;
  projectName?: string;
  fromSource?: string;
  page?: number;
  pageSize?: number;
  sortBy?: "deliveryDate" | "receiptVoucherNo" | "itemDescription" | "quantity" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export async function getDailyDeliveries(options: DeliveryFilterOptions = {}) {
  const {
    search,
    category,
    projectName,
    fromSource,
    page = 1,
    pageSize = 50,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = options;

  const where: any = {};

  if (category && category !== "ALL") {
    where.category = category;
  }

  if (projectName && projectName !== "ALL") {
    where.projectName = projectName;
  }

  if (fromSource && fromSource !== "ALL") {
    where.fromSource = { contains: fromSource, mode: "insensitive" };
  }

  if (search && search.trim()) {
    const term = search.trim();
    where.OR = [
      { itemDescription: { contains: term, mode: "insensitive" } },
      { issueVoucherNo: { contains: term, mode: "insensitive" } },
      { receiptVoucherNo: { contains: term, mode: "insensitive" } },
      { fromSource: { contains: term, mode: "insensitive" } },
      { plateNo: { contains: term, mode: "insensitive" } },
      { remarks: { contains: term, mode: "insensitive" } },
      { deliveryDateStr: { contains: term, mode: "insensitive" } },
    ];
  }

  const skip = (Math.max(1, page) - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.dailyDeliveryLog.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { [sortBy]: sortOrder },
    }),
    prisma.dailyDeliveryLog.count({ where }),
  ]);

  // Compute total quantity for the matching criteria
  const quantityAggregate = await prisma.dailyDeliveryLog.aggregate({
    where,
    _sum: { quantity: true },
  });

  return {
    items: items.map((item) => ({
      ...item,
      quantity: Number(item.quantity || 0),
      damagedQty: Number(item.damagedQty || 0),
      shortageQty: Number(item.shortageQty || 0),
      deliveryDate: item.deliveryDate ? item.deliveryDate.toISOString() : null,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    })),
    total,
    totalPages: Math.ceil(total / pageSize),
    currentPage: page,
    pageSize,
    totalQuantity: Number(quantityAggregate._sum.quantity || 0),
  };
}

export async function getDeliveryStats() {
  const [
    totalCount,
    quantityAgg,
    categoryGroups,
    projectGroups,
  ] = await Promise.all([
    prisma.dailyDeliveryLog.count(),
    prisma.dailyDeliveryLog.aggregate({
      _sum: { quantity: true },
    }),
    prisma.dailyDeliveryLog.groupBy({
      by: ["category"],
      _count: { id: true },
      _sum: { quantity: true },
    }),
    prisma.dailyDeliveryLog.groupBy({
      by: ["projectName"],
      _count: { id: true },
    }),
  ]);

  return {
    totalCount,
    totalQuantity: Number(quantityAgg._sum.quantity || 0),
    categories: categoryGroups.map((c) => ({
      category: c.category,
      count: c._count.id,
      totalQty: Number(c._sum.quantity || 0),
    })),
    projects: projectGroups.map((p) => ({
      projectName: p.projectName,
      count: p._count.id,
    })),
  };
}

export interface CreateDeliveryInput {
  docNo?: string;
  projectName: string;
  category: string;
  itemDescription: string;
  unit: string;
  quantity: number;
  issueVoucherNo?: string;
  receiptVoucherNo?: string;
  deliveryDate?: string;
  deliveryDateStr?: string;
  fromSource?: string;
  plateNo?: string;
  damagedQty?: number;
  shortageQty?: number;
  remarks?: string;
}

export async function createDailyDelivery(input: CreateDeliveryInput) {
  try {
    if (!input.itemDescription || !input.quantity) {
      return { success: false, error: "Item description and quantity are required." };
    }

    const created = await prisma.dailyDeliveryLog.create({
      data: {
        docNo: input.docNo || "OF/TNT/SUP/033",
        projectName: input.projectName || "Design & Construction of Skills Park Development Project",
        category: input.category || "GENERAL",
        itemDescription: input.itemDescription.trim(),
        unit: input.unit || "Pcs",
        quantity: input.quantity,
        issueVoucherNo: input.issueVoucherNo?.trim() || null,
        receiptVoucherNo: input.receiptVoucherNo?.trim() || null,
        deliveryDate: input.deliveryDate ? new Date(input.deliveryDate) : null,
        deliveryDateStr: input.deliveryDateStr?.trim() || null,
        fromSource: input.fromSource?.trim() || null,
        plateNo: input.plateNo?.trim() || null,
        damagedQty: input.damagedQty || 0,
        shortageQty: input.shortageQty || 0,
        remarks: input.remarks?.trim() || null,
      },
    });

    revalidatePath("/materials/deliveries");
    revalidatePath("/materials/inventory/reports/daily-delivery");

    return { success: true, id: created.id };
  } catch (err: any) {
    console.error("createDailyDelivery error:", err);
    return { success: false, error: err.message || "Failed to create delivery record." };
  }
}

export async function updateDailyDelivery(id: string, input: Partial<CreateDeliveryInput>) {
  try {
    const updated = await prisma.dailyDeliveryLog.update({
      where: { id },
      data: {
        ...(input.docNo !== undefined && { docNo: input.docNo }),
        ...(input.projectName !== undefined && { projectName: input.projectName }),
        ...(input.category !== undefined && { category: input.category }),
        ...(input.itemDescription !== undefined && { itemDescription: input.itemDescription.trim() }),
        ...(input.unit !== undefined && { unit: input.unit.trim() }),
        ...(input.quantity !== undefined && { quantity: input.quantity }),
        ...(input.issueVoucherNo !== undefined && { issueVoucherNo: input.issueVoucherNo?.trim() || null }),
        ...(input.receiptVoucherNo !== undefined && { receiptVoucherNo: input.receiptVoucherNo?.trim() || null }),
        ...(input.deliveryDate !== undefined && {
          deliveryDate: input.deliveryDate ? new Date(input.deliveryDate) : null,
        }),
        ...(input.deliveryDateStr !== undefined && { deliveryDateStr: input.deliveryDateStr?.trim() || null }),
        ...(input.fromSource !== undefined && { fromSource: input.fromSource?.trim() || null }),
        ...(input.plateNo !== undefined && { plateNo: input.plateNo?.trim() || null }),
        ...(input.damagedQty !== undefined && { damagedQty: input.damagedQty }),
        ...(input.shortageQty !== undefined && { shortageQty: input.shortageQty }),
        ...(input.remarks !== undefined && { remarks: input.remarks?.trim() || null }),
      },
    });

    revalidatePath("/materials/deliveries");
    revalidatePath("/materials/inventory/reports/daily-delivery");

    return { success: true, id: updated.id };
  } catch (err: any) {
    console.error("updateDailyDelivery error:", err);
    return { success: false, error: err.message || "Failed to update delivery record." };
  }
}

export async function deleteDailyDelivery(id: string) {
  try {
    await prisma.dailyDeliveryLog.delete({ where: { id } });
    revalidatePath("/materials/deliveries");
    revalidatePath("/materials/inventory/reports/daily-delivery");
    return { success: true };
  } catch (err: any) {
    console.error("deleteDailyDelivery error:", err);
    return { success: false, error: err.message || "Failed to delete delivery record." };
  }
}
