"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  validateInput,
  CreatePurchaseRequisitionSchema,
  ApprovePurchaseRequisitionSchema,
  RejectPurchaseRequisitionSchema,
} from "@/lib/validation";

export async function createPurchaseRequisition(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const vResult = validateFormData(CreatePurchaseRequisitionSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      materialRequestId,
      projectId,
      department,
      purpose,
      urgency,
      requiredDate: requiredDateStr,
      itemsJson,
    } = vResult.data;

    let items: Array<{
      materialId: string;
      quantityRequested: number;
      estimatedUnitPrice?: number;
      specifications?: string;
    }> = [];

    try {
      items = JSON.parse(itemsJson);
    } catch {
      return { success: false, message: "Invalid JSON format for requisition items." };
    }

    if (!Array.isArray(items) || items.length === 0) {
      return { success: false, message: "At least one line item is required." };
    }

    const validItems = items.filter((it) => it.quantityRequested > 0 && it.materialId);
    if (validItems.length === 0) {
      return { success: false, message: "All items must specify a material and positive requested quantity." };
    }

    // Default to first user if auth session not active in server action
    const defaultUser = await prisma.user.findFirst();
    if (!defaultUser) {
      return { success: false, message: "No registered user found to assign requestor." };
    }

    const year = new Date().getFullYear();
    const count = await prisma.purchaseRequisition.count();
    const prNumber = `PR-${year}-${String(count + 1).padStart(4, "0")}`;
    const ethDate = new Date().toLocaleDateString("en-GB");

    const pr = await prisma.$transaction(async (tx) => {
      const createdPR = await tx.purchaseRequisition.create({
        data: {
          prNumber,
          requisitionDate: new Date(),
          requisitionDateEth: ethDate,
          materialRequestId: materialRequestId || null,
          projectId: projectId || null,
          requestedById: defaultUser.id,
          department: department || undefined,
          purpose,
          urgency: urgency || undefined,
          requiredDate: requiredDateStr ? new Date(requiredDateStr) : null,
          status: "PENDING_APPROVAL",
          items: {
            create: validItems.map((item) => ({
              materialId: item.materialId,
              quantityRequested: item.quantityRequested,
              estimatedUnitPrice: item.estimatedUnitPrice || 0,
              estimatedTotalPrice: (item.quantityRequested || 0) * (item.estimatedUnitPrice || 0),
              specifications: item.specifications || null,
            })),
          },
        },
        include: {
          items: true,
          project: true,
        },
      });

      return createdPR;
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PURCHASE_REQUISITION",
        entity: "PurchaseRequisition",
        entityId: pr.id,
        changes: {
          prNumber,
          materialRequestId,
          itemsCount: validItems.length,
          department,
          urgency,
        },
      },
    });

    revalidatePath("/procurement/requisitions");
    revalidatePath("/materials/requests");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create purchase requisition." };
  }
}

export async function approvePurchaseRequisition(id: string, remarks?: string): Promise<{ success: boolean; message?: string }> {
  try {
    const vResult = validateInput(ApprovePurchaseRequisitionSchema, { id, remarks });
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const adminUser = await prisma.user.findFirst({
      where: { role: { name: "Admin" } },
    }) || await prisma.user.findFirst();

    const pr = await prisma.purchaseRequisition.update({
      where: { id: vResult.data.id },
      data: {
        status: "APPROVED",
        approvedById: adminUser?.id || null,
        approvalRemarks: vResult.data.remarks || "Approved for RFQ price quotation solicitation",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "APPROVE_PURCHASE_REQUISITION",
        entity: "PurchaseRequisition",
        entityId: pr.id,
        changes: {
          prNumber: pr.prNumber,
          newStatus: "APPROVED",
          remarks: vResult.data.remarks,
        },
      },
    });

    revalidatePath("/procurement/requisitions");
    revalidatePath("/procurement/quotations");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to approve requisition." };
  }
}

export async function rejectPurchaseRequisition(id: string, reason: string): Promise<{ success: boolean; message?: string }> {
  try {
    const vResult = validateInput(RejectPurchaseRequisitionSchema, { id, reason });
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const pr = await prisma.purchaseRequisition.update({
      where: { id: vResult.data.id },
      data: {
        status: "REJECTED",
        approvalRemarks: vResult.data.reason,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REJECT_PURCHASE_REQUISITION",
        entity: "PurchaseRequisition",
        entityId: pr.id,
        changes: {
          prNumber: pr.prNumber,
          newStatus: "REJECTED",
          reason: vResult.data.reason,
        },
      },
    });

    revalidatePath("/procurement/requisitions");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to reject requisition." };
  }
}
