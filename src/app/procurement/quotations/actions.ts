"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  validateInput,
  CreateQuotationSchema,
  EvaluateAndAwardQuotationSchema,
} from "@/lib/validation";

export async function createQuotation(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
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
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to record quotation." };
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
