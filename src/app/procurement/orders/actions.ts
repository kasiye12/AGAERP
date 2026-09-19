"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createPurchaseOrder(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const supplierId = formData.get("supplierId") as string;
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const orderDateStr = formData.get("orderDate") as string;
    let poNumber = (formData.get("poNumber") as string)?.trim();
    const status = (formData.get("status") as string) || "DRAFT";
    const itemsJson = formData.get("itemsJson") as string;

    if (!supplierId || !orderDateStr || !itemsJson) {
      return { success: false, message: "Supplier, order date, and material items are required." };
    }

    const items: Array<{ materialId: string; quantity: number; unitPrice: number }> = JSON.parse(itemsJson);
    if (!items || items.length === 0) {
      return { success: false, message: "Please specify at least one material line item." };
    }

    const orderDate = new Date(orderDateStr);

    if (!poNumber) {
      const year = new Date().getFullYear();
      const count = await prisma.purchaseOrder.count();
      poNumber = `PO-${year}-${String(count + 1).padStart(3, "0")}`;
    }

    const totalAmount = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

    const po = await prisma.$transaction(async (tx) => {
      const createdPO = await tx.purchaseOrder.create({
        data: {
          poNumber,
          supplierId,
          projectId: projectId || null,
          orderDate,
          status,
          totalAmount,
          lines: {
            create: items.map((item) => ({
              materialId: item.materialId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.quantity * item.unitPrice,
            })),
          },
        },
        include: {
          supplier: true,
          project: true,
          lines: {
            include: { material: true },
          },
        },
      });

      return createdPO;
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PURCHASE_ORDER",
        entity: "PurchaseOrder",
        entityId: po.id,
        changes: {
          poNumber,
          supplier: po.supplier.name,
          project: po.project?.name || "General Stock",
          totalAmount,
          linesCount: items.length,
          status,
        },
      },
    });

    revalidatePath("/procurement/orders");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create purchase order." };
  }
}

export async function updatePOStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const poId = formData.get("poId") as string;
    const status = formData.get("status") as string;

    if (!poId || !status) {
      return { success: false, message: "Purchase Order ID and status are required." };
    }

    const po = await prisma.purchaseOrder.update({
      where: { id: poId },
      data: { status },
      include: { supplier: true },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PO_STATUS",
        entity: "PurchaseOrder",
        entityId: po.id,
        changes: {
          poNumber: po.poNumber,
          supplier: po.supplier.name,
          newStatus: status,
          updatedAt: new Date().toISOString(),
        },
      },
    });

    revalidatePath("/procurement/orders");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update purchase order status." };
  }
}
