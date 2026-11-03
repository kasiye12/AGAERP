"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";
import {
  validateFormData,
  validateInput,
  CreateQuotationSchema,
  UpdateQuotationSchema,
  EvaluateAndAwardQuotationSchema,
} from "@/lib/validation";

export async function createQuotation(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "CREATE", "PRC_MANAGE_QUOTATIONS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(CreateQuotationSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      prId,
      supplierId,
      deliveryTimeDays,
      paymentTerms,
      warrantyPeriod,
      taxConfigId,
      itemsJson,
    } = vResult.data;

    let quotationNo = vResult.data.quotationNo;

    if (prId) {
      const pr = await prisma.purchaseRequisition.findUnique({
        where: { id: prId },
        select: { projectId: true },
      });
      if (pr?.projectId) {
        const taskAccess = await requireProjectTaskAccess(auth.userId || "", pr.projectId, "PURCHASE_REQUESTS");
        if (!taskAccess.allowed) {
          return { success: false, message: taskAccess.message };
        }
      }
    }

    let items: Array<{
      materialId: string;
      quantity: number;
      unitPrice: number;
      brandOrigin?: string;
    }> = [];

    try {
      items = JSON.parse(itemsJson);
    } catch {
      return { success: false, message: "Invalid JSON format for quotation line items." };
    }

    if (!Array.isArray(items) || items.length === 0) {
      return { success: false, message: "At least one quoted line item is required." };
    }

    const validItems = items.filter((it) => it.quantity > 0 && it.unitPrice >= 0 && it.materialId);
    if (validItems.length === 0) {
      return { success: false, message: "All quoted items must specify a material, positive quantity, and valid unit price." };
    }

    if (!quotationNo) {
      const year = new Date().getFullYear();
      const count = await prisma.quotation.count();
      quotationNo = `QT-${year}-${String(count + 1).padStart(4, "0")}`;
    }

    // Lookup Tax Configuration
    let taxRate = 15.0; // Default VAT 15%
    if (taxConfigId) {
      const taxConfig = await prisma.taxConfig.findUnique({
        where: { id: taxConfigId },
      });
      if (taxConfig) {
        taxRate = Number(taxConfig.rate);
      }
    }

    const subtotal = validItems.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
    const taxAmount = (subtotal * taxRate) / 100;
    const grandTotal = subtotal + taxAmount;

    const quote = await prisma.$transaction(async (tx) => {
      const created = await tx.quotation.create({
        data: {
          quotationNo,
          prId,
          supplierId,
          quotationDate: new Date(),
          deliveryTimeDays: deliveryTimeDays ?? 7,
          paymentTerms: paymentTerms || "30_DAYS_CREDIT",
          warrantyPeriod,
          subtotal,
          taxConfigId: taxConfigId || null,
          taxRate,
          taxAmount,
          grandTotal,
          status: "PENDING_EVALUATION",
          items: {
            create: validItems.map((it) => ({
              materialId: it.materialId,
              quantity: it.quantity,
              unitPrice: it.unitPrice,
              totalPrice: (it.quantity || 0) * (it.unitPrice || 0),
              brandOrigin: it.brandOrigin || null,
            })),
          },
        },
        include: {
          supplier: true,
          purchaseRequisition: true,
        },
      });

      return created;
    });

    await prisma.auditLog.create({
      data: {
        action: "RECORD_SUPPLIER_QUOTATION",
        entity: "Quotation",
        entityId: quote.id,
        changes: {
          quotationNo,
          supplier: quote.supplier.name,
          prNumber: quote.purchaseRequisition.prNumber,
          grandTotal,
        },
      },
    });

    revalidatePath("/procurement/quotations");
    revalidatePath("/procurement/requisitions");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to record quotation." };
  }
}

export async function updateQuotation(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "UPDATE", "PRC_MANAGE_QUOTATIONS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateFormData(UpdateQuotationSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      id,
      quotationNo,
      supplierId,
      deliveryTimeDays,
      paymentTerms,
      warrantyPeriod,
      taxConfigId,
      itemsJson,
    } = vResult.data;

    const existingQuote = await prisma.quotation.findUnique({
      where: { id },
      include: {
        purchaseOrders: { select: { id: true, poNumber: true } },
        items: true,
        purchaseRequisition: true,
        supplier: true,
      },
    });

    if (!existingQuote) {
      return { success: false, message: "Quotation not found." };
    }

    const isAdmin =
      auth.roleName?.toLowerCase().includes("administrator") ||
      auth.roleName?.toLowerCase().includes("director");

    if (existingQuote.purchaseOrders.length > 0 && !isAdmin) {
      return {
        success: false,
        message: `Cannot modify Quotation ${existingQuote.quotationNo} because it has linked Purchase Orders (${existingQuote.purchaseOrders.map((p) => p.poNumber).join(", ")}). Only an administrator may amend awarded bids.`,
      };
    }

    // Determine Tax Rate
    let taxRate = Number(existingQuote.taxRate);
    if (taxConfigId && taxConfigId !== existingQuote.taxConfigId) {
      const taxConfig = await prisma.taxConfig.findUnique({
        where: { id: taxConfigId },
      });
      if (taxConfig) {
        taxRate = Number(taxConfig.rate);
      }
    }

    let parsedItems: Array<{
      materialId: string;
      quantity: number;
      unitPrice: number;
      brandOrigin?: string;
    }> | null = null;

    if (itemsJson) {
      try {
        const items = JSON.parse(itemsJson);
        if (Array.isArray(items) && items.length > 0) {
          parsedItems = items.filter((it) => it.quantity > 0 && it.unitPrice >= 0 && it.materialId);
        }
      } catch {
        return { success: false, message: "Invalid JSON format for line items." };
      }
    }

    let subtotal = Number(existingQuote.subtotal);
    let taxAmount = Number(existingQuote.taxAmount);
    let grandTotal = Number(existingQuote.grandTotal);

    if (parsedItems && parsedItems.length > 0) {
      subtotal = parsedItems.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
      taxAmount = (subtotal * taxRate) / 100;
      grandTotal = subtotal + taxAmount;
    } else if (taxRate !== Number(existingQuote.taxRate)) {
      taxAmount = (subtotal * taxRate) / 100;
      grandTotal = subtotal + taxAmount;
    }

    await prisma.$transaction(async (tx) => {
      await tx.quotation.update({
        where: { id },
        data: {
          quotationNo: quotationNo || undefined,
          supplierId: supplierId || undefined,
          deliveryTimeDays: deliveryTimeDays ?? undefined,
          paymentTerms: paymentTerms || undefined,
          warrantyPeriod: warrantyPeriod !== undefined ? warrantyPeriod : undefined,
          taxConfigId: taxConfigId || undefined,
          taxRate,
          taxAmount,
          subtotal,
          grandTotal,
        },
      });

      if (parsedItems && parsedItems.length > 0) {
        await tx.quotationItem.deleteMany({
          where: { quotationId: id },
        });

        await tx.quotationItem.createMany({
          data: parsedItems.map((it) => ({
            quotationId: id,
            materialId: it.materialId,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            totalPrice: (it.quantity || 0) * (it.unitPrice || 0),
            brandOrigin: it.brandOrigin || null,
          })),
        });
      }
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SUPPLIER_QUOTATION",
        entity: "Quotation",
        entityId: id,
        changes: {
          quotationNo: existingQuote.quotationNo,
          grandTotal,
          itemsCount: parsedItems ? parsedItems.length : existingQuote.items.length,
        },
      },
    });

    revalidatePath("/procurement/quotations");
    revalidatePath("/procurement/requisitions");
    revalidatePath("/procurement/orders");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update quotation." };
  }
}

export async function deleteQuotation(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "DELETE", "PRC_MANAGE_QUOTATIONS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    if (!id) {
      return { success: false, message: "Valid Quotation ID is required." };
    }

    const quote = await prisma.quotation.findUnique({
      where: { id },
      include: {
        purchaseOrders: { select: { id: true, poNumber: true } },
        purchaseRequisition: true,
      },
    });

    if (!quote) {
      return { success: false, message: "Quotation not found." };
    }

    if (quote.purchaseOrders.length > 0) {
      return {
        success: false,
        message: `Cannot delete Quotation ${quote.quotationNo} because Purchase Order (${quote.purchaseOrders.map((p) => p.poNumber).join(", ")}) was already issued against it. Please cancel or delete the Purchase Order first.`,
      };
    }

    const isAdmin =
      auth.roleName?.toLowerCase().includes("administrator") ||
      auth.roleName?.toLowerCase().includes("director");

    if (quote.isWinningBid && !isAdmin) {
      return {
        success: false,
        message: `Quotation ${quote.quotationNo} is an awarded winning bid. Only an executive administrator may revoke and delete awarded quotations.`,
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.quotationItem.deleteMany({
        where: { quotationId: id },
      });
      await tx.quotation.delete({
        where: { id },
      });

      // If the deleted quote was the winning bid, check if other quotes exist for this PR
      if (quote.isWinningBid) {
        const remainingQuotes = await tx.quotation.findMany({
          where: { prId: quote.prId },
        });

        if (remainingQuotes.length === 0) {
          await tx.purchaseRequisition.update({
            where: { id: quote.prId },
            data: { status: "APPROVED" },
          });
        }
      }
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SUPPLIER_QUOTATION",
        entity: "Quotation",
        entityId: id,
        changes: {
          quotationNo: quote.quotationNo,
          prId: quote.prId,
          wasWinningBid: quote.isWinningBid,
        },
      },
    });

    revalidatePath("/procurement/quotations");
    revalidatePath("/procurement/requisitions");
    revalidatePath("/procurement/orders");
    revalidatePath("/procurement");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete quotation." };
  }
}

export async function evaluateAndAwardQuotation(
  quotationId: string,
  technicalScore: number,
  commercialScore: number,
  deliveryScore: number,
  remarks: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "PROCUREMENT", "APPROVE", "PRC_AWARD_QUOTATIONS");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const vResult = validateInput(EvaluateAndAwardQuotationSchema, {
      quotationId,
      technicalScore,
      commercialScore,
      deliveryScore,
      remarks,
    });
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const {
      quotationId: validQuoteId,
      technicalScore: tScore,
      commercialScore: cScore,
      deliveryScore: dScore,
      remarks: validRemarks,
    } = vResult.data;

    const targetQuote = await prisma.quotation.findUnique({
      where: { id: validQuoteId },
      include: { supplier: true, purchaseRequisition: true },
    });

    if (!targetQuote) {
      return { success: false, message: "Quotation not found." };
    }

    // Weighted composite score under FDRE Procurement Directive No. 433/2021:
    // Technical (40%), Commercial (40%), Delivery / Reliability (20%)
    const totalScore = tScore * 0.4 + cScore * 0.4 + dScore * 0.2;

    await prisma.$transaction(async (tx) => {
      // 1. Mark this quotation as winning bid
      await tx.quotation.update({
        where: { id: validQuoteId },
        data: {
          technicalScore: tScore,
          commercialScore: cScore,
          deliveryScore: dScore,
          totalScore,
          evaluationRemarks: validRemarks,
          isWinningBid: true,
          status: "ACCEPTED_WINNER",
        },
      });

      // 2. Reject other competing bids for this PR
      await tx.quotation.updateMany({
        where: {
          prId: targetQuote.prId,
          id: { not: validQuoteId },
        },
        data: {
          isWinningBid: false,
          status: "REJECTED",
        },
      });

      // 3. Update PR status
      await tx.purchaseRequisition.update({
        where: { id: targetQuote.prId },
        data: { status: "RFQ_GENERATED" },
      });
    });

    await prisma.auditLog.create({
      data: {
        action: "AWARD_WINNING_QUOTATION",
        entity: "Quotation",
        entityId: validQuoteId,
        changes: {
          quotationNo: targetQuote.quotationNo,
          supplier: targetQuote.supplier.name,
          prNumber: targetQuote.purchaseRequisition.prNumber,
          totalScore,
          remarks: validRemarks,
        },
      },
    });

    revalidatePath("/procurement/quotations");
    revalidatePath("/procurement/orders");
    revalidatePath("/procurement/requisitions");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to evaluate and award quotation." };
  }
}
