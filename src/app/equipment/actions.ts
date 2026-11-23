"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import {
  validateFormData,
  RegisterEquipmentSchema,
  UpdateEquipmentSchema,
} from "@/lib/validation";

export async function registerEquipment(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "CREATE", "EQP_MANAGE_ASSETS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(RegisterEquipmentSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      equipmentCode,
      name,
      category,
      plateNumber,
      purchaseDate: purchaseDateStr,
      status,
      model,
      serialNumber,
      engineNumber,
      chassisNumber,
      manufacturingYear,
      brand,
      capacity,
      fuelType,
      ownership,
    } = validation.data;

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
        plateNumber: plateNumber || null,
        purchaseDate,
        status,
        model: model || null,
        serialNumber: serialNumber || null,
        engineNumber: engineNumber || null,
        chassisNumber: chassisNumber || null,
        manufacturingYear: manufacturingYear ? Number(manufacturingYear) : null,
        brand: brand || null,
        capacity: capacity || null,
        fuelType: fuelType || "DIESEL",
        ownership: ownership || "OWNED",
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
          model,
          serialNumber,
          engineNumber,
          chassisNumber,
          manufacturingYear,
          brand,
          capacity,
          fuelType,
          ownership,
        },
      },
    });

    revalidatePath("/equipment");
    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment/reports");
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
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_MANAGE_ASSETS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (!id || typeof id !== "string") {
      return { success: false, message: "Valid Equipment ID is required." };
    }

    const validation = validateFormData(UpdateEquipmentSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      name,
      category,
      plateNumber,
      purchaseDate: purchaseDateStr,
      status,
      model,
      serialNumber,
      engineNumber,
      chassisNumber,
      manufacturingYear,
      brand,
      capacity,
      fuelType,
      ownership,
    } = validation.data;

    const purchaseDate = purchaseDateStr ? new Date(purchaseDateStr) : null;

    const updated = await prisma.equipment.update({
      where: { id },
      data: {
        name,
        category: category || "Heavy Earthmoving",
        plateNumber: plateNumber || null,
        purchaseDate,
        status,
        model: model || null,
        serialNumber: serialNumber || null,
        engineNumber: engineNumber || null,
        chassisNumber: chassisNumber || null,
        manufacturingYear: manufacturingYear ? Number(manufacturingYear) : null,
        brand: brand || null,
        capacity: capacity || null,
        fuelType: fuelType || "DIESEL",
        ownership: ownership || "OWNED",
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
          model,
          serialNumber,
          engineNumber,
          chassisNumber,
          manufacturingYear,
          brand,
          capacity,
          fuelType,
          ownership,
        },
      },
    });

    revalidatePath("/equipment");
    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment/reports");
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
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "UPDATE", "EQP_MANAGE_ASSETS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (!id) {
      return { success: false, message: "Equipment ID is required." };
    }

    const validStatuses = ["AVAILABLE", "DEPLOYED", "MAINTENANCE", "RETIRED", "IDLE"];
    if (!validStatuses.includes(newStatus)) {
      return { success: false, message: `Invalid status: must be one of ${validStatuses.join(", ")}.` };
    }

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
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_MANAGE_ASSETS");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (!id || typeof id !== "string") {
      return { success: false, message: "Valid Equipment ID is required." };
    }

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
