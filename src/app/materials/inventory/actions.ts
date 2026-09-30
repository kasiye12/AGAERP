"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function receiveGoodsNote(formData: FormData): Promise<{
  success: boolean;
  message?: string;
}> {
  try {
    const materialId = formData.get("materialId") as string;
    const storeId = formData.get("storeId") as string;
    const quantityStr = formData.get("quantity") as string;
    const unitPriceStr = formData.get("unitPrice") as string;
    const remarks = (formData.get("remarks") as string)?.trim() || null;
    const supplierInvoice = (formData.get("supplierInvoice") as string)?.trim() || "";

    if (!materialId || !storeId || !quantityStr) {
      return { success: false, message: "Material, Store, and Quantity are required." };
    }

    const quantity = parseFloat(quantityStr);
    if (isNaN(quantity) || quantity <= 0) {
      return { success: false, message: "Valid positive quantity is required." };
    }

    const unitPrice = unitPriceStr ? parseFloat(unitPriceStr) : null;
    const voucherNo = `GRN-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;

    await prisma.$transaction(async (tx) => {
      // Upsert inventory
      const existing = await tx.inventory.findUnique({
        where: {
          materialId_storeId: {
            materialId,
            storeId,
          },
        },
      });

      if (existing) {
        await tx.inventory.update({
          where: { id: existing.id },
          data: {
            quantityOnHand: { increment: quantity },
          },
        });
      } else {
        await tx.inventory.create({
          data: {
            materialId,
            storeId,
            quantityOnHand: quantity,
            reorderLevel: 10,
          },
        });
      }

      // If unit price provided, update standard cost
      if (unitPrice && unitPrice > 0) {
        await tx.materialItem.update({
          where: { id: materialId },
          data: { unitCost: unitPrice },
        });
      }

      await tx.inventoryTransaction.create({
        data: {
          voucherType: "GRN",
          voucherNo,
          quantity,
          unitPrice,
          materialId,
          storeId,
          remarks: remarks ? `${remarks} (Inv: ${supplierInvoice})` : `Supplier Receipt ${supplierInvoice}`,
          status: "APPROVED",
        },
      });

      await tx.auditLog.create({
        data: {
          action: "RECEIVE_GOODS_GRN",
          entity: "InventoryTransaction",
          entityId: voucherNo,
          changes: {
            voucherNo,
            materialId,
            storeId,
            quantity,
            unitPrice,
          },
        },
      });
    });

    revalidatePath("/materials/inventory");
    revalidatePath("/materials");
    return {
      success: true,
      message: `Goods Receiving Note ${voucherNo} posted successfully (+${quantity}).`,
    };
  } catch (error: any) {
    console.error("Error receiving goods:", error);
    return {
      success: false,
      message: error.message || "Failed to receive goods.",
    };
  }
}

export async function receiveGoodsFromPurchaseOrder(formData: FormData): Promise<{
  success: boolean;
  message?: string;
  voucherNo?: string;
}> {
  try {
    const poId = formData.get("poId") as string;
    const storeId = formData.get("storeId") as string;
    const deliveryNoteNo = (formData.get("deliveryNoteNo") as string)?.trim() || null;
    const inspectionStatus = (formData.get("inspectionStatus") as string) || "PASSED";
    const inspectedBy = (formData.get("inspectedBy") as string)?.trim() || "Quality Inspector";
    const remarks = (formData.get("remarks") as string)?.trim() || null;
    const itemsJson = formData.get("itemsJson") as string;

    if (!poId || !storeId || !itemsJson) {
      return { success: false, message: "Purchase Order, Store, and receiving items are required." };
    }

    const items: Array<{
      poLineId: string;
      materialId: string;
      quantityReceived: number;
      unitPrice: number;
    }> = JSON.parse(itemsJson);

    const validItems = items.filter((it) => it.quantityReceived > 0);
    if (validItems.length === 0) {
      return { success: false, message: "Please specify positive received quantity for at least one item." };
    }

    const year = new Date().getFullYear();
    const count = await prisma.inventoryTransaction.count({ where: { voucherType: "GRN" } });
    const voucherNo = `GRN-${year}-${String(count + 1).padStart(4, "0")}`;

    await prisma.$transaction(async (tx) => {
      for (const item of validItems) {
        // Upsert inventory
        const existingInv = await tx.inventory.findUnique({
          where: {
            materialId_storeId: {
              materialId: item.materialId,
              storeId,
            },
          },
        });

        if (existingInv) {
          await tx.inventory.update({
            where: { id: existingInv.id },
            data: {
              quantityOnHand: { increment: item.quantityReceived },
            },
          });
        } else {
          await tx.inventory.create({
            data: {
              materialId: item.materialId,
              storeId,
              quantityOnHand: item.quantityReceived,
              reorderLevel: 10,
            },
          });
        }

        // Update PO Line received quantity
        await tx.purchaseOrderLine.update({
          where: { id: item.poLineId },
          data: {
            receivedQuantity: { increment: item.quantityReceived },
          },
        });

        // Record Inventory Transaction
        await tx.inventoryTransaction.create({
          data: {
            voucherType: "GRN",
            voucherNo,
            quantity: item.quantityReceived,
            unitPrice: item.unitPrice,
            materialId: item.materialId,
            storeId,
            poId,
            deliveryNoteNo,
            inspectionStatus,
            inspectedBy,
            remarks: remarks || `Receipt against PO delivery note ${deliveryNoteNo || "N/A"}`,
            status: "APPROVED",
          },
        });
      }

      // Check if entire PO is now fully received or partially received
      const allLines = await tx.purchaseOrderLine.findMany({
        where: { poId },
      });

      const allFulfilled = allLines.every((l) => Number(l.receivedQuantity) >= Number(l.quantity));
      const anyReceived = allLines.some((l) => Number(l.receivedQuantity) > 0);

      const newPoStatus = allFulfilled ? "RECEIVED" : anyReceived ? "PARTIALLY_RECEIVED" : "APPROVED";

      await tx.purchaseOrder.update({
        where: { id: poId },
        data: { status: newPoStatus },
      });

      await tx.auditLog.create({
        data: {
          action: "RECEIVE_GOODS_FROM_PO",
          entity: "InventoryTransaction",
          entityId: voucherNo,
          changes: {
            voucherNo,
            poId,
            deliveryNoteNo,
            itemsCount: validItems.length,
            newPoStatus,
          },
        },
      });
    });

    revalidatePath("/materials/inventory");
    revalidatePath("/procurement/orders");
    revalidatePath("/materials");
    return {
      success: true,
      message: `Model 19 GRN ${voucherNo} posted successfully. Store inventory replenished.`,
      voucherNo,
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to process GRN from PO." };
  }
}

export async function issueStoreVoucher(formData: FormData): Promise<{
  success: boolean;
  message?: string;
}> {
  try {
    const materialId = formData.get("materialId") as string;
    const storeId = formData.get("storeId") as string;
    const projectId = (formData.get("projectId") as string) || null;
    const quantityStr = formData.get("quantity") as string;
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!materialId || !storeId || !quantityStr) {
      return { success: false, message: "Material, Store, and Quantity are required." };
    }

    const quantity = parseFloat(quantityStr);
    if (isNaN(quantity) || quantity <= 0) {
      return { success: false, message: "Valid positive quantity is required." };
    }

    const existing = await prisma.inventory.findUnique({
      where: {
        materialId_storeId: {
          materialId,
          storeId,
        },
      },
      include: {
        material: true,
        store: true,
      },
    });

    if (!existing || Number(existing.quantityOnHand) < quantity) {
      const currentStock = existing ? Number(existing.quantityOnHand) : 0;
      return {
        success: false,
        message: `Insufficient stock in ${existing?.store.name || "selected store"}! Available: ${currentStock}, Requested: ${quantity}.`,
      };
    }

    const voucherNo = `SIV-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;

    await prisma.$transaction(async (tx) => {
      await tx.inventory.update({
        where: { id: existing.id },
        data: {
          quantityOnHand: { decrement: quantity },
        },
      });

      await tx.inventoryTransaction.create({
        data: {
          voucherType: "SIV",
          voucherNo,
          quantity,
          unitPrice: existing.material.unitCost,
          materialId,
          storeId,
          projectId,
          remarks,
          status: "APPROVED",
        },
      });

      await tx.auditLog.create({
        data: {
          action: "ISSUE_STORE_VOUCHER_SIV",
          entity: "InventoryTransaction",
          entityId: voucherNo,
          changes: {
            voucherNo,
            materialId,
            storeId,
            projectId,
            quantityIssued: quantity,
          },
        },
      });
    });

    revalidatePath("/materials/inventory");
    revalidatePath("/materials");
    return {
      success: true,
      message: `Store Issue Voucher ${voucherNo} issued successfully (-${quantity}).`,
    };
  } catch (error: any) {
    console.error("Error issuing material:", error);
    return {
      success: false,
      message: error.message || "Failed to issue store voucher.",
    };
  }
}

export async function transferStoreVoucher(formData: FormData): Promise<{
  success: boolean;
  message?: string;
}> {
  try {
    const materialId = formData.get("materialId") as string;
    const sourceStoreId = formData.get("sourceStoreId") as string;
    const destinationStoreId = formData.get("destinationStoreId") as string;
    const quantityStr = formData.get("quantity") as string;
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!materialId || !sourceStoreId || !destinationStoreId || !quantityStr) {
      return {
        success: false,
        message: "Material, Source Store, Destination Store, and Quantity are required.",
      };
    }

    if (sourceStoreId === destinationStoreId) {
      return {
        success: false,
        message: "Source store and Destination store cannot be identical.",
      };
    }

    const quantity = parseFloat(quantityStr);
    if (isNaN(quantity) || quantity <= 0) {
      return { success: false, message: "Valid positive quantity is required." };
    }

    const sourceInv = await prisma.inventory.findUnique({
      where: {
        materialId_storeId: {
          materialId,
          storeId: sourceStoreId,
        },
      },
      include: {
        material: true,
        store: true,
      },
    });

    if (!sourceInv || Number(sourceInv.quantityOnHand) < quantity) {
      const available = sourceInv ? Number(sourceInv.quantityOnHand) : 0;
      return {
        success: false,
        message: `Insufficient stock in ${sourceInv?.store.name || "source store"}! Available: ${available}, Transfer requested: ${quantity}.`,
      };
    }

    const voucherNo = `ISTV-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;

    await prisma.$transaction(async (tx) => {
      // Decrement source store
      await tx.inventory.update({
        where: { id: sourceInv.id },
        data: {
          quantityOnHand: { decrement: quantity },
        },
      });

      // Increment or create destination store inventory
      const destInv = await tx.inventory.findUnique({
        where: {
          materialId_storeId: {
            materialId,
            storeId: destinationStoreId,
          },
        },
      });

      if (destInv) {
        await tx.inventory.update({
          where: { id: destInv.id },
          data: {
            quantityOnHand: { increment: quantity },
          },
        });
      } else {
        await tx.inventory.create({
          data: {
            materialId,
            storeId: destinationStoreId,
            quantityOnHand: quantity,
            reorderLevel: 10,
          },
        });
      }

      await tx.inventoryTransaction.create({
        data: {
          voucherType: "ISTV",
          voucherNo,
          quantity,
          unitPrice: sourceInv.material.unitCost,
          materialId,
          storeId: sourceStoreId,
          destinationStoreId,
          remarks,
          status: "APPROVED",
        },
      });

      await tx.auditLog.create({
        data: {
          action: "INTER_STORE_TRANSFER_ISTV",
          entity: "InventoryTransaction",
          entityId: voucherNo,
          changes: {
            voucherNo,
            materialId,
            sourceStoreId,
            destinationStoreId,
            quantity,
          },
        },
      });
    });

    revalidatePath("/materials/inventory");
    revalidatePath("/materials");
    return {
      success: true,
      message: `Inter-Store Transfer Voucher ${voucherNo} posted successfully (${quantity} units transferred).`,
    };
  } catch (error: any) {
    console.error("Error transferring material:", error);
    return {
      success: false,
      message: error.message || "Failed to process store transfer.",
    };
  }
}

export async function returnMaterialVoucher(formData: FormData): Promise<{
  success: boolean;
  message?: string;
}> {
  try {
    const materialId = formData.get("materialId") as string;
    const storeId = formData.get("storeId") as string;
    const projectId = (formData.get("projectId") as string) || null;
    const quantityStr = formData.get("quantity") as string;
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!materialId || !storeId || !quantityStr) {
      return { success: false, message: "Material, Store, and Quantity are required." };
    }

    const quantity = parseFloat(quantityStr);
    if (isNaN(quantity) || quantity <= 0) {
      return { success: false, message: "Valid positive quantity is required." };
    }

    const voucherNo = `SRV-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;

    await prisma.$transaction(async (tx) => {
      const existing = await tx.inventory.findUnique({
        where: {
          materialId_storeId: {
            materialId,
            storeId,
          },
        },
      });

      if (existing) {
        await tx.inventory.update({
          where: { id: existing.id },
          data: {
            quantityOnHand: { increment: quantity },
          },
        });
      } else {
        await tx.inventory.create({
          data: {
            materialId,
            storeId,
            quantityOnHand: quantity,
            reorderLevel: 10,
          },
        });
      }

      await tx.inventoryTransaction.create({
        data: {
          voucherType: "SRV",
          voucherNo,
          quantity,
          materialId,
          storeId,
          projectId,
          remarks: remarks || "Site surplus material returned to store",
          status: "APPROVED",
        },
      });

      await tx.auditLog.create({
        data: {
          action: "STORE_RETURN_VOUCHER_SRV",
          entity: "InventoryTransaction",
          entityId: voucherNo,
          changes: {
            voucherNo,
            materialId,
            storeId,
            projectId,
            quantityReturned: quantity,
          },
        },
      });
    });

    revalidatePath("/materials/inventory");
    revalidatePath("/materials");
    return {
      success: true,
      message: `Store Return Voucher ${voucherNo} posted successfully (+${quantity} returned).`,
    };
  } catch (error: any) {
    console.error("Error returning material:", error);
    return {
      success: false,
      message: error.message || "Failed to return store goods.",
    };
  }
}

export async function reconcileStockBalance(formData: FormData): Promise<{
  success: boolean;
  message?: string;
}> {
  try {
    const materialId = formData.get("materialId") as string;
    const storeId = formData.get("storeId") as string;
    const countedQuantityStr = formData.get("countedQuantity") as string;
    const reason = (formData.get("reason") as string)?.trim() || "PHYSICAL_AUDIT_ADJUSTMENT";
    const auditedBy = (formData.get("auditedBy") as string)?.trim() || "Store Controller / Inventory Auditor";
    const remarks = (formData.get("remarks") as string)?.trim() || null;

    if (!materialId || !storeId || countedQuantityStr === null || countedQuantityStr === undefined) {
      return { success: false, message: "Material, Store Depot, and Counted Physical Quantity are required." };
    }

    const countedQuantity = parseFloat(countedQuantityStr);
    if (isNaN(countedQuantity) || countedQuantity < 0) {
      return { success: false, message: "Physical counted quantity must be a non-negative number (>= 0)." };
    }

    const material = await prisma.materialItem.findUnique({
      where: { id: materialId },
    });
    if (!material) {
      return { success: false, message: "Material SKU not found." };
    }

    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });
    if (!store) {
      return { success: false, message: "Store Depot not found." };
    }

    const existing = await prisma.inventory.findUnique({
      where: {
        materialId_storeId: {
          materialId,
          storeId,
        },
      },
    });

    const bookQty = existing ? Number(existing.quantityOnHand) : 0;
    const variance = countedQuantity - bookQty;

    if (Math.abs(variance) < 0.0001) {
      return {
        success: true,
        message: `Physical count for ${material.name} in ${store.name} matches book inventory (${bookQty} ${material.uom}). No adjustment required.`,
      };
    }

    const voucherNo = `SAV-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;

    await prisma.$transaction(async (tx) => {
      // Set the inventory quantity on hand exactly to the physically counted quantity
      if (existing) {
        await tx.inventory.update({
          where: { id: existing.id },
          data: {
            quantityOnHand: countedQuantity,
          },
        });
      } else {
        await tx.inventory.create({
          data: {
            materialId,
            storeId,
            quantityOnHand: countedQuantity,
            reorderLevel: 10,
          },
        });
      }

      // Record Store Adjustment Voucher transaction
      const varianceLabel = variance > 0 ? `+${variance}` : `${variance}`;
      await tx.inventoryTransaction.create({
        data: {
          voucherType: "SAV",
          voucherNo,
          quantity: Math.abs(variance),
          unitPrice: material.unitCost,
          materialId,
          storeId,
          remarks: `[${reason}] Physical audit variance: ${varianceLabel} ${material.uom} (Book: ${bookQty}, Physical Count: ${countedQuantity}). Audited by: ${auditedBy}.${remarks ? ` ${remarks}` : ""}`,
          status: "APPROVED",
        },
      });

      await tx.auditLog.create({
        data: {
          action: "STOCK_BALANCE_RECONCILIATION_SAV",
          entity: "InventoryTransaction",
          entityId: voucherNo,
          changes: {
            voucherNo,
            materialId,
            materialCode: material.code,
            materialName: material.name,
            storeId,
            storeName: store.name,
            bookQuantity: bookQty,
            countedQuantity,
            variance,
            reason,
            auditedBy,
          },
        },
      });
    });

    try {
      revalidatePath("/materials/inventory");
      revalidatePath("/materials");
      revalidatePath("/reports");
    } catch {}

    const varianceSigned = variance > 0 ? `+${variance}` : `${variance}`;
    return {
      success: true,
      message: `Store Adjustment Voucher ${voucherNo} posted. Stock reconciled to ${countedQuantity} ${material.uom} (Variance: ${varianceSigned}).`,
    };
  } catch (error: any) {
    console.error("Error reconciling stock balance:", error);
    return {
      success: false,
      message: error.message || "Failed to reconcile stock balance.",
    };
  }
}
