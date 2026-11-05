"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { validateFormData, OpenLetterOfCreditSchema } from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { computeForexVariance } from "@/lib/multiCurrency";

export async function openLetterOfCredit(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "IMPORT_EXPORT", "CREATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to open Letter of Credit." };
    }

    const vResult = validateFormData(OpenLetterOfCreditSchema, formData);
    if (!vResult.success) {
      return { success: false, message: vResult.error };
    }

    const { lcNumber, bankName, amount, currency, issueDate: issueDateStr, expiryDate: expiryDateStr } = vResult.data;
    const issueDate = new Date(issueDateStr);
    const expiryDate = new Date(expiryDateStr);

    const exchangeRateRaw = parseFloat(formData.get("exchangeRate") as string);
    const exchangeRate = isNaN(exchangeRateRaw) || exchangeRateRaw <= 0 ? 135.50 : exchangeRateRaw;
    const marginPctRaw = parseFloat(formData.get("marginPercentage") as string);
    const marginPercentage = isNaN(marginPctRaw) || marginPctRaw < 0 ? 30.00 : marginPctRaw;
    const marginAmountEtb = (amount * exchangeRate * marginPercentage) / 100;
    const supplierName = (formData.get("supplierName") as string)?.trim() || null;
    const nbePermitNo = (formData.get("nbePermitNo") as string)?.trim() || null;
    const incoterms = (formData.get("incoterms") as string)?.trim() || "FOB";
    const portOfLoading = (formData.get("portOfLoading") as string)?.trim() || "Djibouti Port";

    const lc = await prisma.letterOfCredit.create({
      data: {
        lcNumber,
        bankName,
        amount,
        currency,
        exchangeRate,
        marginPercentage,
        marginAmountEtb,
        supplierName,
        nbePermitNo,
        incoterms,
        portOfLoading,
        issueDate,
        expiryDate,
        status: "OPEN",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "OPEN_LETTER_OF_CREDIT",
        entity: "LetterOfCredit",
        entityId: lc.id,
        changes: {
          lcNumber,
          bankName,
          amount,
          currency,
          exchangeRate,
          marginAmountEtb,
        },
      },
    });

    revalidatePath("/import-export");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to open Letter of Credit." };
  }
}

export async function updateLCStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "IMPORT_EXPORT", "UPDATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to update LC status." };
    }

    const lcId = formData.get("lcId") as string;
    const status = formData.get("status") as string;

    if (!lcId || !status) {
      return { success: false, message: "Missing LC ID or status." };
    }

    const lc = await prisma.letterOfCredit.update({
      where: { id: lcId },
      data: { status },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_LC_STATUS",
        entity: "LetterOfCredit",
        entityId: lc.id,
        changes: {
          lcNumber: lc.lcNumber,
          status,
        },
      },
    });

    revalidatePath("/import-export");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update LC status." };
  }
}

export async function deleteLetterOfCredit(lcId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "IMPORT_EXPORT", "DELETE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to delete Letter of Credit." };
    }

    if (!lcId) {
      return { success: false, message: "LC ID is required." };
    }

    // Unlink any shipments first
    await prisma.shipment.updateMany({
      where: { lcId },
      data: { lcId: null },
    });

    const lc = await prisma.letterOfCredit.delete({
      where: { id: lcId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_LETTER_OF_CREDIT",
        entity: "LetterOfCredit",
        entityId: lc.id,
        changes: {
          lcNumber: lc.lcNumber,
          bankName: lc.bankName,
          amount: Number(lc.amount),
          currency: lc.currency,
        },
      },
    });

    revalidatePath("/import-export");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete Letter of Credit." };
  }
}

export async function createShipment(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "IMPORT_EXPORT", "CREATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to create shipment." };
    }

    const lcId = (formData.get("lcId") as string) || null;
    const trackingNumber = (formData.get("trackingNumber") as string)?.trim().toUpperCase();
    const origin = (formData.get("origin") as string)?.trim();
    const destination = (formData.get("destination") as string)?.trim();
    const etaStr = formData.get("eta") as string;
    const status = (formData.get("status") as string) || "IN_TRANSIT";

    if (!trackingNumber || !origin || !destination) {
      return { success: false, message: "Please fill in all mandatory shipment fields." };
    }

    const eta = etaStr ? new Date(etaStr) : null;

    const shipment = await prisma.shipment.create({
      data: {
        trackingNumber,
        origin,
        destination,
        eta,
        status,
        lcId: lcId && lcId !== "NONE" ? lcId : null,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_SHIPMENT",
        entity: "Shipment",
        entityId: shipment.id,
        changes: {
          trackingNumber,
          origin,
          destination,
          status,
          lcId,
        },
      },
    });

    revalidatePath("/import-export");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create shipment consignment." };
  }
}

export async function updateShipmentStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "IMPORT_EXPORT", "UPDATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to update shipment status." };
    }

    const shipmentId = formData.get("shipmentId") as string;
    const status = formData.get("status") as string;
    const etaStr = formData.get("eta") as string;

    if (!shipmentId || !status) {
      return { success: false, message: "Missing shipment ID or status." };
    }

    const eta = etaStr ? new Date(etaStr) : undefined;

    const shipment = await prisma.shipment.update({
      where: { id: shipmentId },
      data: {
        status,
        ...(eta !== undefined ? { eta } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_SHIPMENT_STATUS",
        entity: "Shipment",
        entityId: shipment.id,
        changes: {
          trackingNumber: shipment.trackingNumber,
          status,
        },
      },
    });

    revalidatePath("/import-export");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update shipment status." };
  }
}

export async function deleteShipment(shipmentId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "IMPORT_EXPORT", "DELETE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to delete shipment." };
    }

    if (!shipmentId) {
      return { success: false, message: "Shipment ID is required." };
    }

    const shipment = await prisma.shipment.delete({
      where: { id: shipmentId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_SHIPMENT",
        entity: "Shipment",
        entityId: shipment.id,
        changes: {
          trackingNumber: shipment.trackingNumber,
          origin: shipment.origin,
          destination: shipment.destination,
        },
      },
    });

    revalidatePath("/import-export");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete shipment." };
  }
}

export async function recordExchangeRate(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "IMPORT_EXPORT", "UPDATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to record exchange rate." };
    }

    const currency = (formData.get("currency") as string)?.toUpperCase();
    const bankSource = (formData.get("bankSource") as string)?.trim() || "Commercial Bank of Ethiopia (CBE)";
    const buyingRateRaw = parseFloat(formData.get("buyingRate") as string);
    const sellingRateRaw = parseFloat(formData.get("sellingRate") as string);
    const midRateRaw = parseFloat(formData.get("midRate") as string);
    const notes = (formData.get("notes") as string)?.trim() || null;

    if (!currency || isNaN(buyingRateRaw) || isNaN(sellingRateRaw) || buyingRateRaw <= 0 || sellingRateRaw <= 0) {
      return { success: false, message: "Valid currency, buying rate, and selling rate are required." };
    }

    const midRate = isNaN(midRateRaw) || midRateRaw <= 0 ? (buyingRateRaw + sellingRateRaw) / 2 : midRateRaw;
    const today = new Date();
    const rateDateEth = formatEthiopianDate(today, "short");

    const rate = await prisma.exchangeRate.create({
      data: {
        currency,
        bankSource,
        buyingRate: buyingRateRaw,
        sellingRate: sellingRateRaw,
        midRate,
        rateDate: today,
        rateDateEth,
        isOfficialNbe: true,
        notes,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "RECORD_EXCHANGE_RATE",
        entity: "ExchangeRate",
        entityId: rate.id,
        changes: {
          currency,
          buyingRate: buyingRateRaw,
          sellingRate: sellingRateRaw,
          midRate,
        },
      },
    });

    revalidatePath("/import-export");
    revalidatePath("/finance");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to record exchange rate." };
  }
}

export async function settleLetterOfCredit(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const authCheck = await requireModulePermission(undefined, "IMPORT_EXPORT", "UPDATE");
    if (!authCheck.allowed) {
      return { success: false, message: authCheck.message || "Unauthorized to settle Letter of Credit." };
    }

    const lcId = formData.get("lcId") as string;
    const settlementRateRaw = parseFloat(formData.get("settlementRate") as string);
    const customsDeclarationNo = (formData.get("customsDeclarationNo") as string)?.trim() || null;

    if (!lcId || isNaN(settlementRateRaw) || settlementRateRaw <= 0) {
      return { success: false, message: "Valid LC ID and settlement exchange rate are required." };
    }

    const lc = await prisma.letterOfCredit.findUnique({
      where: { id: lcId },
    });

    if (!lc) {
      return { success: false, message: "Letter of Credit not found." };
    }

    const amount = Number(lc.amount);
    const openRate = Number(lc.exchangeRate || 135.50);
    const forex = computeForexVariance(amount, openRate, settlementRateRaw);
    const realizedForexDeltaEtb = forex.deltaEtb * (forex.isGain ? 1 : -1);

    await prisma.letterOfCredit.update({
      where: { id: lcId },
      data: {
        status: "SETTLED",
        settlementRate: settlementRateRaw,
        realizedForexDeltaEtb,
        customsDeclarationNo,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "SETTLE_LETTER_OF_CREDIT",
        entity: "LetterOfCredit",
        entityId: lc.id,
        changes: {
          lcNumber: lc.lcNumber,
          amount,
          openRate,
          settlementRate: settlementRateRaw,
          realizedForexDeltaEtb,
        },
      },
    });

    revalidatePath("/import-export");
    revalidatePath("/finance");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to settle Letter of Credit." };
  }
}
