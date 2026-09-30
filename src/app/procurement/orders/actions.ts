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
    const quotationId = (formData.get("quotationId") as string)?.trim() || null;
    const prId = (formData.get("prId") as string)?.trim() || null;
    const taxConfigId = (formData.get("taxConfigId") as string)?.trim() || null;
    const deliveryTerms = (formData.get("deliveryTerms") as string)?.trim() || null;
    const deliveryDueDateStr = formData.get("deliveryDueDate") as string;
    const itemsJson = formData.get("itemsJson") as string;

    if (!supplierId || !orderDateStr || !itemsJson) {
      return { success: false, message: "Supplier, order date, and material items are required." };
    }

    const items: Array<{ materialId: string; quantity: number; unitPrice: number }> = JSON.parse(itemsJson);
    if (!items || items.length === 0) {
      return { success: false, message: "Please specify at least one material line item." };
    }

    const orderDate = new Date(orderDateStr);
    const deliveryDueDate = deliveryDueDateStr ? new Date(deliveryDueDateStr) : null;

    if (!poNumber) {
      const year = new Date().getFullYear();
      const count = await prisma.purchaseOrder.count();
      poNumber = `PO-${year}-${String(count + 1).padStart(4, "0")}`;
    }

    // Determine Tax Rate from Admin TaxConfig
    let taxRate = 15.0; // Default VAT
    if (taxConfigId) {
      const taxCfg = await prisma.taxConfig.findUnique({
        where: { id: taxConfigId },
      });
      if (taxCfg) {
        taxRate = Number(taxCfg.rate);
      }
    }

    // Determine Withholding Rate (FDRE Proc. No. 979/2016 Art. 92)
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
    });
    const subtotal = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
    const taxAmount = (subtotal * taxRate) / 100;
    const totalAmount = subtotal + taxAmount;

    // 2% WHT if goods/services >= 10,000 ETB, or 30% if supplier has no TIN
    let whtRate = 0;
    if (!supplier?.tinNumber) {
      whtRate = 30.0;
    } else if (subtotal >= 10000) {
      whtRate = 2.0;
    }
    const whtAmount = (subtotal * whtRate) / 100;
    const netPayable = Math.max(0, totalAmount - whtAmount);

    const po = await prisma.$transaction(async (tx) => {
      const createdPO = await tx.purchaseOrder.create({
        data: {
          poNumber,
          supplierId,
          projectId: projectId || null,
          prId: prId || null,
          quotationId: quotationId || null,
          taxConfigId: taxConfigId || null,
          subtotal,
          taxRate,
          taxAmount,
          whtRate,
          whtAmount,
          totalAmount,
          netPayable,
          deliveryTerms,
          deliveryDueDate,
          orderDate,
          status,
          lines: {
            create: items.map((item) => ({
              materialId: item.materialId,
              quantity: item.quantity,
              receivedQuantity: 0,
              unitPrice: item.unitPrice,
              totalPrice: item.quantity * item.unitPrice,
            })),
          },
        },
        include: {
          supplier: true,
          project: true,
          taxConfig: true,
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
          subtotal,
          taxRate,
          taxAmount,
          whtRate,
          whtAmount,
          totalAmount,
          netPayable,
          quotationId,
          prId,
          status,
        },
      },
    });

    revalidatePath("/procurement/orders");
    revalidatePath("/procurement");
    revalidatePath("/procurement/quotations");
    revalidatePath("/materials/inventory");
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
