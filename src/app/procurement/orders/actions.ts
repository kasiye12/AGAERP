"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  validateFormData,
  CreatePurchaseOrderSchema,
  UpdatePurchaseOrderSchema,
  UpdatePOStatusSchema,
} from "@/lib/validation";
import { startWorkflowForEntity, executeWorkflowAction } from "@/lib/workflowEngine";

export async function createPurchaseOrder(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "CREATE", "PRC_CREATE_PO");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateFormData(CreatePurchaseOrderSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      supplierId,
      projectId,
      orderDate: orderDateStr,
      poNumber: rawPoNumber,
      status,
      quotationId,
      prId,
      taxConfigId,
      deliveryTerms,
      deliveryDueDate: deliveryDueDateStr,
      itemsJson,
    } = validation.data;

    let poNumber = rawPoNumber;

    if (projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", projectId, "PURCHASE_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    let items: Array<{ materialId: string; quantity: number; unitPrice: number }>;
    try {
      items = JSON.parse(itemsJson);
      if (!Array.isArray(items) || items.length === 0) {
        return { success: false, message: "Please specify at least one material line item." };
      }
    } catch {
      return { success: false, message: "Invalid material items format." };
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

    // 3% WHT if goods/services >= 10,000 ETB, or 30% if supplier has no TIN
    let whtRate = 0;
    if (!supplier?.tinNumber) {
      whtRate = 30.0;
    } else if (subtotal >= 10000) {
      whtRate = 3.0;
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

    await startWorkflowForEntity({
      entityType: "PurchaseOrder",
      entityId: po.id,
      entityRef: poNumber,
      entityTitle: `${poNumber} - ${supplier?.name || "Supplier"}`,
      amount: totalAmount,
      projectId: projectId || null,
      department: "Procurement",
      documentCategory: "MATERIAL",
    });

    revalidatePath("/procurement/orders");
    revalidatePath("/procurement");
    revalidatePath("/procurement/quotations");
    revalidatePath("/materials/inventory");
    revalidatePath("/approvals");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create purchase order." };
  }
}

export async function updatePOStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "APPROVE", "PRC_APPROVE_PO");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateFormData(UpdatePOStatusSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { poId, status } = validation.data;

    let finalStatus: string = status;
    if (status === "APPROVED" || status === "CANCELLED") {
      const wfRes = await executeWorkflowAction({
        entityType: "PurchaseOrder",
        entityId: poId,
        action: status === "CANCELLED" ? "CANCEL" : "APPROVE",
        comments: `PO status action (${status})`,
      });
      if (!wfRes.success) {
        return { success: false, message: wfRes.message || "Workflow authorization failed." };
      }
      finalStatus = wfRes.instanceStatus === "APPROVED" ? "APPROVED" : wfRes.instanceStatus || status;
    } else {
      await prisma.purchaseOrder.update({
        where: { id: poId },
        data: { status },
      });
    }

    const po = await prisma.purchaseOrder.findUniqueOrThrow({
      where: { id: poId },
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
          newStatus: po.status,
          requestedStatus: finalStatus,
          updatedAt: new Date().toISOString(),
        },
      },
    });

    revalidatePath("/procurement/orders");
    revalidatePath("/procurement");
    revalidatePath("/approvals");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update purchase order status." };
  }
}

export async function updatePurchaseOrder(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "UPDATE", "PRC_CREATE_PO");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateFormData(UpdatePurchaseOrderSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      poId,
      supplierId,
      projectId,
      orderDate: orderDateStr,
      deliveryTerms,
      deliveryDueDate: deliveryDueDateStr,
      taxConfigId,
      status,
      itemsJson,
    } = validation.data;

    const existingPO = await prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: {
        lines: true,
        supplier: true,
        inventoryTransactions: { select: { id: true } },
        paymentVouchers: { select: { id: true } },
      },
    });

    if (!existingPO) {
      return { success: false, message: "Purchase Order not found." };
    }

    const targetProjectId = projectId || existingPO.projectId;
    if (targetProjectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", targetProjectId, "PURCHASE_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const hasReceivedItems = existingPO.lines.some((l) => Number(l.receivedQuantity) > 0);
    const hasTransactions = existingPO.inventoryTransactions.length > 0 || existingPO.paymentVouchers.length > 0;
    const isLocked = hasReceivedItems || hasTransactions || existingPO.status === "RECEIVED";

    const isAdmin =
      auth.roleName?.toLowerCase().includes("administrator") ||
      auth.roleName?.toLowerCase().includes("director");

    if (isLocked && !isAdmin) {
      return {
        success: false,
        message: `Cannot modify Purchase Order ${existingPO.poNumber} because goods have been received or payments disbursed. Only administrators may modify locked orders.`,
      };
    }

    let parsedItems: Array<{ materialId: string; quantity: number; unitPrice: number }> | null = null;
    if (itemsJson) {
      try {
        const raw = JSON.parse(itemsJson);
        if (Array.isArray(raw) && raw.length > 0) {
          parsedItems = raw.filter((it) => it.quantity > 0 && it.unitPrice >= 0 && it.materialId);
        }
      } catch {
        return { success: false, message: "Invalid JSON format for line items." };
      }
    }

    // Determine Tax Rate from Admin TaxConfig
    let taxRate = Number(existingPO.taxRate);
    if (taxConfigId && taxConfigId !== existingPO.taxConfigId) {
      const taxCfg = await prisma.taxConfig.findUnique({
        where: { id: taxConfigId },
      });
      if (taxCfg) {
        taxRate = Number(taxCfg.rate);
      }
    }

    const targetSupplierId = supplierId || existingPO.supplierId;
    const supplier = await prisma.supplier.findUnique({
      where: { id: targetSupplierId },
    });

    let subtotal = Number(existingPO.subtotal);
    if (parsedItems && parsedItems.length > 0) {
      subtotal = parsedItems.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
    }

    const taxAmount = (subtotal * taxRate) / 100;
    const totalAmount = subtotal + taxAmount;

    let whtRate = 0;
    if (!supplier?.tinNumber) {
      whtRate = 30.0;
    } else if (subtotal >= 10000) {
      whtRate = 3.0;
    }
    const whtAmount = (subtotal * whtRate) / 100;
    const netPayable = Math.max(0, totalAmount - whtAmount);

    await prisma.$transaction(async (tx) => {
      await tx.purchaseOrder.update({
        where: { id: poId },
        data: {
          supplierId: targetSupplierId,
          projectId: projectId || existingPO.projectId,
          orderDate: orderDateStr ? new Date(orderDateStr) : undefined,
          deliveryTerms: deliveryTerms !== undefined ? deliveryTerms : undefined,
          deliveryDueDate: deliveryDueDateStr ? new Date(deliveryDueDateStr) : undefined,
          taxConfigId: taxConfigId || undefined,
          status: status || undefined,
          subtotal,
          taxRate,
          taxAmount,
          whtRate,
          whtAmount,
          totalAmount,
          netPayable,
        },
      });

      if (parsedItems && parsedItems.length > 0 && (!isLocked || isAdmin)) {
        await tx.purchaseOrderLine.deleteMany({
          where: { poId },
        });

        await tx.purchaseOrderLine.createMany({
          data: parsedItems.map((item) => ({
            poId,
            materialId: item.materialId,
            quantity: item.quantity,
            receivedQuantity: 0,
            unitPrice: item.unitPrice,
            totalPrice: item.quantity * item.unitPrice,
          })),
        });
      }
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PURCHASE_ORDER",
        entity: "PurchaseOrder",
        entityId: poId,
        changes: {
          poNumber: existingPO.poNumber,
          totalAmount,
          netPayable,
          status: status || existingPO.status,
          linesUpdated: Boolean(parsedItems),
        },
      },
    });

    revalidatePath("/procurement/orders");
    revalidatePath("/procurement");
    revalidatePath("/materials/inventory");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update purchase order." };
  }
}

export async function deletePurchaseOrder(poId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "DELETE", "PRC_CREATE_PO");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!poId) {
      return { success: false, message: "Valid Purchase Order ID is required." };
    }

    const po = await prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: {
        lines: true,
        inventoryTransactions: { select: { id: true } },
        paymentVouchers: { select: { id: true } },
      },
    });

    if (!po) {
      return { success: false, message: "Purchase Order not found." };
    }

    const hasReceivedItems = po.lines.some((l) => Number(l.receivedQuantity) > 0);
    const hasTransactions = po.inventoryTransactions.length > 0 || po.paymentVouchers.length > 0;

    if (hasReceivedItems || hasTransactions || po.status === "RECEIVED") {
      return {
        success: false,
        message: `Cannot delete Purchase Order ${po.poNumber} because it has associated warehouse goods receipts or financial payment vouchers. Consider marking it CANCELLED instead.`,
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.purchaseOrderLine.deleteMany({
        where: { poId },
      });
      await tx.purchaseOrder.delete({
        where: { id: poId },
      });
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PURCHASE_ORDER",
        entity: "PurchaseOrder",
        entityId: poId,
        changes: {
          poNumber: po.poNumber,
          status: po.status,
          totalAmount: Number(po.totalAmount),
        },
      },
    });

    revalidatePath("/procurement/orders");
    revalidatePath("/procurement");
    revalidatePath("/materials/inventory");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete purchase order." };
  }
}

