"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function registerEquipment(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const equipmentCode = (formData.get("equipmentCode") as string)?.trim();
    const name = (formData.get("name") as string)?.trim();
    const category = (formData.get("category") as string) || "Heavy Earthmoving";
    const plateNumber = (formData.get("plateNumber") as string)?.trim() || null;
    const purchaseDateStr = formData.get("purchaseDate") as string;
    const status = (formData.get("status") as string) || "AVAILABLE";

    if (!equipmentCode || !name) {
      return { success: false, message: "Equipment code and name are required." };
    }

    const existing = await prisma.equipment.findUnique({
      where: { equipmentCode },
    });

    if (existing) {
      return {
        success: false,
        message: `Equipment with code "${equipmentCode}" already exists (${existing.name}).`,
      };
    }

    const purchaseDate = purchaseDateStr ? new Date(purchaseDateStr) : null;

    const eq = await prisma.equipment.create({
      data: {
        equipmentCode,
        name,
        category,
        plateNumber,
        purchaseDate,
        status,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REGISTER_EQUIPMENT",
        entity: "Equipment",
        entityId: eq.id,
        changes: {
          equipmentCode,
          name,
          category,
          plateNumber,
          status,
        },
      },
    });

    revalidatePath("/equipment");
    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment/maintenance");
    return {
      success: true,
      message: `Equipment "${equipmentCode} - ${name}" registered successfully.`,
    };
  } catch (error: any) {
    console.error("Error registering equipment:", error);
    return {
      success: false,
      message: error.message || "Failed to register equipment.",
    };
  }
}

export async function updateEquipment(
  id: string,
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const name = (formData.get("name") as string)?.trim();
    const category = (formData.get("category") as string) || "Heavy Earthmoving";
    const plateNumber = (formData.get("plateNumber") as string)?.trim() || null;
    const purchaseDateStr = formData.get("purchaseDate") as string;
    const status = (formData.get("status") as string) || "AVAILABLE";

    if (!name) {
      return { success: false, message: "Equipment name is required." };
    }

    const purchaseDate = purchaseDateStr ? new Date(purchaseDateStr) : null;

    const updated = await prisma.equipment.update({
      where: { id },
      data: {
        name,
        category,
        plateNumber,
        purchaseDate,
        status,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_EQUIPMENT",
        entity: "Equipment",
        entityId: id,
        changes: {
          name,
          category,
          plateNumber,
          status,
        },
      },
    });

    revalidatePath("/equipment");
    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment/maintenance");
    return {
      success: true,
      message: `Equipment "${updated.equipmentCode}" updated successfully.`,
    };
  } catch (error: any) {
    console.error("Error updating equipment:", error);
    return {
      success: false,
      message: error.message || "Failed to update equipment.",
    };
  }
}

export async function updateEquipmentStatus(
  id: string,
  newStatus: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const eq = await prisma.equipment.findUnique({
      where: { id },
      select: { equipmentCode: true, status: true },
    });

    if (!eq) {
      return { success: false, message: "Equipment not found." };
    }

    await prisma.equipment.update({
      where: { id },
      data: { status: newStatus },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_EQUIPMENT_STATUS",
        entity: "Equipment",
        entityId: id,
        changes: {
          previousStatus: eq.status,
          newStatus,
        },
      },
    });

    revalidatePath("/equipment");
    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment/maintenance");
    return {
      success: true,
      message: `Equipment ${eq.equipmentCode} status changed to ${newStatus}.`,
    };
  } catch (error: any) {
    console.error("Error updating equipment status:", error);
    return {
      success: false,
      message: error.message || "Failed to update status.",
    };
  }
}

export async function deleteEquipment(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const eq = await prisma.equipment.findUnique({
      where: { id },
      include: {
        deployments: true,
        jobCards: true,
      },
    });

    if (!eq) {
      return { success: false, message: "Equipment not found." };
    }

    if (eq.deployments.length > 0 || eq.jobCards.length > 0) {
      return {
        success: false,
        message: `Cannot delete equipment ${eq.equipmentCode} with deployment (${eq.deployments.length}) or maintenance job card (${eq.jobCards.length}) history.`,
      };
    }

    await prisma.equipment.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_EQUIPMENT",
        entity: "Equipment",
        entityId: id,
        changes: {
          equipmentCode: eq.equipmentCode,
          name: eq.name,
        },
      },
    });

    revalidatePath("/equipment");
    return {
      success: true,
      message: `Equipment ${eq.equipmentCode} deleted successfully.`,
    };
  } catch (error: any) {
    console.error("Error deleting equipment:", error);
    return {
      success: false,
      message: error.message || "Failed to delete equipment.",
    };
  }
}
