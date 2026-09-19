"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createFixedAsset(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const assetCode = (formData.get("assetCode") as string)?.trim().toUpperCase();
    const name = (formData.get("name") as string)?.trim();
    const category = (formData.get("category") as string)?.trim();
    const subCategory = (formData.get("subCategory") as string)?.trim() || null;
    const purchaseValueStr = formData.get("purchaseValue") as string;
    const salvageValueStr = formData.get("salvageValue") as string;
    const usefulLifeYearsStr = formData.get("usefulLifeYears") as string;
    const purchaseDateStr = formData.get("purchaseDate") as string;
    const serviceStartStr = formData.get("serviceStart") as string;
    const depreciationRateStr = formData.get("depreciationRate") as string;
    const location = (formData.get("location") as string)?.trim() || null;
    const custodian = (formData.get("custodian") as string)?.trim() || null;
    const ownershipType = (formData.get("ownershipType") as string) || "TNT";

    if (!assetCode || !name || !category || !purchaseValueStr || !purchaseDateStr || !depreciationRateStr) {
      return { success: false, message: "Please fill in all mandatory fixed asset fields." };
    }

    const purchaseValue = parseFloat(purchaseValueStr);
    const salvageValue = salvageValueStr ? parseFloat(salvageValueStr) : 0;
    const usefulLifeYears = usefulLifeYearsStr ? parseInt(usefulLifeYearsStr, 10) : null;
    const purchaseDate = new Date(purchaseDateStr);
    const serviceStart = serviceStartStr ? new Date(serviceStartStr) : purchaseDate;
    const depreciationRate = parseFloat(depreciationRateStr);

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
        ownershipType,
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
    const assetId = formData.get("assetId") as string;
    const status = formData.get("status") as string;
    const location = (formData.get("location") as string)?.trim() || undefined;
    const custodian = (formData.get("custodian") as string)?.trim() || undefined;

    if (!assetId || !status) {
      return { success: false, message: "Missing asset ID or status." };
    }

    const asset = await prisma.fixedAsset.update({
      where: { id: assetId },
      data: {
        status,
        ...(location !== undefined ? { location } : {}),
        ...(custodian !== undefined ? { custodian } : {}),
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
