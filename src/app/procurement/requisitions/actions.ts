"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createPurchaseRequisition(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const materialRequestId = (formData.get("materialRequestId") as string)?.trim() || null;
    const projectId = (formData.get("projectId") as string)?.trim() || null;
    const department = (formData.get("department") as string) || "SITE_OPERATIONS";
    const purpose = (formData.get("purpose") as string)?.trim() || null;
    const urgency = (formData.get("urgency") as string) || "NORMAL";
    const requiredDateStr = formData.get("requiredDate") as string;
    const itemsJson = formData.get("itemsJson") as string;

    if (!itemsJson) {
      return { success: false, message: "Please specify at least one material requisition line item." };
    }

    const items: Array<{
      materialId: string;
      quantityRequested: number;
      estimatedUnitPrice?: number;
      specifications?: string;
    }> = JSON.parse(itemsJson);

    if (!items || items.length === 0) {
      return { success: false, message: "At least one line item is required." };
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
          department,
          purpose,
          urgency,
          requiredDate: requiredDateStr ? new Date(requiredDateStr) : null,
          status: "PENDING_APPROVAL",
          items: {
            create: items.map((item) => ({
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
          itemsCount: items.length,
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
    const adminUser = await prisma.user.findFirst({
      where: { role: { name: "Admin" } },
    }) || await prisma.user.findFirst();

    const pr = await prisma.purchaseRequisition.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedById: adminUser?.id || null,
        approvalRemarks: remarks || "Approved for RFQ price quotation solicitation",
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
          remarks,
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
    const pr = await prisma.purchaseRequisition.update({
      where: { id },
      data: {
        status: "REJECTED",
        approvalRemarks: reason,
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
          reason,
        },
      },
    });

    revalidatePath("/procurement/requisitions");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to reject requisition." };
  }
}
