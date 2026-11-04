"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { DIGITAL_PADS_CATALOG } from "@/lib/digital-pads-catalog";
import { requireDocumentPermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

async function getActor() {
  try {
    const session = await getServerSession(authOptions);
    return {
      userId: session?.user ? (session.user as any).id : null,
      username: session?.user ? (session.user as any).username || session.user.name : "System",
    };
  } catch {
    return { userId: null, username: "System" };
  }
}

/**
 * Generate next sequence voucher number
 */
export async function getNextPadSequence(padCode: string): Promise<string> {
  const pad = DIGITAL_PADS_CATALOG.find((p) => p.code === padCode);
  const prefix = pad ? pad.codePrefix : `OF/AGA/${padCode}/2026/`;

  try {
    // Count existing transactions with matching voucherType
    const count = await prisma.inventoryTransaction.count({
      where: {
        voucherType: pad?.voucherType || "SIV",
      },
    });

    const nextNum = (count + 1).toString().padStart(4, "0");
    return `${prefix}${nextNum}`;
  } catch {
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}${rand}`;
  }
}

export interface IssueVoucherPayload {
  padCode: string; // e.g. PAD_SIV, PAD_SRV, PAD_ISTV, PAD_GRV
  voucherNo?: string;
  storeId?: string;
  destinationStoreId?: string;
  projectId?: string;
  date?: string;
  waybillNo?: string;
  truckPlateNo?: string;
  driverName?: string;
  supplierName?: string;
  remarks?: string;
  items: {
    materialId: string;
    quantity: number;
    unitPrice?: number;
    remarks?: string;
  }[];
}

/**
 * Issue a complete digital voucher, updating transactional inventory and audit logs
 */
export async function issueDigitalVoucher(
  payload: IssueVoucherPayload
): Promise<{ success: boolean; message?: string; voucherNo?: string }> {
  try {
    const {
      padCode,
      storeId,
      destinationStoreId,
      projectId,
      items,
      remarks,
      waybillNo,
      truckPlateNo,
      driverName,
      supplierName,
    } = payload;

    if (!items || items.length === 0) {
      return { success: false, message: "At least one material line item is required." };
    }

    const actor = await getActor();
    if (!actor.userId) {
      return { success: false, message: "Unauthorized: Active session required to issue digital vouchers." };
    }

    const authCheck = await requireDocumentPermission(actor.userId, "PADS_ISSUE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message };
    }

    const pad = DIGITAL_PADS_CATALOG.find((p) => p.code === padCode);
    const voucherType = pad?.voucherType || "SIV";

    if (actor.userId && projectId && projectId !== "NONE") {
      const task = voucherType === "STV" || voucherType === "ISTV" ? "MATERIAL_TRANSFERS" : "MATERIAL_REQUESTS";
      const access = await requireProjectTaskAccess(actor.userId, projectId, task);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    // Validate material items
    for (const it of items) {
      if (!it.quantity || Number(it.quantity) <= 0) {
        return { success: false, message: "Material line items must have quantities greater than zero." };
      }
    }

    const finalVoucherNo = payload.voucherNo || (await getNextPadSequence(padCode));

    // Combine remarks with transport/supplier notes
    const metadataNotes = [
      remarks,
      waybillNo ? `Waybill: ${waybillNo}` : null,
      truckPlateNo ? `Truck: ${truckPlateNo}` : null,
      driverName ? `Driver: ${driverName}` : null,
      supplierName ? `Supplier: ${supplierName}` : null,
    ]
      .filter(Boolean)
      .join(" • ");

    // Execute atomic transaction in PostgreSQL
    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        // 1. Create Transaction
        await tx.inventoryTransaction.create({
          data: {
            voucherType: voucherType,
            voucherNo: `${finalVoucherNo}${items.length > 1 ? `-${item.materialId.slice(0, 4)}` : ""}`,
            quantity: item.quantity,
            unitPrice: item.unitPrice !== undefined ? item.unitPrice : null,
            remarks: item.remarks ? `${item.remarks} [${metadataNotes}]` : metadataNotes || null,
            status: "APPROVED",
            materialId: item.materialId,
            storeId: storeId || null,
            destinationStoreId: destinationStoreId || null,
            projectId: projectId || null,
            issuedById: actor.userId,
            deliveryNoteNo: waybillNo || null,
          },
        });

        // 2. Adjust Store Inventory balances if storeId is supplied
        if (storeId) {
          const invRecord = await tx.inventory.findFirst({
            where: {
              materialId: item.materialId,
              storeId: storeId,
            },
          });

          if (voucherType === "SIV" || voucherType === "ISTV") {
            // Outgoing deduction
            if (invRecord) {
              await tx.inventory.update({
                where: { id: invRecord.id },
                data: {
                  quantityOnHand: {
                    decrement: item.quantity,
                  },
                },
              });
            }
          } else if (voucherType === "SRV" || voucherType === "GRV") {
            // Incoming addition
            if (invRecord) {
              await tx.inventory.update({
                where: { id: invRecord.id },
                data: {
                  quantityOnHand: {
                    increment: item.quantity,
                  },
                },
              });
            } else {
              // Create inventory balance row
              await tx.inventory.create({
                data: {
                  materialId: item.materialId,
                  storeId: storeId,
                  quantityOnHand: item.quantity,
                  reorderLevel: 10,
                },
              });
            }
          }
        }

        // 3. For ISTV: also increment destination store
        if (voucherType === "ISTV" && destinationStoreId) {
          const destInv = await tx.inventory.findFirst({
            where: {
              materialId: item.materialId,
              storeId: destinationStoreId,
            },
          });

          if (destInv) {
            await tx.inventory.update({
              where: { id: destInv.id },
              data: {
                quantityOnHand: {
                  increment: item.quantity,
                },
              },
            });
          } else {
            await tx.inventory.create({
              data: {
                materialId: item.materialId,
                storeId: destinationStoreId,
                quantityOnHand: item.quantity,
                reorderLevel: 10,
              },
            });
          }
        }
      }

      // Write immutable audit log
      await tx.auditLog.create({
        data: {
          action: "ISSUE_DIGITAL_VOUCHER",
          entity: "DigitalPad",
          entityId: finalVoucherNo,
          userId: actor.userId,
          changes: {
            operator: actor.username,
            padCode,
            voucherNo: finalVoucherNo,
            voucherType,
            itemCount: items.length,
            storeId,
            destinationStoreId,
            projectId,
          },
        },
      });
    });

    revalidatePath("/documents/pads");
    revalidatePath("/materials/inventory");
    revalidatePath("/materials/deliveries");
    return {
      success: true,
      voucherNo: finalVoucherNo,
      message: `Digital Voucher "${finalVoucherNo}" successfully generated and authenticated.`,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to issue digital voucher.",
    };
  }
}

/**
 * Delete / void a digital voucher transaction
 */
export async function voidDigitalVoucher(
  transactionId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const txRecord = await prisma.inventoryTransaction.findUnique({
      where: { id: transactionId },
    });

    if (!txRecord) {
      return { success: false, message: "Voucher record not found." };
    }

    const actor = await getActor();
    if (!actor.userId) {
      return { success: false, message: "Unauthorized: Active session required to void vouchers." };
    }

    const authCheck = await requireDocumentPermission(actor.userId, "PADS_VOID");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message };
    }

    if (actor.userId && txRecord.projectId) {
      const task = txRecord.voucherType === "STV" || txRecord.voucherType === "ISTV" ? "MATERIAL_TRANSFERS" : "MATERIAL_REQUESTS";
      const access = await requireProjectTaskAccess(actor.userId, txRecord.projectId, task);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }
    }

    // Reverse inventory impact
    if (txRecord.storeId) {
      const invRecord = await prisma.inventory.findFirst({
        where: {
          materialId: txRecord.materialId,
          storeId: txRecord.storeId,
        },
      });

      if (invRecord) {
        if (txRecord.voucherType === "SIV" || txRecord.voucherType === "ISTV") {
          await prisma.inventory.update({
            where: { id: invRecord.id },
            data: { quantityOnHand: { increment: Number(txRecord.quantity) } },
          });
        } else if (txRecord.voucherType === "SRV" || txRecord.voucherType === "GRV") {
          await prisma.inventory.update({
            where: { id: invRecord.id },
            data: { quantityOnHand: { decrement: Number(txRecord.quantity) } },
          });
        }
      }
    }

    await prisma.inventoryTransaction.delete({
      where: { id: transactionId },
    });

    await prisma.auditLog.create({
      data: {
        action: "VOID_DIGITAL_VOUCHER",
        entity: "DigitalPad",
        entityId: txRecord.voucherNo,
        userId: actor.userId,
        changes: {
          operator: actor.username,
          voidedVoucherNo: txRecord.voucherNo,
          voucherType: txRecord.voucherType,
        },
      },
    });

    revalidatePath("/documents/pads");
    revalidatePath("/materials/inventory");
    return { success: true, message: `Voucher ${txRecord.voucherNo} voided successfully.` };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to void voucher.",
    };
  }
}
