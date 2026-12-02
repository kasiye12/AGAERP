"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { CreateDisposalRecordSchema, UpdateDisposalRecordSchema, validateFormData } from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch (err) {
    console.warn(`[revalidatePath] Skipped for ${path}:`, err);
  }
}

export async function getNextDisposalNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.disposalRecord.count();
  const nextSeq = String(count + 1).padStart(4, "0");
  return `DISP-${year}-ACT-${nextSeq}`;
}

export async function createDisposalRecord(formData: FormData) {
  try {
    const auth = await requireModulePermission(
      undefined,
      "MATERIALS",
      "CREATE",
      "MAT_MANAGE_ITEMS"
    );
    if (!auth.allowed) {
      return {
        success: false,
        error: auth.message || "Permission Denied: Insufficient authorization to create disposal records.",
      };
    }

    const rawData = {
      itemCategory: (formData.get("itemCategory") as any) || "CONSUMABLE_MATERIAL",
      itemName: formData.get("itemName") as string,
      serialOrPlateNo: (formData.get("serialOrPlateNo") as string) || undefined,
      materialItemId: (formData.get("materialItemId") as string) || undefined,
      fixedAssetId: (formData.get("fixedAssetId") as string) || undefined,
      equipmentId: (formData.get("equipmentId") as string) || undefined,
      vehicleId: (formData.get("vehicleId") as string) || undefined,
      storeId: (formData.get("storeId") as string) || undefined,
      projectId: (formData.get("projectId") as string) || undefined,
      quantity: formData.get("quantity") as string,
      uom: (formData.get("uom") as string) || "pcs",
      acquisitionCost: formData.get("acquisitionCost") as string,
      bookValue: formData.get("bookValue") as string,
      conditionReason: (formData.get("conditionReason") as any) || "OBSOLETE_SURPLUS",
      disposalMethod: (formData.get("disposalMethod") as any) || "PUBLIC_AUCTION_SALE",
      committeeRecommendation: formData.get("committeeRecommendation") as string,
      committeeChairperson: (formData.get("committeeChairperson") as string) || undefined,
      technicalInspector: (formData.get("technicalInspector") as string) || undefined,
      financeRepresentative: (formData.get("financeRepresentative") as string) || undefined,
      internalAuditWitness: (formData.get("internalAuditWitness") as string) || undefined,
      reservePrice: (formData.get("reservePrice") as string) || "0",
      realizedSalePrice: (formData.get("realizedSalePrice") as string) || "0",
      buyerName: (formData.get("buyerName") as string) || undefined,
      buyerTin: (formData.get("buyerTin") as string) || undefined,
      remarks: (formData.get("remarks") as string) || undefined,
    };

    const validated = CreateDisposalRecordSchema.parse(rawData);

    if (auth.userId && validated.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, validated.projectId, "MATERIAL_TRANSFERS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const disposalNo = await getNextDisposalNumber();

    const netProfitLoss =
      validated.realizedSalePrice && validated.realizedSalePrice > 0
        ? validated.realizedSalePrice - validated.bookValue
        : null;

    const securityHash = crypto
      .createHash("sha256")
      .update(`${disposalNo}:${validated.itemCategory}:${validated.bookValue}:${validated.disposalMethod}:OF/AGA/MAT/035`)
      .digest("hex");

    const record = await prisma.disposalRecord.create({
      data: {
        disposalNo,
        formCode: "MODEL MD-01",
        docRef: "OF/AGA/MAT/035",
        issueNo: "01 • 2026",
        itemCategory: validated.itemCategory,
        itemName: validated.itemName,
        serialOrPlateNo: validated.serialOrPlateNo || null,
        materialItemId: validated.materialItemId || null,
        fixedAssetId: validated.fixedAssetId || null,
        equipmentId: validated.equipmentId || null,
        vehicleId: validated.vehicleId || null,
        storeId: validated.storeId || null,
        projectId: validated.projectId || null,
        quantity: validated.quantity,
        uom: validated.uom || "pcs",
        acquisitionCost: validated.acquisitionCost,
        bookValue: validated.bookValue,
        conditionReason: validated.conditionReason,
        disposalMethod: validated.disposalMethod,
        committeeRecommendation: validated.committeeRecommendation,
        committeeChairperson: validated.committeeChairperson || "Ato Dereje Alemu (Disposal Committee Chair)",
        technicalInspector: validated.technicalInspector || "Eng. Yared Tesfaye (Chief Technical Inspector)",
        financeRepresentative: validated.financeRepresentative || "Ato Solomon Kebede (Finance Representative)",
        internalAuditWitness: validated.internalAuditWitness || "W/ro Bethlehem Girma (Internal Audit Witness)",
        boardApprovalStatus: "COMMITTEE_RECOMMENDED",
        reservePrice: validated.reservePrice || 0,
        realizedSalePrice: validated.realizedSalePrice || 0,
        buyerName: validated.buyerName || null,
        buyerTin: validated.buyerTin || null,
        netDisposalProfitLoss: netProfitLoss,
        disposalDate: new Date(),
        securityHash,
        remarks: validated.remarks || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE",
        entity: "DisposalRecord",
        entityId: record.id,
        changes: {
          disposalNo: record.disposalNo,
          itemName: record.itemName,
          itemCategory: record.itemCategory,
          bookValue: Number(record.bookValue),
        },
      },
    });

    safeRevalidate("/materials/disposal");
    safeRevalidate("/materials/inventory");
    safeRevalidate("/fixed-assets");
    return { success: true, record };
  } catch (error: any) {
    console.error("Failed to create disposal record:", error);
    return { success: false, error: error.message || "Failed to create disposal record" };
  }
}

export async function updateDisposalStatus(
  id: string,
  boardApprovalStatus: string,
  realizedSalePrice?: number,
  buyerName?: string,
  buyerTin?: string
) {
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
        error: auth.message || "Permission Denied: Insufficient authorization to update disposal records.",
      };
    }

    const record = await prisma.disposalRecord.findUnique({
      where: { id },
    });

    if (!record) {
      return { success: false, error: "Disposal record not found" };
    }

    if (auth.userId && record.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, record.projectId, "MATERIAL_TRANSFERS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    const salePrice = realizedSalePrice !== undefined ? realizedSalePrice : Number(record.realizedSalePrice || 0);
    const netProfitLoss = salePrice > 0 ? salePrice - Number(record.bookValue) : record.netDisposalProfitLoss;

    const shouldDeductStock = boardApprovalStatus === "EXECUTED_ARCHIVED" && !record.stockBalanceDeducted;

    // Transactional status update and inventory/asset retirement
    const updated = await prisma.$transaction(async (tx) => {
      const rec = await tx.disposalRecord.update({
        where: { id },
        data: {
          boardApprovalStatus,
          realizedSalePrice: salePrice > 0 ? salePrice : undefined,
          netDisposalProfitLoss: netProfitLoss,
          buyerName: buyerName || record.buyerName,
          buyerTin: buyerTin || record.buyerTin,
          executedDate: boardApprovalStatus === "EXECUTED_ARCHIVED" ? new Date() : record.executedDate,
          stockBalanceDeducted: shouldDeductStock ? true : record.stockBalanceDeducted,
        },
      });

      // Deduct inventory if consumable material with store linkage
      if (shouldDeductStock && record.materialItemId && record.storeId) {
        const inv = await tx.inventory.findUnique({
          where: {
            materialId_storeId: {
              materialId: record.materialItemId,
              storeId: record.storeId,
            },
          },
        });
        if (inv) {
          const newQty = Math.max(0, Number(inv.quantityOnHand) - Number(record.quantity));
          await tx.inventory.update({
            where: { id: inv.id },
            data: { quantityOnHand: newQty },
          });
        }
      }

      // If fixed asset, update status to RETIRED or SOLD
      if (shouldDeductStock && record.fixedAssetId) {
        await tx.fixedAsset.update({
          where: { id: record.fixedAssetId },
          data: { status: record.disposalMethod === "PUBLIC_AUCTION_SALE" ? "SOLD" : "RETIRED" },
        });
      }

      // If equipment, update equipment status to DISPOSED
      if (shouldDeductStock && record.equipmentId) {
        await tx.equipment.update({
          where: { id: record.equipmentId },
          data: { status: "DISPOSED" },
        });
      }

      return rec;
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_STATUS",
        entity: "DisposalRecord",
        entityId: id,
        changes: { boardApprovalStatus, realizedSalePrice, buyerName },
      },
    });

    safeRevalidate("/materials/disposal");
    safeRevalidate("/materials/inventory");
    safeRevalidate("/fixed-assets");
    return { success: true, updated };
  } catch (error: any) {
    console.error("Failed to update disposal status:", error);
    return { success: false, error: error.message || "Failed to update status" };
  }
}

export async function updateDisposalRecord(formData: FormData): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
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
        error: auth.message || "Permission Denied: Insufficient authorization to update disposal records.",
      };
    }

    const validation = validateFormData(UpdateDisposalRecordSchema, formData);
    if (!validation.success) {
      return { success: false, error: validation.error };
    }

    const {
      id,
      conditionReason,
      disposalMethod,
      committeeRecommendation,
      committeeChairperson,
      technicalInspector,
      financeRepresentative,
      internalAuditWitness,
      boardApprovalStatus,
      reservePrice,
      realizedSalePrice,
      buyerName,
      buyerTin,
      remarks,
    } = validation.data;

    const existing = await prisma.disposalRecord.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, error: "Disposal record not found." };
    }

    if (auth.userId && existing.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, existing.projectId, "MATERIAL_TRANSFERS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    if (existing.boardApprovalStatus === "EXECUTED_ARCHIVED") {
      return {
        success: false,
        error: "Cannot edit an executed and archived disposal certificate.",
      };
    }

    const netProfitLoss =
      realizedSalePrice && realizedSalePrice > 0
        ? realizedSalePrice - Number(existing.bookValue)
        : existing.netDisposalProfitLoss;

    await prisma.disposalRecord.update({
      where: { id },
      data: {
        conditionReason: conditionReason || existing.conditionReason,
        disposalMethod: disposalMethod || existing.disposalMethod,
        committeeRecommendation,
        committeeChairperson: committeeChairperson || existing.committeeChairperson,
        technicalInspector: technicalInspector || existing.technicalInspector,
        financeRepresentative: financeRepresentative || existing.financeRepresentative,
        internalAuditWitness: internalAuditWitness || existing.internalAuditWitness,
        boardApprovalStatus: boardApprovalStatus || existing.boardApprovalStatus,
        reservePrice: reservePrice ?? existing.reservePrice,
        realizedSalePrice: realizedSalePrice ?? existing.realizedSalePrice,
        netDisposalProfitLoss: netProfitLoss,
        buyerName: buyerName !== undefined ? buyerName : existing.buyerName,
        buyerTin: buyerTin !== undefined ? buyerTin : existing.buyerTin,
        remarks: remarks !== undefined ? remarks : existing.remarks,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_DISPOSAL_RECORD",
        entity: "DisposalRecord",
        entityId: id,
        changes: {
          disposalNo: existing.disposalNo,
          itemName: existing.itemName,
          disposalMethod: disposalMethod || existing.disposalMethod,
          boardApprovalStatus: boardApprovalStatus || existing.boardApprovalStatus,
          realizedSalePrice,
        },
      },
    });

    safeRevalidate("/materials/disposal");
    safeRevalidate("/materials/inventory");
    safeRevalidate("/fixed-assets");

    return {
      success: true,
      message: `Disposal record ${existing.disposalNo} updated successfully.`,
    };
  } catch (error: any) {
    console.error("Failed to update disposal record:", error);
    return { success: false, error: error.message || "Failed to update disposal record." };
  }
}

export async function deleteDisposalRecord(id: string) {
  try {
    const auth = await requireModulePermission(
      undefined,
      "MATERIALS",
      "DELETE",
      "MAT_MANAGE_ITEMS"
    );
    if (!auth.allowed) {
      return {
        success: false,
        error: auth.message || "Permission Denied: Insufficient authorization to delete disposal records.",
      };
    }

    const record = await prisma.disposalRecord.findUnique({
      where: { id },
    });

    if (!record) {
      return { success: false, error: "Disposal record not found" };
    }

    if (auth.userId && record.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, record.projectId, "MATERIAL_TRANSFERS");
      if (!taskAccess.allowed) {
        return { success: false, error: taskAccess.message };
      }
    }

    if (record.boardApprovalStatus === "EXECUTED_ARCHIVED" || record.stockBalanceDeducted) {
      return {
        success: false,
        error: "Cannot delete an executed/archived disposal certificate where inventory/assets have been retired.",
      };
    }

    await prisma.disposalRecord.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "DisposalRecord",
        entityId: id,
        changes: { disposalNo: record.disposalNo, itemName: record.itemName },
      },
    });

    safeRevalidate("/materials/disposal");
    safeRevalidate("/materials/inventory");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete disposal record:", error);
    return { success: false, error: error.message || "Failed to delete disposal record" };
  }
}
