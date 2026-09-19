"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function openLetterOfCredit(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const lcNumber = (formData.get("lcNumber") as string)?.trim().toUpperCase();
    const bankName = (formData.get("bankName") as string)?.trim();
    const amountStr = formData.get("amount") as string;
    const currency = (formData.get("currency") as string) || "USD";
    const issueDateStr = formData.get("issueDate") as string;
    const expiryDateStr = formData.get("expiryDate") as string;

    if (!lcNumber || !bankName || !amountStr || !issueDateStr || !expiryDateStr) {
      return { success: false, message: "Please fill in all mandatory Letter of Credit fields." };
    }

    const amount = parseFloat(amountStr);
    const issueDate = new Date(issueDateStr);
    const expiryDate = new Date(expiryDateStr);

    const lc = await prisma.letterOfCredit.create({
      data: {
        lcNumber,
        bankName,
        amount,
        currency,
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

export async function createShipment(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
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
