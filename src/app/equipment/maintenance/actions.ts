"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import {
  validateFormData,
  CreateMaintenanceJobCardSchema,
  AddServiceInputSchema,
  UpdateJobCardSchema,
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

export async function updateJobCard(
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(
      undefined,
      "EQUIPMENT",
      "UPDATE",
      "EQP_WORKSHOP_MAINTENANCE"
    );
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(UpdateJobCardSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      id,
      serviceType,
      complaint,
      mechanicName,
      status,
      partsCost,
      laborCost,
      outsourcedCost,
      paymentStatus,
      paymentReference,
    } = validation.data;

    const existing = await prisma.jobCard.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Job card record not found." };
    }

    const totalCost =
      (partsCost || 0) + (laborCost || 0) + (outsourcedCost || 0);

    const completionDate =
      status === "COMPLETED" && existing.status !== "COMPLETED"
        ? new Date()
        : existing.completionDate;

    await prisma.$transaction(async (tx) => {
      await tx.jobCard.update({
        where: { id },
        data: {
          serviceType,
          complaint: complaint.trim(),
          mechanicName: mechanicName ? mechanicName.trim() : null,
          status,
          completionDate,
          partsCost: partsCost !== undefined ? partsCost : existing.partsCost,
          laborCost: laborCost !== undefined ? laborCost : existing.laborCost,
          outsourcedCost: outsourcedCost !== undefined ? outsourcedCost : existing.outsourcedCost,
          totalCost: totalCost > 0 ? totalCost : existing.totalCost,
          paymentStatus: paymentStatus || existing.paymentStatus,
          paymentReference: paymentReference || existing.paymentReference,
        },
      });

      // Handle asset status transitions
      if (status === "COMPLETED" && existing.status !== "COMPLETED") {
        if (existing.equipmentId) {
          const otherOpen = await tx.jobCard.findFirst({
            where: {
              equipmentId: existing.equipmentId,
              id: { not: id },
              status: { in: ["OPEN", "IN_PROGRESS"] },
            },
          });
          if (!otherOpen) {
            await tx.equipment.update({
              where: { id: existing.equipmentId },
              data: { status: "AVAILABLE" },
            });
          }
        } else if (existing.vehicleId) {
          const otherOpen = await tx.jobCard.findFirst({
            where: {
              vehicleId: existing.vehicleId,
              id: { not: id },
              status: { in: ["OPEN", "IN_PROGRESS"] },
            },
          });
          if (!otherOpen) {
            await tx.vehicle.update({
              where: { id: existing.vehicleId },
              data: { status: "AVAILABLE" },
            });
          }
        }
      } else if (
        (status === "OPEN" || status === "IN_PROGRESS") &&
        existing.status === "COMPLETED"
      ) {
        if (existing.equipmentId) {
          await tx.equipment.update({
            where: { id: existing.equipmentId },
            data: { status: "MAINTENANCE" },
          });
        } else if (existing.vehicleId) {
          await tx.vehicle.update({
            where: { id: existing.vehicleId },
            data: { status: "MAINTENANCE" },
          });
        }
      }
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_JOB_CARD",
        entity: "JobCard",
        entityId: id,
        changes: {
          jobNumber: existing.jobNumber,
          serviceType,
          status,
          totalCost,
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment");
    return { success: true, message: `Job Card ${existing.jobNumber} updated successfully.` };
  } catch (error: any) {
    console.error("Error updating job card:", error);
    return { success: false, message: error?.message || "Failed to update job card." };
  }
}

export async function deleteJobCard(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(
      undefined,
      "EQUIPMENT",
      "DELETE",
      "EQP_WORKSHOP_MAINTENANCE"
    );
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (!id || typeof id !== "string") {
      return { success: false, message: "Valid Job Card ID is required." };
    }

    const job = await prisma.jobCard.findUnique({
      where: { id },
      include: {
        serviceInputs: true,
      },
    });

    if (!job) {
      return { success: false, message: "Job card not found." };
    }

    await prisma.$transaction(async (tx) => {
      // Delete child service inputs first
      await tx.serviceInput.deleteMany({
        where: { jobCardId: id },
      });

      await tx.jobCard.delete({
        where: { id },
      });

      // If asset was under MAINTENANCE, check if other open job cards exist
      if (job.status !== "COMPLETED") {
        if (job.equipmentId) {
          const otherOpen = await tx.jobCard.findFirst({
            where: {
              equipmentId: job.equipmentId,
              status: { in: ["OPEN", "IN_PROGRESS"] },
            },
          });
          if (!otherOpen) {
            await tx.equipment.update({
              where: { id: job.equipmentId },
              data: { status: "AVAILABLE" },
            });
          }
        } else if (job.vehicleId) {
          const otherOpen = await tx.jobCard.findFirst({
            where: {
              vehicleId: job.vehicleId,
              status: { in: ["OPEN", "IN_PROGRESS"] },
            },
          });
          if (!otherOpen) {
            await tx.vehicle.update({
              where: { id: job.vehicleId },
              data: { status: "AVAILABLE" },
            });
          }
        }
      }
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_JOB_CARD",
        entity: "JobCard",
        entityId: id,
        changes: {
          jobNumber: job.jobNumber,
          complaint: job.complaint,
        },
      },
    });

    revalidatePath("/equipment/maintenance");
    revalidatePath("/equipment");
    return { success: true, message: `Job card ${job.jobNumber} deleted successfully.` };
  } catch (error: any) {
    console.error("Error deleting job card:", error);
    return { success: false, message: error?.message || "Failed to delete job card." };
  }
}

