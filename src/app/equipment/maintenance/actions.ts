"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import {
  validateFormData,
  CreateMaintenanceJobCardSchema,
  AddServiceInputSchema,
} from "@/lib/validation";

export async function createJobCard(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "CREATE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(CreateMaintenanceJobCardSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { targetType, targetId, serviceType, complaint, mechanicName } = validation.data;

    const jobNumber = `JC-${Date.now().toString().slice(-6)}`;

    let equipmentId: string | null = null;
    let vehicleId: string | null = null;

    if (targetType === "EQUIPMENT") {
      equipmentId = targetId;
      await prisma.equipment.update({
        where: { id: targetId },
        data: { status: "MAINTENANCE" },
      });
    } else {
      vehicleId = targetId;
      await prisma.vehicle.update({
        where: { id: targetId },
        data: { status: "MAINTENANCE" },
      });
    }

    const jobCard = await prisma.jobCard.create({
      data: {
        jobNumber,
        equipmentId,
        vehicleId,
        serviceType,
        complaint: complaint.trim(),
        mechanicName: mechanicName ? mechanicName.trim() : null,
        status: "OPEN",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "OPEN_JOB_CARD",
        entity: "JobCard",
        entityId: jobCard.id,
        changes: {
          jobNumber,
          targetType,
          targetId,
          serviceType,
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to open job card." };
  }
}

export async function addServiceInput(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(AddServiceInputSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { jobCardId, description, materialId, quantityUsed } = validation.data;

    const input = await prisma.serviceInput.create({
      data: {
        jobCardId,
        description: description.trim(),
        materialId: materialId && materialId !== "NONE" ? materialId : null,
        quantityUsed,
      },
    });

    // If material item is linked, deduct inventory quantity from warehouse/store
    if (materialId && materialId !== "NONE") {
      const inv = await prisma.inventory.findFirst({
        where: { materialId },
      });
      if (inv) {
        await prisma.inventory.update({
          where: { id: inv.id },
          data: {
            quantityOnHand: {
              decrement: quantityUsed,
            },
          },
        });
      }
    }

    await prisma.auditLog.create({
      data: {
        action: "LOG_SERVICE_INPUT",
        entity: "ServiceInput",
        entityId: input.id,
        changes: {
          jobCardId,
          description,
          quantityUsed,
          materialId,
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to log service input." };
  }
}

export async function completeJobCard(jobCardId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "APPROVE", "EQP_WORKSHOP_MAINTENANCE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (!jobCardId || typeof jobCardId !== "string") {
      return { success: false, message: "Valid Job Card ID is required." };
    }

    const job = await prisma.jobCard.findUnique({
      where: { id: jobCardId },
    });

    if (!job) {
      return { success: false, message: "Job card not found." };
    }

    await prisma.jobCard.update({
      where: { id: jobCardId },
      data: {
        status: "COMPLETED",
        completionDate: new Date(),
      },
    });

    // Restore asset status to AVAILABLE
    if (job.equipmentId) {
      await prisma.equipment.update({
        where: { id: job.equipmentId },
        data: { status: "AVAILABLE" },
      });
    } else if (job.vehicleId) {
      await prisma.vehicle.update({
        where: { id: job.vehicleId },
        data: { status: "AVAILABLE" },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "COMPLETE_JOB_CARD",
        entity: "JobCard",
        entityId: jobCardId,
        changes: {
          jobNumber: job.jobNumber,
          status: "COMPLETED",
          completionDate: new Date().toISOString(),
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to complete job card." };
  }
}
