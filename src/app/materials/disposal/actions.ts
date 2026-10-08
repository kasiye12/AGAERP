"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { CreateDisposalRecordSchema } from "@/lib/validation";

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
    const disposalNo = await getNextDisposalNumber();

    const netProfitLoss =
      validated.realizedSalePrice && validated.realizedSalePrice > 0
        ? validated.realizedSalePrice - validated.bookValue
        : null;

    const securityHash = crypto
      .createHash("sha256")
      .update(`${disposalNo}:${validated.itemCategory}:${validated.bookValue}:${validated.disposalMethod}:OF/TNT/MAT/035`)
      .digest("hex");

    const record = await prisma.disposalRecord.create({
      data: {
        disposalNo,
        formCode: "MODEL MD-01",
        docRef: "OF/TNT/MAT/035",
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
    const record = await prisma.disposalRecord.findUnique({
      where: { id },
    });

    if (!record) {
      return { success: false, error: "Disposal record not found" };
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

export async function deleteDisposalRecord(id: string) {
  try {
    const record = await prisma.disposalRecord.findUnique({
      where: { id },
    });

    if (!record) {
      return { success: false, error: "Disposal record not found" };
    }

    if (record.boardApprovalStatus === "EXECUTED_ARCHIVED") {
      return { success: false, error: "Cannot delete an executed and archived disposal certificate" };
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
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete disposal record:", error);
    return { success: false, error: error.message || "Failed to delete disposal record" };
  }
}
