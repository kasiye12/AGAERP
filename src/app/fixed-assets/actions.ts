"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  CreateFixedAssetSchema,
  UpdateAssetStatusSchema,
  UpdateFixedAssetSchema,
  TransferFixedAssetSchema,
  RecordFixedAssetMaintenanceSchema,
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
      serialNumber,
      modelNumber,
      department,
      paymentMethod = "BANK_TRANSFER",
      vendorSupplier,
      referenceNo,
      postGlJournal = true,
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
        serialNumber: serialNumber || null,
        modelNumber: modelNumber || null,
        department: department || null,
        status: "IN_USE",
      },
    });

    // Automated Balanced General Ledger Posting for Capital Asset Acquisition
    if (postGlJournal && Number(purchaseValue) > 0) {
      try {
        const glRef = `GL-CAP-${asset.assetCode}`;
        const isCash = paymentMethod === "CASH";
        const creditCode = isCash ? "1010" : "1000";
        const creditName = isCash
          ? "Cash on Hand / Main Cash Float"
          : "Cash in Bank (Commercial Bank of Ethiopia)";

        await Promise.all([
          prisma.account.upsert({
            where: { accountCode: "1700" },
            update: {},
            create: {
              accountCode: "1700",
              accountName: "Fixed Assets & Capital Equipment at Cost",
              type: "ASSET",
            },
          }),
          prisma.account.upsert({
            where: { accountCode: creditCode },
            update: {},
            create: {
              accountCode: creditCode,
              accountName: creditName,
              type: "ASSET",
            },
          }),
        ]);

        const [assetCostAcc, creditAcc] = await Promise.all([
          prisma.account.findUnique({ where: { accountCode: "1700" } }),
          prisma.account.findUnique({ where: { accountCode: creditCode } }),
        ]);

        if (assetCostAcc && creditAcc) {
          await prisma.$transaction([
            prisma.transaction.create({
              data: {
                accountId: assetCostAcc.id,
                transactionDate: purchaseDate,
                type: "DEBIT",
                amount: purchaseValue,
                description: `Capitalization of Asset: ${asset.name} (${asset.assetCode})`,
                reference: glRef,
              },
            }),
            prisma.transaction.create({
              data: {
                accountId: creditAcc.id,
                transactionDate: purchaseDate,
                type: "CREDIT",
                amount: purchaseValue,
                description: `Acquisition Payment via ${isCash ? "Cash" : paymentMethod === "CHEQUE" ? "Cheque" : "Bank Transfer"} for ${asset.name} (${asset.assetCode})`,
                reference: glRef,
              },
            }),
          ]);
        }

        // Link / Register Cheque in Bank Checks module if paid by Cheque
        if (paymentMethod === "CHEQUE" && referenceNo) {
          const defaultBank = await prisma.bankAccount.findFirst({
            where: { status: "ACTIVE" },
          });
          if (defaultBank) {
            const existingChk = await prisma.bankCheck.findFirst({
              where: {
                bankAccountId: defaultBank.id,
                checkNumber: referenceNo.trim(),
              },
            });
            if (!existingChk) {
              await prisma.bankCheck.create({
                data: {
                  bankAccountId: defaultBank.id,
                  checkNumber: referenceNo.trim(),
                  payeeName: vendorSupplier || "Capital Asset Vendor",
                  amount: purchaseValue,
                  checkDate: purchaseDate,
                  memo: `Capital Acquisition: ${asset.name} (${asset.assetCode})`,
                  status: "ISSUED",
                },
              });
            }
          }
        }
      } catch (glErr) {
        console.warn("Failed to post GL capitalization entry:", glErr);
      }
    }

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
      serialNumber,
      modelNumber,
      department,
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
        serialNumber: serialNumber !== undefined ? serialNumber : existing.serialNumber,
        modelNumber: modelNumber !== undefined ? modelNumber : existing.modelNumber,
        department: department !== undefined ? department : existing.department,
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

export async function transferFixedAsset(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE", "FIN_MANAGE_ASSETS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to transfer asset." };
    }

    const validation = validateFormData(TransferFixedAssetSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      assetId,
      toProject,
      toDepartment,
      toLocation,
      toCustodian,
      transferDate: transferDateStr,
      transferReason,
      authorizedBy,
      handoverNotes,
    } = validation.data;

    const existing = await prisma.fixedAsset.findUnique({
      where: { id: assetId },
    });

    if (!existing) {
      return { success: false, message: "Fixed asset not found." };
    }

    const transferDate = new Date(transferDateStr);
    const count = await prisma.fixedAssetTransfer.count();
    const year = new Date().getFullYear();
    const transferNo = `FAT-${year}-${String(count + 1).padStart(4, "0")}`;

    await prisma.$transaction([
      prisma.fixedAssetTransfer.create({
        data: {
          transferNo,
          fixedAssetId: assetId,
          fromProject: existing.location || null,
          toProject: toProject || null,
          fromDepartment: existing.department || null,
          toDepartment: toDepartment || null,
          fromLocation: existing.location || null,
          toLocation: toLocation || null,
          fromCustodian: existing.custodian || null,
          toCustodian,
          transferDate,
          transferReason,
          authorizedBy,
          handoverNotes,
          status: "COMPLETED",
        },
      }),
      prisma.fixedAsset.update({
        where: { id: assetId },
        data: {
          custodian: toCustodian,
          location: toLocation || toProject || existing.location,
          department: toDepartment || existing.department,
        },
      }),
      prisma.auditLog.create({
        data: {
          action: "TRANSFER_FIXED_ASSET",
          entity: "FixedAsset",
          entityId: assetId,
          changes: {
            transferNo,
            fromCustodian: existing.custodian,
            toCustodian,
            toLocation,
            toDepartment,
            transferredBy: auth.username || "System",
          },
        },
      }),
    ]);

    revalidatePath("/fixed-assets");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to execute asset transfer." };
  }
}

export async function recordFixedAssetMaintenance(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "UPDATE", "FIN_MANAGE_ASSETS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to record maintenance." };
    }

    const validation = validateFormData(RecordFixedAssetMaintenanceSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      assetId,
      serviceType,
      serviceDate: serviceDateStr,
      cost = 0,
      provider,
      meterReading,
      nextServiceDue: nextServiceDueStr,
      performedBy,
      workOrderRef,
      description,
      partsReplaced,
    } = validation.data;

    const existing = await prisma.fixedAsset.findUnique({
      where: { id: assetId },
    });

    if (!existing) {
      return { success: false, message: "Fixed asset not found." };
    }

    const serviceDate = new Date(serviceDateStr);
    const nextServiceDue = nextServiceDueStr ? new Date(nextServiceDueStr) : null;
    const count = await prisma.fixedAssetMaintenance.count();
    const year = new Date().getFullYear();
    const maintenanceNo = `FAM-${year}-${String(count + 1).padStart(4, "0")}`;

    await prisma.fixedAssetMaintenance.create({
      data: {
        maintenanceNo,
        fixedAssetId: assetId,
        serviceType,
        serviceDate,
        cost: cost ?? 0,
        provider,
        meterReading,
        nextServiceDue,
        performedBy,
        workOrderRef,
        description,
        partsReplaced,
        status: "COMPLETED",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RECORD_ASSET_MAINTENANCE",
        entity: "FixedAsset",
        entityId: assetId,
        changes: {
          maintenanceNo,
          serviceType,
          cost,
          provider,
          recordedBy: auth.username || "System",
        },
      },
    });

    revalidatePath("/fixed-assets");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to record asset maintenance." };
  }
}

export async function recordFixedAssetDisposal(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FINANCE", "DELETE", "FIN_MANAGE_ASSETS");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to record asset disposal." };
    }

    const assetId = formData.get("assetId") as string;
    const disposalMethod = (formData.get("disposalMethod") as string) || "PUBLIC_AUCTION_SALE";
    const conditionReason = (formData.get("conditionReason") as string) || "OBSOLETE_SURPLUS";
    const committeeRecommendation = (formData.get("committeeRecommendation") as string) || "Approved for statutory disposal";
    const realizedSalePrice = Number(formData.get("realizedSalePrice") || 0);
    const buyerName = (formData.get("buyerName") as string) || null;
    const buyerTin = (formData.get("buyerTin") as string) || null;
    const remarks = (formData.get("remarks") as string) || null;

    if (!assetId) {
      return { success: false, message: "Asset ID is required." };
    }

    const asset = await prisma.fixedAsset.findUnique({
      where: { id: assetId },
    });

    if (!asset) {
      return { success: false, message: "Fixed asset not found." };
    }

    const cost = Number(asset.purchaseValue);
    const salvage = Number(asset.salvageValue || 0);
    const rate = Number(asset.depreciationRate);
    const purchaseDate = new Date(asset.purchaseDate);
    const now = new Date();
    const elapsedYears = Math.max(0, (now.getTime() - purchaseDate.getTime()) / (365.25 * 24 * 3600 * 1000));
    const annualDepr = (cost - salvage) * (rate / 100);
    const accumDepr = Math.min(cost - salvage, annualDepr * elapsedYears);
    const netBookValue = Math.max(salvage, cost - accumDepr);

    const netProfitLoss = realizedSalePrice - netBookValue;

    const count = await prisma.disposalRecord.count();
    const year = new Date().getFullYear();
    const disposalNo = `DISP-${year}-FA-${String(count + 1).padStart(4, "0")}`;

    await prisma.$transaction([
      prisma.disposalRecord.create({
        data: {
          disposalNo,
          formCode: "MODEL MD-01",
          docRef: "OF/TNT/MAT/035",
          issueNo: "01 • 2026",
          itemCategory: "FIXED_ASSET",
          itemName: asset.name,
          fixedAssetId: asset.id,
          quantity: 1,
          uom: "unit",
          acquisitionCost: cost,
          bookValue: netBookValue,
          conditionReason,
          disposalMethod,
          committeeRecommendation,
          boardApprovalStatus: "DIRECTOR_APPROVED",
          reservePrice: netBookValue,
          realizedSalePrice,
          buyerName,
          buyerTin,
          netDisposalProfitLoss: netProfitLoss,
          disposalDate: now,
          executedDate: now,
          remarks,
        },
      }),
      prisma.fixedAsset.update({
        where: { id: assetId },
        data: {
          status: disposalMethod === "PUBLIC_AUCTION_SALE" ? "SOLD" : "RETIRED",
        },
      }),
      prisma.auditLog.create({
        data: {
          action: "DISPOSE_FIXED_ASSET",
          entity: "FixedAsset",
          entityId: assetId,
          changes: {
            disposalNo,
            realizedSalePrice,
            netBookValue,
            netProfitLoss,
            disposedBy: auth.username || "System",
          },
        },
      }),
    ]);

    // Automated Balanced General Ledger Posting for Capital Asset Disposal
    try {
      const glDisposalRef = `GL-DISP-${disposalNo}`;

      await Promise.all([
        prisma.account.upsert({
          where: { accountCode: "1000" },
          update: {},
          create: {
            accountCode: "1000",
            accountName: "Cash in Bank (Commercial Bank of Ethiopia)",
            type: "ASSET",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "1700" },
          update: {},
          create: {
            accountCode: "1700",
            accountName: "Fixed Assets & Capital Equipment at Cost",
            type: "ASSET",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "1750" },
          update: {},
          create: {
            accountCode: "1750",
            accountName: "Accumulated Depreciation - Fixed Assets",
            type: "ASSET",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "7100" },
          update: {},
          create: {
            accountCode: "7100",
            accountName: "Statutory Gain on Disposal of Capital Assets",
            type: "REVENUE",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "8100" },
          update: {},
          create: {
            accountCode: "8100",
            accountName: "Statutory Loss on Disposal of Capital Assets",
            type: "EXPENSE",
          },
        }),
      ]);

      const [bankAcc, assetCostAcc, accumDeprAcc, gainAcc, lossAcc] = await Promise.all([
        prisma.account.findUnique({ where: { accountCode: "1000" } }),
        prisma.account.findUnique({ where: { accountCode: "1700" } }),
        prisma.account.findUnique({ where: { accountCode: "1750" } }),
        prisma.account.findUnique({ where: { accountCode: "7100" } }),
        prisma.account.findUnique({ where: { accountCode: "8100" } }),
      ]);

      const dispTxns: any[] = [];

      // DR: Cash/Bank for Realized Sale Proceeds
      if (bankAcc && realizedSalePrice > 0) {
        dispTxns.push(
          prisma.transaction.create({
            data: {
              accountId: bankAcc.id,
              transactionDate: now,
              type: "DEBIT",
              amount: realizedSalePrice,
              description: `Disposal ${disposalNo}: Auction Proceeds for ${asset.name} (${asset.assetCode})`,
              reference: glDisposalRef,
            },
          })
        );
      }

      // DR: Remove Accumulated Depreciation
      if (accumDeprAcc && accumDepr > 0) {
        dispTxns.push(
          prisma.transaction.create({
            data: {
              accountId: accumDeprAcc.id,
              transactionDate: now,
              type: "DEBIT",
              amount: accumDepr,
              description: `Disposal ${disposalNo}: Clear Accum. Depreciation for ${asset.assetCode}`,
              reference: glDisposalRef,
            },
          })
        );
      }

      // CR: Remove Historical Asset Cost
      if (assetCostAcc && cost > 0) {
        dispTxns.push(
          prisma.transaction.create({
            data: {
              accountId: assetCostAcc.id,
              transactionDate: now,
              type: "CREDIT",
              amount: cost,
              description: `Disposal ${disposalNo}: Deregister Asset Cost for ${asset.name}`,
              reference: glDisposalRef,
            },
          })
        );
      }

      // Gain or Loss
      if (netProfitLoss > 0 && gainAcc) {
        dispTxns.push(
          prisma.transaction.create({
            data: {
              accountId: gainAcc.id,
              transactionDate: now,
              type: "CREDIT",
              amount: netProfitLoss,
              description: `Disposal ${disposalNo}: Net Statutory Gain on Sale`,
              reference: glDisposalRef,
            },
          })
        );
      } else if (netProfitLoss < 0 && lossAcc) {
        dispTxns.push(
          prisma.transaction.create({
            data: {
              accountId: lossAcc.id,
              transactionDate: now,
              type: "DEBIT",
              amount: Math.abs(netProfitLoss),
              description: `Disposal ${disposalNo}: Net Statutory Loss on Disposal / Scrap`,
              reference: glDisposalRef,
            },
          })
        );
      }

      await Promise.all(dispTxns);
    } catch (dispGlErr) {
      console.warn("Could not post GL transactions for asset disposal:", dispGlErr);
    }

    revalidatePath("/fixed-assets");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to record asset disposal." };
  }
}
