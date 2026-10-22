"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  CreateFixedAssetSchema,
  UpdateAssetStatusSchema,
  UpdateFixedAssetSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";

export async function createFixedAsset(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "CREATE", "FIN_MANAGE_ASSETS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to register fixed asset." };
    }

    const validation = validateFormData(CreateFixedAssetSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      assetCode,
      name,
      category,
      subCategory,
      purchaseValue,
      salvageValue = 0,
      usefulLifeYears,
      purchaseDate: purchaseDateStr,
      serviceStart: serviceStartStr,
      depreciationRate,
      location,
      custodian,
      ownershipType = "TNT",
    } = validation.data;

    const purchaseDate = new Date(purchaseDateStr);
    const serviceStart = serviceStartStr ? new Date(serviceStartStr) : purchaseDate;

    const asset = await prisma.fixedAsset.create({
      data: {
        assetCode,
        name,
        category,
        subCategory,
        purchaseValue,
        salvageValue,
        usefulLifeYears,
        purchaseDate,
        serviceStart,
        depreciationRate,
        location,
        custodian,
        ownershipType: ownershipType || "TNT",
        status: "IN_USE",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_FIXED_ASSET",
        entity: "FixedAsset",
        entityId: asset.id,
        changes: {
          assetCode,
          name,
          purchaseValue,
          depreciationRate,
          category,
          author: auth.username || "System",
        },
      },
    });

    revalidatePath("/fixed-assets");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to register fixed asset." };
  }
}

export async function updateFixedAsset(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE", "FIN_MANAGE_ASSETS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to update fixed asset." };
    }

    const validation = validateFormData(UpdateFixedAssetSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      assetId,
      name,
      category,
      subCategory,
      purchaseValue,
      salvageValue = 0,
      usefulLifeYears,
      purchaseDate: purchaseDateStr,
      serviceStart: serviceStartStr,
      depreciationRate,
      location,
      custodian,
      ownershipType = "TNT",
      status,
    } = validation.data;

    const existing = await prisma.fixedAsset.findUnique({
      where: { id: assetId },
    });

    if (!existing) {
      return { success: false, message: "Fixed asset not found." };
    }

    const purchaseDate = new Date(purchaseDateStr);
    const serviceStart = serviceStartStr ? new Date(serviceStartStr) : purchaseDate;

    const updated = await prisma.fixedAsset.update({
      where: { id: assetId },
      data: {
        name,
        category,
        subCategory: subCategory !== undefined ? subCategory : existing.subCategory,
        purchaseValue,
        salvageValue,
        usefulLifeYears,
        purchaseDate,
        serviceStart,
        depreciationRate,
        location: location !== undefined ? location : existing.location,
        custodian: custodian !== undefined ? custodian : existing.custodian,
        ownershipType: ownershipType || existing.ownershipType,
        ...(status ? { status } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_FIXED_ASSET",
        entity: "FixedAsset",
        entityId: updated.id,
        changes: {
          assetCode: updated.assetCode,
          previous: {
            name: existing.name,
            purchaseValue: Number(existing.purchaseValue),
            category: existing.category,
            status: existing.status,
          },
          updated: {
            name,
            purchaseValue,
            category,
            status: status || existing.status,
          },
          modifiedBy: auth.username || "System",
        },
      },
    });

    revalidatePath("/fixed-assets");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update fixed asset." };
  }
}

export async function updateAssetStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE", "FIN_MANAGE_ASSETS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to update asset status." };
    }

    const validation = validateFormData(UpdateAssetStatusSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const { assetId, status, location, custodian } = validation.data;

    const asset = await prisma.fixedAsset.update({
      where: { id: assetId },
      data: {
        status,
        ...(location !== null ? { location } : {}),
        ...(custodian !== null ? { custodian } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_FIXED_ASSET_STATUS",
        entity: "FixedAsset",
        entityId: asset.id,
        changes: {
          assetCode: asset.assetCode,
          status,
          location,
          custodian,
          modifiedBy: auth.username || "System",
        },
      },
    });

    revalidatePath("/fixed-assets");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update asset status." };
  }
}

export async function deleteFixedAsset(assetId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE", "FIN_MANAGE_ASSETS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to delete fixed asset." };
    }

    if (!assetId || typeof assetId !== "string") {
      return { success: false, message: "Valid Asset ID is required." };
    }

    const asset = await prisma.fixedAsset.findUnique({
      where: { id: assetId },
      include: {
        disposalRecords: true,
        equipment: true,
      },
    });

    if (!asset) {
      return { success: false, message: "Fixed asset not found." };
    }

    // Safeguard 1: Active statutory disposal records
    if (asset.disposalRecords && asset.disposalRecords.length > 0) {
      return {
        success: false,
        message: `Cannot delete asset '${asset.assetCode}': ${asset.disposalRecords.length} statutory disposal records are permanently archived under FDRE Proclamation No. 979/2016.`,
      };
    }

    // Safeguard 2: Linked active equipment
    if (asset.equipmentId && asset.equipment) {
      return {
        success: false,
        message: `Cannot delete asset '${asset.assetCode}': Asset is tied to operational equipment '${asset.equipment.name}' (${asset.equipment.plateNumber || asset.equipment.equipmentCode || "Plant Unit"}). De-link equipment before deleting.`,
      };
    }

    // Safeguard 3: Sold status protection
    if (asset.status === "SOLD") {
      return {
        success: false,
        message: `Cannot delete asset '${asset.assetCode}': Sold and disposed assets must remain in the general ledger asset history for statutory financial audit.`,
      };
    }

    await prisma.fixedAsset.delete({
      where: { id: assetId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_FIXED_ASSET",
        entity: "FixedAsset",
        entityId: assetId,
        changes: {
          assetCode: asset.assetCode,
          name: asset.name,
          category: asset.category,
          purchaseValue: Number(asset.purchaseValue),
          deletedBy: auth.username || "System",
        },
      },
    });

    revalidatePath("/fixed-assets");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete fixed asset." };
  }
}
