"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function submitMultiItemRequest(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const session = await getServerSession(authOptions);
    let requestorId = (session?.user as any)?.id;

    // Fallback if not authenticated: grab first active user or admin
    if (!requestorId) {
      const defaultUser = await prisma.user.findFirst();
      if (defaultUser) requestorId = defaultUser.id;
      else return { success: false, message: "No authorized user found." };
    }

    const projectId = (formData.get("projectId") as string) || null;
    const requestType = (formData.get("requestType") as string) || "GENERAL";
    const chassisNo = (formData.get("chassisNo") as string) || null;
    const modelNo = (formData.get("modelNo") as string) || null;
    const plateNumber = (formData.get("plateNumber") as string) || null;
    const currentSmuStr = formData.get("currentSmu") as string;
    const currentSmu = currentSmuStr ? parseFloat(currentSmuStr) : null;
    const purposeDescription = (formData.get("purposeDescription") as string) || null;
    const itemsJson = formData.get("items") as string;

    if (!itemsJson) {
      return { success: false, message: "At least one material item is required." };
    }

    const items: { materialId: string; quantity: number }[] = JSON.parse(itemsJson);
    if (!Array.isArray(items) || items.length === 0) {
      return { success: false, message: "Invalid materials list." };
    }

    const prefix = requestType === "MR_EQ" ? "MREQ" : "REQ";
    const requestNo = `${prefix}-${Date.now().toString().slice(-6)}`;

    const req = await prisma.materialRequest.create({
      data: {
        requestNo,
        status: "PENDING_PM",
        requestType,
        chassisNo,
        modelNo,
        plateNumber,
        currentSmu,
        purposeDescription,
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

    revalidatePath("/materials/requests");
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
    const session = await getServerSession(authOptions);
    let approverId = (session?.user as any)?.id;

    if (!approverId) {
      const defaultUser = await prisma.user.findFirst();
      if (defaultUser) approverId = defaultUser.id;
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
    const requestId = formData.get("requestId") as string;
    const storeId = formData.get("storeId") as string;
    const remarks = (formData.get("remarks") as string)?.trim() || "Issued per approved requisition";

    if (!requestId || !storeId) {
      return { success: false, message: "Missing request ID or issuing store." };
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
