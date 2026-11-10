"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { startWorkflowForEntity, executeWorkflowAction } from "@/lib/workflowEngine";
import {
  validateFormData,
  validateInput,
  CreatePurchaseRequisitionSchema,
  UpdatePurchaseRequisitionSchema,
  ApprovePurchaseRequisitionSchema,
  RejectPurchaseRequisitionSchema,
} from "@/lib/validation";

export async function createPurchaseRequisition(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "CREATE", "PRC_MANAGE_REQUISITIONS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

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

    // Assign requestor: prefer active authenticated user ID, fall back to default user
    let requestorId = auth.userId;
    if (!requestorId) {
      const defaultUser = await prisma.user.findFirst();
      if (!defaultUser) {
        return { success: false, message: "No registered user found to assign requestor." };
      }
      requestorId = defaultUser.id;
    }

    // Enforce project-specific task permission check
    if (projectId) {
      const accessCheck = await requireProjectTaskAccess(
        requestorId,
        projectId,
        "PURCHASE_REQUESTS"
      );
      if (!accessCheck.allowed) {
        return {
          success: false,
          message:
            accessCheck.message ||
            "Access Restricted: You are not authorized to create Purchase Requisitions for this project.",
        };
      }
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
          requestedById: requestorId,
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

    const estTotal = pr.items.reduce(
      (sum, it) => sum + Number(it.estimatedTotalPrice || 0),
      0
    );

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

    await startWorkflowForEntity({
      entityType: "PurchaseRequisition",
      entityId: pr.id,
      entityRef: pr.prNumber,
      entityTitle: `${pr.prNumber} - ${pr.purpose || pr.department}`,
      amount: estTotal,
      projectId: pr.projectId,
      projectName: pr.project?.name || null,
      department: pr.department,
      documentCategory: pr.urgency || "NORMAL",
      urgency: pr.urgency,
      submittedById: requestorId,
      submittedByName: auth.username,
    });

    revalidatePath("/procurement/requisitions");
    revalidatePath("/materials/requests");
    revalidatePath("/procurement");
    revalidatePath("/approvals");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create purchase requisition." };
  }
}

export async function updatePurchaseRequisition(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "UPDATE", "PRC_MANAGE_REQUISITIONS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(UpdatePurchaseRequisitionSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { id, projectId, department, purpose, urgency, requiredDate: requiredDateStr, itemsJson } = vResult.data;

    const existingPR = await prisma.purchaseRequisition.findUnique({
      where: { id },
      include: {
        quotations: { select: { id: true } },
        purchaseOrders: { select: { id: true } },
      },
    });

    if (!existingPR) {
      return { success: false, message: "Purchase Requisition not found." };
    }

    const isAdmin =
      auth.roleName?.toLowerCase().includes("administrator") ||
      auth.roleName?.toLowerCase().includes("director");

    if (!isAdmin && (existingPR.quotations.length > 0 || existingPR.purchaseOrders.length > 0)) {
      return {
        success: false,
        message: `Cannot edit Purchase Requisition ${existingPR.prNumber} because it already has linked quotations or purchase orders. Only administrators may modify active tenders.`,
      };
    }

    let parsedItems: Array<{
      materialId: string;
      quantityRequested: number;
      estimatedUnitPrice?: number;
      specifications?: string;
    }> | null = null;

    if (itemsJson) {
      try {
        const items = JSON.parse(itemsJson);
        if (Array.isArray(items) && items.length > 0) {
          parsedItems = items.filter((it) => it.quantityRequested > 0 && it.materialId);
        }
      } catch {
        return { success: false, message: "Invalid JSON format for line items." };
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.purchaseRequisition.update({
        where: { id },
        data: {
          projectId: projectId || null,
          department: department || undefined,
          purpose: purpose || null,
          urgency: urgency || undefined,
          requiredDate: requiredDateStr ? new Date(requiredDateStr) : null,
        },
      });

      if (parsedItems && parsedItems.length > 0) {
        await tx.purchaseRequisitionItem.deleteMany({
          where: { requisitionId: id },
        });

        await tx.purchaseRequisitionItem.createMany({
          data: parsedItems.map((item) => ({
            requisitionId: id,
            materialId: item.materialId,
            quantityRequested: item.quantityRequested,
            estimatedUnitPrice: item.estimatedUnitPrice || 0,
            estimatedTotalPrice: (item.quantityRequested || 0) * (item.estimatedUnitPrice || 0),
            specifications: item.specifications || null,
          })),
        });
      }
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PURCHASE_REQUISITION",
        entity: "PurchaseRequisition",
        entityId: id,
        changes: {
          prNumber: existingPR.prNumber,
          department,
          urgency,
          itemsUpdated: Boolean(parsedItems),
        },
      },
    });

    revalidatePath("/procurement/requisitions");
    revalidatePath("/materials/requests");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update purchase requisition." };
  }
}

export async function deletePurchaseRequisition(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "DELETE", "PRC_MANAGE_REQUISITIONS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id) {
      return { success: false, message: "Valid Purchase Requisition ID is required." };
    }

    const pr = await prisma.purchaseRequisition.findUnique({
      where: { id },
      include: {
        quotations: { select: { id: true, quotationNo: true } },
        purchaseOrders: { select: { id: true, poNumber: true } },
      },
    });

    if (!pr) {
      return { success: false, message: "Purchase Requisition not found." };
    }

    if (pr.quotations.length > 0 || pr.purchaseOrders.length > 0) {
      return {
        success: false,
        message: `Cannot delete Requisition ${pr.prNumber} because it is linked to active quotations (${pr.quotations.length}) or purchase orders (${pr.purchaseOrders.length}). Please cancel or delete the downstream documents first.`,
      };
    }

    const isAdmin =
      auth.roleName?.toLowerCase().includes("administrator") ||
      auth.roleName?.toLowerCase().includes("director");

    if (pr.status === "APPROVED" && !isAdmin) {
      return {
        success: false,
        message: `Requisition ${pr.prNumber} is already APPROVED. Only an executive administrator may delete authorized requisitions.`,
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.purchaseRequisitionItem.deleteMany({
        where: { requisitionId: id },
      });
      await tx.purchaseRequisition.delete({
        where: { id },
      });
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PURCHASE_REQUISITION",
        entity: "PurchaseRequisition",
        entityId: id,
        changes: {
          prNumber: pr.prNumber,
          status: pr.status,
          department: pr.department,
        },
      },
    });

    revalidatePath("/procurement/requisitions");
    revalidatePath("/materials/requests");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete purchase requisition." };
  }
}

export async function approvePurchaseRequisition(id: string, remarks?: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "APPROVE", "PRC_APPROVE_REQUISITIONS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateInput(ApprovePurchaseRequisitionSchema, { id, remarks });
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const approverId = auth.userId || (await prisma.user.findFirst())?.id || null;

    const wfRes = await executeWorkflowAction({
      entityType: "PurchaseRequisition",
      entityId: vResult.data.id,
      action: "APPROVE",
      comments: vResult.data.remarks || "Approved for RFQ price quotation solicitation",
    });
    if (!wfRes.success) {
      return { success: false, message: wfRes.message };
    }

    const pr = await prisma.purchaseRequisition.findUnique({
      where: { id: vResult.data.id },
    });
    if (pr && pr.status === "APPROVED") {
      await prisma.purchaseRequisition.update({
        where: { id: pr.id },
        data: { approvedById: approverId },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "APPROVE_PURCHASE_REQUISITION",
        entity: "PurchaseRequisition",
        entityId: vResult.data.id,
        changes: {
          prNumber: pr?.prNumber,
          newStatus: pr?.status,
          remarks: vResult.data.remarks,
        },
      },
    });

    revalidatePath("/procurement/requisitions");
    revalidatePath("/procurement/quotations");
    revalidatePath("/procurement");
    revalidatePath("/approvals");
    return { success: true, message: wfRes.message };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to approve requisition." };
  }
}

export async function rejectPurchaseRequisition(id: string, reason: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "APPROVE", "PRC_APPROVE_REQUISITIONS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateInput(RejectPurchaseRequisitionSchema, { id, reason });
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const wfRes = await executeWorkflowAction({
      entityType: "PurchaseRequisition",
      entityId: vResult.data.id,
      action: "REJECT",
      comments: vResult.data.reason,
    });
    if (!wfRes.success) {
      return { success: false, message: wfRes.message };
    }

    const pr = await prisma.purchaseRequisition.findUnique({
      where: { id: vResult.data.id },
    });

    await prisma.auditLog.create({
      data: {
        action: "REJECT_PURCHASE_REQUISITION",
        entity: "PurchaseRequisition",
        entityId: vResult.data.id,
        changes: {
          prNumber: pr?.prNumber,
          newStatus: "REJECTED",
          reason: vResult.data.reason,
        },
      },
    });

    revalidatePath("/procurement/requisitions");
    revalidatePath("/procurement");
    revalidatePath("/approvals");
    return { success: true, message: wfRes.message };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to reject requisition." };
  }
}
