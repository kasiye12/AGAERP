"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

export async function createMaterialItem(
  formData: FormData
): Promise<{ success: boolean; message?: string; materialId?: string }> {
  try {
    const code = (formData.get("code") as string)?.trim().toUpperCase();
    const name = (formData.get("name") as string)?.trim();
    const category = (formData.get("category") as string)?.trim() || "Construction";
    const uom = (formData.get("uom") as string)?.trim() || "Piece";
    const unitCostStr = formData.get("unitCost") as string;
    const storeId = (formData.get("storeId") as string)?.trim() || null;
    const initialQtyStr = formData.get("initialQuantity") as string;
    const reorderLevelStr = formData.get("reorderLevel") as string;

    if (!code || !name) {
      return { success: false, message: "Material Code and Name are mandatory." };
    }

    const existing = await prisma.materialItem.findUnique({
      where: { code },
    });

    if (existing) {
      return {
        success: false,
        message: `A material with code "${code}" already exists (${existing.name}).`,
      };
    }

    const unitCost = parseFloat(unitCostStr) || 0;
    const initialQty = parseFloat(initialQtyStr) || 0;
    const reorderLevel = parseFloat(reorderLevelStr) || 0;

    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.materialItem.create({
        data: {
          code,
          name,
          category,
          uom,
          unitCost,
        },
      });

      if (storeId && (initialQty > 0 || reorderLevel > 0)) {
        await tx.inventory.create({
          data: {
            materialId: item.id,
            storeId,
            quantityOnHand: initialQty,
            reorderLevel,
          },
        });

        if (initialQty > 0) {
          const count = await tx.inventoryTransaction.count();
          await tx.inventoryTransaction.create({
            data: {
              materialId: item.id,
              storeId,
              quantity: initialQty,
              unitPrice: unitCost,
              voucherType: "SRV",
              voucherNo: `SRV-INIT-${item.code}-${String(count + 1).padStart(4, "0")}`,
              remarks: "Initial inventory catalog onboarding balance",
              status: "APPROVED",
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          action: "CREATE_MATERIAL_ITEM",
          entity: "MaterialItem",
          entityId: item.id,
          changes: {
            code,
            name,
            category,
            uom,
            unitCost,
            initialQty,
            storeId,
          },
        },
      });

      return item;
    });

    safeRevalidate("/materials");
    safeRevalidate("/materials/inventory");
    return { success: true, materialId: result.id };
  } catch (error: any) {
    console.error("Failed to create material item:", error);
    return { success: false, message: error?.message || "Failed to create material" };
  }
}

export async function updateMaterialItem(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const id = formData.get("id") as string;
    const code = (formData.get("code") as string)?.trim().toUpperCase();
    const name = (formData.get("name") as string)?.trim();
    const category = (formData.get("category") as string)?.trim() || "Construction";
    const uom = (formData.get("uom") as string)?.trim() || "Piece";
    const unitCostStr = formData.get("unitCost") as string;

    if (!id || !code || !name) {
      return { success: false, message: "Required fields cannot be empty." };
    }

    const existing = await prisma.materialItem.findUnique({
      where: { code },
    });

    if (existing && existing.id !== id) {
      return {
        success: false,
        message: `Material code "${code}" is already used by another catalog item.`,
      };
    }

    const unitCost = parseFloat(unitCostStr) || 0;

    const item = await prisma.materialItem.update({
      where: { id },
      data: {
        code,
        name,
        category,
        uom,
        unitCost,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_MATERIAL_ITEM",
        entity: "MaterialItem",
        entityId: item.id,
        changes: {
          code,
          name,
          category,
          uom,
          unitCost,
        },
      },
    });

    safeRevalidate("/materials");
    safeRevalidate("/materials/inventory");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to update material item:", error);
    return { success: false, message: error?.message || "Failed to update material" };
  }
}

export async function deleteMaterialItem(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    // Check if referenced in purchase order lines or requests
    const [poCount, reqCount] = await Promise.all([
      prisma.purchaseOrderLine.count({ where: { materialId: id } }),
      prisma.materialRequestItem.count({ where: { materialId: id } }),
    ]);

    if (poCount > 0 || reqCount > 0) {
      return {
        success: false,
        message: `Cannot delete material: Referenced by ${poCount} Purchase Order lines and ${reqCount} Material Requisitions.`,
      };
    }

    await prisma.$transaction(async (tx) => {
      // Delete inventory transactions and inventory balance
      await tx.inventoryTransaction.deleteMany({ where: { materialId: id } });
      await tx.inventory.deleteMany({ where: { materialId: id } });
      const item = await tx.materialItem.delete({ where: { id } });

      await tx.auditLog.create({
        data: {
          action: "DELETE_MATERIAL_ITEM",
          entity: "MaterialItem",
          entityId: id,
          changes: {
            code: item.code,
            name: item.name,
            deleted: true,
          },
        },
      });
    });

    safeRevalidate("/materials");
    safeRevalidate("/materials/inventory");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete material item:", error);
    return { success: false, message: error?.message || "Failed to delete material" };
  }
}
