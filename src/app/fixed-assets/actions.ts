"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  CreateFixedAssetSchema,
  UpdateAssetStatusSchema,
} from "@/lib/validation";

export async function createFixedAsset(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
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
        },
      },
    });

    revalidatePath("/fixed-assets");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to register fixed asset." };
  }
}

export async function updateAssetStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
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
        },
      },
    });

    revalidatePath("/fixed-assets");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update asset status." };
  }
}
