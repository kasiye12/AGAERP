"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createTaxConfig(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const code = (formData.get("code") as string)?.trim().toUpperCase();
    const name = (formData.get("name") as string)?.trim();
    const nameAmharic = (formData.get("nameAmharic") as string)?.trim() || null;
    const rateStr = formData.get("rate") as string;
    const taxType = (formData.get("taxType") as string) || "VAT";
    const applicableTo = (formData.get("applicableTo") as string) || "ALL";
    const thresholdStr = formData.get("thresholdAmount") as string;
    const isStatutory = formData.get("isStatutory") === "true";
    const legalArticle = (formData.get("legalArticle") as string)?.trim() || null;
    const description = (formData.get("description") as string)?.trim() || null;

    if (!code || !name || !rateStr) {
      return { success: false, message: "Tax code, name, and rate percentage are required." };
    }

    const rate = parseFloat(rateStr);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      return { success: false, message: "Please provide a valid rate percentage between 0 and 100%." };
    }

    const thresholdAmount = thresholdStr ? parseFloat(thresholdStr) : 0;

    const existing = await prisma.taxConfig.findUnique({
      where: { code },
    });
    if (existing) {
      return { success: false, message: `A tax configuration with code '${code}' already exists.` };
    }

    const tax = await prisma.taxConfig.create({
      data: {
        code,
        name,
        nameAmharic,
        rate,
        taxType,
        applicableTo,
        thresholdAmount: isNaN(thresholdAmount) ? 0 : thresholdAmount,
        isStatutory,
        legalArticle,
        description,
        isActive: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_TAX_CONFIG",
        entity: "TaxConfig",
        entityId: tax.id,
        changes: {
          code,
          name,
          rate,
          taxType,
          isStatutory,
        },
      },
    });

    revalidatePath("/settings/taxes");
    revalidatePath("/procurement/orders");
    revalidatePath("/procurement/quotations");
    revalidatePath("/finance/payables");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create tax configuration." };
  }
}

export async function updateTaxConfig(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const id = formData.get("id") as string;
    const name = (formData.get("name") as string)?.trim();
    const nameAmharic = (formData.get("nameAmharic") as string)?.trim() || null;
    const rateStr = formData.get("rate") as string;
    const taxType = (formData.get("taxType") as string) || "VAT";
    const applicableTo = (formData.get("applicableTo") as string) || "ALL";
    const thresholdStr = formData.get("thresholdAmount") as string;
    const isStatutory = formData.get("isStatutory") === "true";
    const legalArticle = (formData.get("legalArticle") as string)?.trim() || null;
    const description = (formData.get("description") as string)?.trim() || null;
    const isActive = formData.get("isActive") === "true";

    if (!id || !name || !rateStr) {
      return { success: false, message: "ID, name, and rate percentage are required." };
    }

    const rate = parseFloat(rateStr);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      return { success: false, message: "Please provide a valid rate percentage between 0 and 100%." };
    }

    const thresholdAmount = thresholdStr ? parseFloat(thresholdStr) : 0;

    const updated = await prisma.taxConfig.update({
      where: { id },
      data: {
        name,
        nameAmharic,
        rate,
        taxType,
        applicableTo,
        thresholdAmount: isNaN(thresholdAmount) ? 0 : thresholdAmount,
        isStatutory,
        legalArticle,
        description,
        isActive,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_TAX_CONFIG",
        entity: "TaxConfig",
        entityId: updated.id,
        changes: {
          code: updated.code,
          name,
          rate,
          isActive,
        },
      },
    });

    revalidatePath("/settings/taxes");
    revalidatePath("/procurement/orders");
    revalidatePath("/procurement/quotations");
    revalidatePath("/finance/payables");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update tax configuration." };
  }
}

export async function toggleTaxStatus(id: string, currentState: boolean): Promise<{ success: boolean; message?: string }> {
  try {
    const updated = await prisma.taxConfig.update({
      where: { id },
      data: { isActive: !currentState },
    });

    await prisma.auditLog.create({
      data: {
        action: "TOGGLE_TAX_STATUS",
        entity: "TaxConfig",
        entityId: updated.id,
        changes: {
          code: updated.code,
          isActive: !currentState,
        },
      },
    });

    revalidatePath("/settings/taxes");
    revalidatePath("/procurement/orders");
    revalidatePath("/procurement/quotations");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to toggle tax status." };
  }
}
