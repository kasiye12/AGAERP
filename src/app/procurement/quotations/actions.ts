"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createQuotation(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const prId = formData.get("prId") as string;
    const supplierId = formData.get("supplierId") as string;
    let quotationNo = (formData.get("quotationNo") as string)?.trim();
    const deliveryTimeDaysStr = formData.get("deliveryTimeDays") as string;
    const paymentTerms = (formData.get("paymentTerms") as string) || "30_DAYS_CREDIT";
    const warrantyPeriod = (formData.get("warrantyPeriod") as string)?.trim() || null;
    const taxConfigId = (formData.get("taxConfigId") as string)?.trim() || null;
    const itemsJson = formData.get("itemsJson") as string;

    if (!prId || !supplierId || !itemsJson) {
      return { success: false, message: "Purchase Requisition, Supplier, and quoted line items are required." };
    }

    const items: Array<{
      materialId: string;
      quantity: number;
      unitPrice: number;
      brandOrigin?: string;
    }> = JSON.parse(itemsJson);

    if (!items || items.length === 0) {
      return { success: false, message: "At least one quoted line item is required." };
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

    const subtotal = items.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
    const taxAmount = (subtotal * taxRate) / 100;
    const grandTotal = subtotal + taxAmount;
    const deliveryTimeDays = deliveryTimeDaysStr ? parseInt(deliveryTimeDaysStr, 10) : 7;

    const quote = await prisma.$transaction(async (tx) => {
      const created = await tx.quotation.create({
        data: {
          quotationNo,
          prId,
          supplierId,
          quotationDate: new Date(),
          deliveryTimeDays: isNaN(deliveryTimeDays) ? 7 : deliveryTimeDays,
          paymentTerms,
          warrantyPeriod,
          subtotal,
          taxConfigId: taxConfigId || null,
          taxRate,
          taxAmount,
          grandTotal,
          status: "PENDING_EVALUATION",
          items: {
            create: items.map((it) => ({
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
    const targetQuote = await prisma.quotation.findUnique({
      where: { id: quotationId },
      include: { supplier: true, purchaseRequisition: true },
    });

    if (!targetQuote) {
      return { success: false, message: "Quotation not found." };
    }

    // Weighted composite score under FDRE Procurement Directive No. 433/2021:
    // Technical (40%), Commercial (40%), Delivery / Reliability (20%)
    const totalScore = technicalScore * 0.4 + commercialScore * 0.4 + deliveryScore * 0.2;

    await prisma.$transaction(async (tx) => {
      // 1. Mark this quotation as winning bid
      await tx.quotation.update({
        where: { id: quotationId },
        data: {
          technicalScore,
          commercialScore,
          deliveryScore,
          totalScore,
          evaluationRemarks: remarks,
          isWinningBid: true,
          status: "ACCEPTED_WINNER",
        },
      });

      // 2. Reject other competing bids for this PR
      await tx.quotation.updateMany({
        where: {
          prId: targetQuote.prId,
          id: { not: quotationId },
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
        entityId: quotationId,
        changes: {
          quotationNo: targetQuote.quotationNo,
          supplier: targetQuote.supplier.name,
          prNumber: targetQuote.purchaseRequisition.prNumber,
          totalScore,
          remarks,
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
