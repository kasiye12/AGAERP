"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireModulePermission } from "@/lib/permissions";
import { isUserUniversalAdmin, requireProjectTaskAccess } from "@/lib/projectAccess";
import { validateStoreNotFrozen } from "@/lib/closingManager";
import {
  validateFormData,
  ReceiveGoodsNoteSchema,
  ReceiveGoodsFromPOSchema,
  IssueStoreVoucherSchema,
  TransferStoreVoucherSchema,
  ReturnMaterialVoucherSchema,
  ReconcileStockBalanceSchema,
  UpdateInventoryTransactionSchema,
} from "@/lib/validation";

export async function receiveGoodsNote(formData: FormData): Promise<{
  success: boolean;
  message?: string;
}> {
  try {
    const auth = await requireModulePermission(undefined, "MATERIALS", "WRITE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to log Goods Receiving Notes." };
    }

    const vResult = validateFormData(ReceiveGoodsNoteSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      materialId,
      storeId,
      quantity,
      unitPrice,
      remarks,
      supplierInvoice,
    } = vResult.data;

    const storeCheck = await validateStoreNotFrozen(storeId, auth.userId);
    if (!storeCheck.allowed) {
      return { success: false, message: storeCheck.message };
    }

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
    const auth = await requireModulePermission(undefined, "MATERIALS", "WRITE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to process Model 19 GRN from Purchase Order." };
    }

    const vResult = validateFormData(ReceiveGoodsFromPOSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      poId,
      storeId,
      deliveryNoteNo,
      inspectionStatus,
      inspectedBy,
      remarks,
      itemsJson,
    } = vResult.data;

    const storeCheck = await validateStoreNotFrozen(storeId, auth.userId);
    if (!storeCheck.allowed) {
      return { success: false, message: storeCheck.message };
    }

    let items: Array<{
      poLineId: string;
      materialId: string;
      quantityReceived: number;
      unitPrice: number;
    }> = [];

    try {
      items = JSON.parse(itemsJson);
    } catch {
      return { success: false, message: "Invalid JSON format for received items." };
    }

    const validItems = items.filter((it) => it.quantityReceived > 0 && it.materialId);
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
    const auth = await requireModulePermission(undefined, "MATERIALS", "WRITE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to issue Store Issue Vouchers." };
    }

    const vResult = validateFormData(IssueStoreVoucherSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      materialId,
      storeId,
      projectId,
      quantity,
      remarks,
    } = vResult.data;

    const storeCheck = await validateStoreNotFrozen(storeId, auth.userId);
    if (!storeCheck.allowed) {
      return { success: false, message: storeCheck.message };
    }

    if (projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", projectId, "MATERIAL_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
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
    const auth = await requireModulePermission(undefined, "MATERIALS", "WRITE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to transfer warehouse materials." };
    }

    const vResult = validateFormData(TransferStoreVoucherSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const session = await getServerSession(authOptions);
    const actorId = (session?.user as any)?.id || auth.userId;
    if (actorId) {
      const user = await prisma.user.findUnique({
        where: { id: actorId },
        include: {
          role: true,
          projectAssignments: {
            where: { isActive: true, canMaterialTransfers: true },
          },
        },
      });
      if (user && !isUserUniversalAdmin(user) && user.projectAssignments.length === 0) {
        return {
          success: false,
          message:
            "Operation Restricted: You do not have 'Material Transfers' (Model 21 / STV) authorization on any of your assigned projects. Contact an administrator to configure your project responsibilities.",
        };
      }
    }

    const {
      materialId,
      sourceStoreId,
      destinationStoreId,
      quantity,
      remarks,
    } = vResult.data;

    const sourceCheck = await validateStoreNotFrozen(sourceStoreId, auth.userId);
    if (!sourceCheck.allowed) {
      return { success: false, message: sourceCheck.message };
    }
    const destCheck = await validateStoreNotFrozen(destinationStoreId, auth.userId);
    if (!destCheck.allowed) {
      return { success: false, message: destCheck.message };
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
    const auth = await requireModulePermission(undefined, "MATERIALS", "WRITE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to log Store Return Vouchers." };
    }

    const vResult = validateFormData(ReturnMaterialVoucherSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      materialId,
      storeId,
      projectId,
      quantity,
      remarks,
    } = vResult.data;

    const storeCheck = await validateStoreNotFrozen(storeId, auth.userId);
    if (!storeCheck.allowed) {
      return { success: false, message: storeCheck.message };
    }

    if (projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId || "", projectId, "MATERIAL_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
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
    const auth = await requireModulePermission(undefined, "MATERIALS", "WRITE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Permission Denied: Insufficient authorization to reconcile warehouse stock balance." };
    }

    const vResult = validateFormData(ReconcileStockBalanceSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      materialId,
      storeId,
      countedQuantity,
      reason,
      auditedBy,
      remarks,
    } = vResult.data;

    const storeCheck = await validateStoreNotFrozen(storeId, auth.userId);
    if (!storeCheck.allowed) {
      return { success: false, message: storeCheck.message };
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

export async function updateInventoryTransaction(formData: FormData): Promise<{
  success: boolean;
  message?: string;
}> {
  try {
    const auth = await requireModulePermission(undefined, "MATERIALS", "UPDATE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission Denied: Insufficient authorization to update store transactions.",
      };
    }

    const validation = validateFormData(UpdateInventoryTransactionSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const { id, quantity: newQty, unitPrice, date, remarks, projectId, status } = validation.data;

    const txRecord = await prisma.inventoryTransaction.findUnique({
      where: { id },
      include: { material: true, store: true },
    });

    if (!txRecord) {
      return { success: false, message: "Inventory transaction not found." };
    }

    const oldQty = Number(txRecord.quantity);
    const delta = newQty - oldQty;

    await prisma.$transaction(async (tx) => {
      // Adjust stock balances if quantity changed and a store is assigned
      if (delta !== 0 && txRecord.storeId) {
        const sourceInv = await tx.inventory.findUnique({
          where: {
            materialId_storeId: {
              materialId: txRecord.materialId,
              storeId: txRecord.storeId,
            },
          },
        });

        if (txRecord.voucherType === "SRV") {
          // Goods Inflow: delta > 0 adds more stock, delta < 0 reduces received stock
          if (delta < 0 && sourceInv && Number(sourceInv.quantityOnHand) + delta < 0) {
            throw new Error(
              `Cannot reduce received quantity by ${Math.abs(delta)}: Stock balance (${Number(sourceInv.quantityOnHand)}) would become negative.`
            );
          }
          if (sourceInv) {
            await tx.inventory.update({
              where: { id: sourceInv.id },
              data: { quantityOnHand: { increment: delta } },
            });
          }
        } else if (txRecord.voucherType === "SIV") {
          // Goods Outflow: delta > 0 issues more stock (decrement), delta < 0 issues less (increment)
          if (delta > 0 && sourceInv && Number(sourceInv.quantityOnHand) - delta < 0) {
            throw new Error(
              `Cannot increase issued quantity by ${delta}: Insufficient stock on hand (${Number(sourceInv.quantityOnHand)} ${txRecord.material.uom}).`
            );
          }
          if (sourceInv) {
            await tx.inventory.update({
              where: { id: sourceInv.id },
              data: { quantityOnHand: { decrement: delta } },
            });
          }
        } else if (txRecord.voucherType === "ISTV") {
          // Transfer: source decrements, destination increments
          if (delta > 0 && sourceInv && Number(sourceInv.quantityOnHand) - delta < 0) {
            throw new Error(
              `Cannot increase transfer quantity by ${delta}: Insufficient source stock on hand.`
            );
          }
          if (sourceInv) {
            await tx.inventory.update({
              where: { id: sourceInv.id },
              data: { quantityOnHand: { decrement: delta } },
            });
          }
          if (txRecord.destinationStoreId) {
            const destInv = await tx.inventory.findUnique({
              where: {
                materialId_storeId: {
                  materialId: txRecord.materialId,
                  storeId: txRecord.destinationStoreId,
                },
              },
            });
            if (destInv) {
              await tx.inventory.update({
                where: { id: destInv.id },
                data: { quantityOnHand: { increment: delta } },
              });
            }
          }
        }
      }

      // Update the transaction record
      await tx.inventoryTransaction.update({
        where: { id },
        data: {
          quantity: newQty,
          unitPrice: unitPrice !== undefined ? unitPrice : txRecord.unitPrice,
          date: date ? new Date(date) : txRecord.date,
          remarks: remarks !== undefined ? remarks : txRecord.remarks,
          projectId: projectId && projectId !== "NONE" ? projectId : null,
          status: status || txRecord.status,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "UPDATE_INVENTORY_TRANSACTION",
          entity: "InventoryTransaction",
          entityId: id,
          changes: {
            voucherNo: txRecord.voucherNo,
            voucherType: txRecord.voucherType,
            oldQuantity: oldQty,
            newQuantity: newQty,
            unitPrice,
            remarks,
            status,
          },
        },
      });
    });

    try {
      revalidatePath("/materials/inventory");
      revalidatePath("/materials");
    } catch {}

    return {
      success: true,
      message: `Voucher ${txRecord.voucherNo} updated successfully.`,
    };
  } catch (error: any) {
    console.error("Error updating inventory transaction:", error);
    return {
      success: false,
      message: error.message || "Failed to update inventory transaction.",
    };
  }
}

export async function deleteInventoryTransaction(id: string): Promise<{
  success: boolean;
  message?: string;
}> {
  try {
    const auth = await requireModulePermission(undefined, "MATERIALS", "DELETE", "MAT_MANAGE_ITEMS");
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission Denied: Insufficient authorization to delete store transactions.",
      };
    }

    if (!id || typeof id !== "string") {
      return { success: false, message: "Valid Transaction ID is required." };
    }

    const txRecord = await prisma.inventoryTransaction.findUnique({
      where: { id },
      include: { material: true, store: true },
    });

    if (!txRecord) {
      return { success: false, message: "Inventory transaction not found." };
    }

    const qty = Number(txRecord.quantity);

    await prisma.$transaction(async (tx) => {
      // Reverse stock impacts if a store was involved
      if (txRecord.storeId) {
        const sourceInv = await tx.inventory.findUnique({
          where: {
            materialId_storeId: {
              materialId: txRecord.materialId,
              storeId: txRecord.storeId,
            },
          },
        });

        if (txRecord.voucherType === "SRV") {
          // Deleting a receipt: must deduct the received qty from stock
          if (sourceInv && Number(sourceInv.quantityOnHand) < qty) {
            throw new Error(
              `Cannot delete receiving voucher ${txRecord.voucherNo}: Current stock (${Number(sourceInv.quantityOnHand)}) is less than received quantity (${qty}). Stock has already been consumed or issued.`
            );
          }
          if (sourceInv) {
            await tx.inventory.update({
              where: { id: sourceInv.id },
              data: { quantityOnHand: { decrement: qty } },
            });
          }
        } else if (txRecord.voucherType === "SIV") {
          // Deleting an issue: restore stock back to store
          if (sourceInv) {
            await tx.inventory.update({
              where: { id: sourceInv.id },
              data: { quantityOnHand: { increment: qty } },
            });
          }
        } else if (txRecord.voucherType === "ISTV") {
          // Deleting a transfer: restore source, deduct from destination
          if (sourceInv) {
            await tx.inventory.update({
              where: { id: sourceInv.id },
              data: { quantityOnHand: { increment: qty } },
            });
          }
          if (txRecord.destinationStoreId) {
            const destInv = await tx.inventory.findUnique({
              where: {
                materialId_storeId: {
                  materialId: txRecord.materialId,
                  storeId: txRecord.destinationStoreId,
                },
              },
            });
            if (destInv && Number(destInv.quantityOnHand) < qty) {
              throw new Error(
                `Cannot delete transfer voucher ${txRecord.voucherNo}: Destination store stock (${Number(destInv.quantityOnHand)}) is less than transferred quantity (${qty}).`
              );
            }
            if (destInv) {
              await tx.inventory.update({
                where: { id: destInv.id },
                data: { quantityOnHand: { decrement: qty } },
              });
            }
          }
        }
      }

      await tx.inventoryTransaction.delete({ where: { id } });

      await tx.auditLog.create({
        data: {
          action: "DELETE_INVENTORY_TRANSACTION",
          entity: "InventoryTransaction",
          entityId: id,
          changes: {
            voucherNo: txRecord.voucherNo,
            voucherType: txRecord.voucherType,
            quantity: qty,
            materialName: txRecord.material.name,
            deleted: true,
          },
        },
      });
    });

    try {
      revalidatePath("/materials/inventory");
      revalidatePath("/materials");
    } catch {}

    return {
      success: true,
      message: `Voucher ${txRecord.voucherNo} deleted and stock balances successfully reversed.`,
    };
  } catch (error: any) {
    console.error("Error deleting inventory transaction:", error);
    return {
      success: false,
      message: error.message || "Failed to delete inventory transaction.",
    };
  }
}
