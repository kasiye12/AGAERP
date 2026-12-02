"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import { startWorkflowForEntity, executeWorkflowAction } from "@/lib/workflowEngine";
import {
  validateFormData,
  SubmitMaterialRequestSchema,
  UpdateMaterialRequestSchema,
} from "@/lib/validation";

export async function submitMultiItemRequest(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "MATERIALS", "CREATE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to submit material requisitions." };
    }

    const session = await getServerSession(authOptions);
    let requestorId = (session?.user as any)?.id;

    // Fallback if not authenticated: grab first active user or admin
    if (!requestorId) {
      const defaultUser = await prisma.user.findFirst();
      if (defaultUser) requestorId = defaultUser.id;
      else return { success: false, message: "No authorized user found." };
    }

    const validation = validateFormData(SubmitMaterialRequestSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      projectId,
      requestType,
      chassisNo,
      modelNo,
      plateNumber,
      currentSmu,
      purposeDescription,
      items,
    } = validation.data;

    // Enforce project-specific task permission check
    if (projectId && projectId !== "NONE") {
      const accessCheck = await requireProjectTaskAccess(
        requestorId,
        projectId,
        "MATERIAL_REQUESTS"
      );
      if (!accessCheck.allowed) {
        return {
          success: false,
          message:
            accessCheck.message ||
            "Access Restricted: You are not authorized to create Material Requests for this project.",
        };
      }
    }

    const prefix = requestType === "MR_EQ" ? "MREQ" : "REQ";
    const requestNo = `${prefix}-${Date.now().toString().slice(-6)}`;

    const req = await prisma.materialRequest.create({
      data: {
        requestNo,
        status: "PENDING_PM",
        requestType,
        chassisNo: chassisNo || null,
        modelNo: modelNo || null,
        plateNumber: plateNumber || null,
        currentSmu: currentSmu ?? null,
        purposeDescription: purposeDescription || null,
        projectId: projectId && projectId !== "NONE" ? projectId : null,
        requestorId,
        items: {
          create: items.map((item) => ({
            materialId: item.materialId,
            quantity: item.quantity,
          })),
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_MATERIAL_REQUEST",
        entity: "MaterialRequest",
        entityId: req.id,
        changes: {
          requestNo,
          requestType,
          itemCount: items.length,
          projectId,
          chassisNo,
          modelNo,
          plateNumber,
        },
      },
    });

    await startWorkflowForEntity({
      entityType: "MaterialRequest",
      entityId: req.id,
      entityRef: req.requestNo,
      entityTitle: `${req.requestNo} (${req.requestType || "GENERAL"})`,
      projectId: req.projectId,
      department: auth.roleName,
      documentCategory: req.requestType || "GENERAL",
      submittedById: requestorId,
      submittedByName: auth.username,
    });

    revalidatePath("/materials/requests");
    revalidatePath("/materials/inventory");
    revalidatePath("/approvals");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create material requisition." };
  }
}

export async function updateRequestStatus(
  requestId: string,
  newStatus: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "MATERIALS", "APPROVE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to update requisition status." };
    }

    if (!requestId || typeof requestId !== "string") {
      return { success: false, message: "Valid Request ID is required." };
    }
    const allowedStatuses = ["PENDING_PM", "PENDING_PROCUREMENT", "APPROVED", "REJECTED", "ISSUED", "CANCELLED"];
    if (!allowedStatuses.includes(newStatus)) {
      return { success: false, message: `Invalid status: must be one of ${allowedStatuses.join(", ")}.` };
    }

    const session = await getServerSession(authOptions);
    let approverId = (session?.user as any)?.id;

    if (!approverId) {
      const defaultUser = await prisma.user.findFirst();
      if (defaultUser) approverId = defaultUser.id;
    }

    if (newStatus === "APPROVED" || newStatus === "REJECTED" || newStatus === "CANCELLED") {
      const wfAction = newStatus === "APPROVED" ? "APPROVE" : newStatus === "REJECTED" ? "REJECT" : "CANCEL";
      const wfRes = await executeWorkflowAction({
        entityType: "MaterialRequest",
        entityId: requestId,
        action: wfAction,
        comments: `Material Request ${wfAction} from Requisition Desk`,
      });
      if (!wfRes.success) {
        return { success: false, message: wfRes.message };
      }
      revalidatePath("/materials/requests");
      revalidatePath("/approvals");
      return { success: true, message: wfRes.message };
    }

    const req = await prisma.materialRequest.update({
      where: { id: requestId },
      data: {
        status: newStatus,
        approverId,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_REQUEST_STATUS",
        entity: "MaterialRequest",
        entityId: req.id,
        changes: { status: newStatus },
      },
    });

    revalidatePath("/materials/requests");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update request status." };
  }
}

export async function issueStoreVoucher(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "MATERIALS", "WRITE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to issue store materials." };
    }

    const requestId = (formData.get("requestId") as string)?.trim();
    const storeId = (formData.get("storeId") as string)?.trim();
    const remarks = (formData.get("remarks") as string)?.trim() || "Issued per approved requisition";

    if (!requestId || !storeId) {
      return { success: false, message: "Request ID and issuing store are required." };
    }

    const request = await prisma.materialRequest.findUnique({
      where: { id: requestId },
      include: {
        items: {
          include: { material: true },
        },
      },
    });

    if (!request) {
      return { success: false, message: "Material requisition not found." };
    }

    const session = await getServerSession(authOptions);
    let issuedById = (session?.user as any)?.id;
    if (!issuedById) {
      const defaultUser = await prisma.user.findFirst();
      if (defaultUser) issuedById = defaultUser.id;
    }

    const voucherNo = `SIV-${Date.now().toString().slice(-6)}`;

    // Database transaction: decrement stock, record inventory transactions, update status to ISSUED
    await prisma.$transaction(async (tx) => {
      for (const item of request.items) {
        // 1. Decrement inventory
        await tx.inventory.upsert({
          where: {
            materialId_storeId: {
              materialId: item.materialId,
              storeId,
            },
          },
          update: {
            quantityOnHand: {
              decrement: item.quantity,
            },
          },
          create: {
            materialId: item.materialId,
            storeId,
            quantityOnHand: -Number(item.quantity),
          },
        });

        // 2. Create InventoryTransaction record
        await tx.inventoryTransaction.create({
          data: {
            voucherType: "SIV",
            voucherNo: `${voucherNo}-${item.material.code}`,
            quantity: item.quantity,
            materialId: item.materialId,
            projectId: request.projectId,
            remarks: `${remarks} (Requisition: ${request.requestNo})`,
            status: "APPROVED",
            issuedById,
          },
        });
      }

      // 3. Update Request Status to ISSUED
      await tx.materialRequest.update({
        where: { id: requestId },
        data: { status: "ISSUED" },
      });
    });

    await prisma.auditLog.create({
      data: {
        action: "ISSUE_STORE_VOUCHER_SIV",
        entity: "MaterialRequest",
        entityId: request.id,
        changes: {
          voucherNo,
          storeId,
          requestNo: request.requestNo,
          itemCount: request.items.length,
        },
      },
    });

    revalidatePath("/materials/requests");
    revalidatePath("/materials/inventory");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to issue Store Issue Voucher." };
  }
}

export async function receiveStoreGoods(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "MATERIALS", "WRITE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to log Goods Receiving Notes." };
    }

    const storeId = formData.get("storeId") as string;
    const materialId = formData.get("materialId") as string;
    const quantityStr = formData.get("quantity") as string;
    const projectId = (formData.get("projectId") as string) || null;
    const supplierName = (formData.get("supplierName") as string)?.trim();
    const waybillRef = (formData.get("waybillRef") as string)?.trim();

    if (!storeId || !materialId || !quantityStr) {
      return { success: false, message: "Missing required goods receipt parameters." };
    }

    const quantity = parseFloat(quantityStr);
    if (quantity <= 0) {
      return { success: false, message: "Quantity must be greater than zero." };
    }

    const session = await getServerSession(authOptions);
    let issuedById = (session?.user as any)?.id;
    if (!issuedById) {
      const defaultUser = await prisma.user.findFirst();
      if (defaultUser) issuedById = defaultUser.id;
    }

    const voucherNo = `GRN-${Date.now().toString().slice(-6)}`;
    const remarks = `Goods Received Note (Supplier: ${supplierName || "Direct Site Purchase"}, Waybill: ${waybillRef || "N/A"})`;

    await prisma.$transaction(async (tx) => {
      // 1. Increment inventory balance
      await tx.inventory.upsert({
        where: {
          materialId_storeId: {
            materialId,
            storeId,
          },
        },
        update: {
          quantityOnHand: {
            increment: quantity,
          },
        },
        create: {
          materialId,
          storeId,
          quantityOnHand: quantity,
          reorderLevel: 50,
        },
      });

      // 2. Create InventoryTransaction record
      await tx.inventoryTransaction.create({
        data: {
          voucherType: "SRV", // Store Receiving Voucher (GRN)
          voucherNo,
          quantity,
          materialId,
          projectId: projectId && projectId !== "NONE" ? projectId : null,
          remarks,
          status: "APPROVED",
          issuedById,
        },
      });
    });

    await prisma.auditLog.create({
      data: {
        action: "RECEIVE_STORE_GOODS_GRN",
        entity: "InventoryTransaction",
        entityId: voucherNo,
        changes: {
          voucherNo,
          storeId,
          materialId,
          quantity,
          supplierName,
        },
      },
    });

    revalidatePath("/materials/requests");
    revalidatePath("/materials/inventory");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to log Goods Receiving Note." };
  }
}

export async function deleteMaterialRequest(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "MATERIALS", "DELETE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to delete material requisitions." };
    }

    if (!id || typeof id !== "string") {
      return { success: false, message: "Valid Request ID is required." };
    }

    const request = await prisma.materialRequest.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!request) {
      return { success: false, message: "Material requisition not found." };
    }

    if (request.status === "ISSUED") {
      return {
        success: false,
        message: "Cannot delete requisition: Store Issue Voucher (SIV) has already been authorized and inventory deducted.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.materialRequestItem.deleteMany({ where: { requestId: id } });
      await tx.materialRequest.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          action: "DELETE_MATERIAL_REQUEST",
          entity: "MaterialRequest",
          entityId: id,
          changes: {
            requestNo: request.requestNo,
            requestType: request.requestType,
            status: request.status,
          },
        },
      });
    });

    revalidatePath("/materials/requests");
    return { success: true, message: `Requisition ${request.requestNo} deleted successfully.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete material requisition." };
  }
}

export async function updateMaterialRequest(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(
      undefined,
      "MATERIALS",
      "UPDATE",
      "MAT_MANAGE_ITEMS"
    );
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission Denied: Insufficient authorization to update material requisition.",
      };
    }

    const validation = validateFormData(UpdateMaterialRequestSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      id,
      projectId,
      requestType,
      chassisNo,
      modelNo,
      plateNumber,
      currentSmu,
      purposeDescription,
      status,
    } = validation.data;

    const existing = await prisma.materialRequest.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Material requisition not found." };
    }

    if (existing.status === "ISSUED" && status !== "ISSUED") {
      return {
        success: false,
        message: "Cannot modify status of a requisition whose Store Issue Voucher (SIV) has already been dispatched.",
      };
    }

    await prisma.materialRequest.update({
      where: { id },
      data: {
        projectId: projectId && projectId !== "NONE" ? projectId : null,
        requestType,
        chassisNo: chassisNo || null,
        modelNo: modelNo || null,
        plateNumber: plateNumber || null,
        currentSmu: currentSmu ?? null,
        purposeDescription: purposeDescription || null,
        status: status || existing.status,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_MATERIAL_REQUEST",
        entity: "MaterialRequest",
        entityId: id,
        changes: {
          requestNo: existing.requestNo,
          requestType,
          status,
          projectId,
        },
      },
    });

    revalidatePath("/materials/requests");
    return { success: true, message: `Requisition ${existing.requestNo} updated successfully.` };
  } catch (error: any) {
    console.error("Error updating material request:", error);
    return { success: false, message: error?.message || "Failed to update material requisition." };
  }
}

