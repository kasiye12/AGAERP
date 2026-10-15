"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export interface ActualCostInput {
  id?: string;
  projectId: string;
  boqItemId?: string | null;
  costType: "labor" | "material" | "equipment" | "other";
  description: string;
  amount: number;
  costDate: string;
  vendor?: string | null;
  invoiceNumber?: string | null;
}

export async function saveActualCost(data: ActualCostInput) {
  try {
    if (!data.projectId) {
      return { success: false, error: "Project is required" };
    }
    if (!data.description || data.description.trim() === "") {
      return { success: false, error: "Description is required" };
    }
    if (!data.amount || data.amount <= 0) {
      return { success: false, error: "Amount must be greater than zero" };
    }

    const costDate = data.costDate ? new Date(data.costDate) : new Date();
    const boqItemId = data.boqItemId && data.boqItemId.trim() !== "" ? data.boqItemId : null;

    let result;
    if (data.id) {
      result = await prisma.actualCost.update({
        where: { id: data.id },
        data: {
          projectId: data.projectId,
          boqItemId,
          costType: data.costType,
          description: data.description.trim(),
          amount: data.amount,
          costDate,
          vendor: data.vendor?.trim() || null,
          invoiceNumber: data.invoiceNumber?.trim() || null,
        },
      });
    } else {
      result = await prisma.actualCost.create({
        data: {
          projectId: data.projectId,
          boqItemId,
          costType: data.costType,
          description: data.description.trim(),
          amount: data.amount,
          costDate,
          vendor: data.vendor?.trim() || null,
          invoiceNumber: data.invoiceNumber?.trim() || null,
        },
      });
    }

    revalidatePath("/actual-costs");
    revalidatePath("/actual-costs/variance");
    revalidatePath(`/projects/${data.projectId}`);
    if (boqItemId) {
      revalidatePath(`/boq-items/${boqItemId}`);
    }

    return { success: true, id: result.id };
  } catch (error: any) {
    console.error("Error saving actual cost:", error);
    return { success: false, error: error.message || "Failed to save actual cost" };
  }
}

export async function deleteActualCost(id: string) {
  try {
    const existing = await prisma.actualCost.findUnique({
      where: { id },
      select: { projectId: true, boqItemId: true },
    });

    if (!existing) {
      return { success: false, error: "Cost record not found" };
    }

    await prisma.actualCost.delete({
      where: { id },
    });

    revalidatePath("/actual-costs");
    revalidatePath("/actual-costs/variance");
    revalidatePath(`/projects/${existing.projectId}`);
    if (existing.boqItemId) {
      revalidatePath(`/boq-items/${existing.boqItemId}`);
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting actual cost:", error);
    return { success: false, error: error.message || "Failed to delete cost record" };
  }
}
