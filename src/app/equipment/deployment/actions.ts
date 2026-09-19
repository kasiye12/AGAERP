"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function dispatchEquipmentToSite(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const equipmentId = formData.get("equipmentId") as string;
    const projectId = formData.get("projectId") as string;
    const deployDateStr = formData.get("deployDate") as string;
    const meterReadingStr = formData.get("meterReading") as string;
    const rentalRateStr = formData.get("rentalRate") as string;

    if (!equipmentId || !projectId || !deployDateStr) {
      return { success: false, message: "Please select equipment, destination project, and deployment date." };
    }

    const deployDate = new Date(deployDateStr);
    const meterReading = meterReadingStr ? parseFloat(meterReadingStr) : null;
    const rentalRate = rentalRateStr ? parseFloat(rentalRateStr) : null;

    // Check if equipment is currently in maintenance or deployed
    const equipment = await prisma.equipment.findUnique({ where: { id: equipmentId } });
    if (!equipment) {
      return { success: false, message: "Equipment asset not found." };
    }

    const [deployment] = await prisma.$transaction([
      prisma.equipmentDeployment.create({
        data: {
          equipmentId,
          projectId,
          deployDate,
          meterReading,
          rentalRate,
          status: "ACTIVE",
        },
        include: {
          equipment: true,
          project: true,
        },
      }),
      prisma.equipment.update({
        where: { id: equipmentId },
        data: { status: "DEPLOYED" },
      }),
    ]);

    await prisma.auditLog.create({
      data: {
        action: "DISPATCH_EQUIPMENT",
        entity: "EquipmentDeployment",
        entityId: deployment.id,
        changes: {
          equipment: `${deployment.equipment.name} (${deployment.equipment.plateNumber || "No Plate"})`,
          project: deployment.project.name,
          deployDate: deployDate.toISOString(),
          meterReading,
          rentalRate,
          status: "ACTIVE",
        },
      },
    });

    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to dispatch equipment." };
  }
}

export async function transferEquipmentSiteToSite(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const currentDeploymentId = formData.get("currentDeploymentId") as string;
    const targetProjectId = formData.get("targetProjectId") as string;
    const transferDateStr = formData.get("transferDate") as string;
    const meterReadingStr = formData.get("meterReading") as string;
    const rentalRateStr = formData.get("rentalRate") as string;

    if (!currentDeploymentId || !targetProjectId || !transferDateStr) {
      return { success: false, message: "Current deployment, target project, and transfer date are required." };
    }

    const transferDate = new Date(transferDateStr);
    const meterReading = meterReadingStr ? parseFloat(meterReadingStr) : null;
    const rentalRate = rentalRateStr ? parseFloat(rentalRateStr) : null;

    const currentDep = await prisma.equipmentDeployment.findUnique({
      where: { id: currentDeploymentId },
      include: { equipment: true, project: true },
    });

    if (!currentDep) {
      return { success: false, message: "Active deployment record not found." };
    }

    if (currentDep.projectId === targetProjectId) {
      return { success: false, message: "Target project cannot be the same as current project." };
    }

    const [updatedDep, newDep] = await prisma.$transaction([
      prisma.equipmentDeployment.update({
        where: { id: currentDeploymentId },
        data: {
          status: "TRANSFERRED",
          transferDate,
          returnDate: transferDate,
        },
      }),
      prisma.equipmentDeployment.create({
        data: {
          equipmentId: currentDep.equipmentId,
          projectId: targetProjectId,
          deployDate: transferDate,
          meterReading,
          rentalRate: rentalRate ?? currentDep.rentalRate,
          status: "ACTIVE",
        },
        include: {
          project: true,
          equipment: true,
        },
      }),
    ]);

    await prisma.auditLog.create({
      data: {
        action: "TRANSFER_EQUIPMENT",
        entity: "EquipmentDeployment",
        entityId: newDep.id,
        changes: {
          equipment: currentDep.equipment.name,
          fromProject: currentDep.project.name,
          toProject: newDep.project.name,
          transferDate: transferDate.toISOString(),
          meterReading,
        },
      },
    });

    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to transfer equipment." };
  }
}

export async function demobilizeEquipment(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const deploymentId = formData.get("deploymentId") as string;
    const returnDateStr = formData.get("returnDate") as string;
    const finalMeterReadingStr = formData.get("finalMeterReading") as string;

    if (!deploymentId) {
      return { success: false, message: "Deployment ID is required." };
    }

    const returnDate = returnDateStr ? new Date(returnDateStr) : new Date();
    const finalMeterReading = finalMeterReadingStr ? parseFloat(finalMeterReadingStr) : null;

    const dep = await prisma.equipmentDeployment.findUnique({
      where: { id: deploymentId },
      include: { equipment: true, project: true },
    });

    if (!dep) {
      return { success: false, message: "Deployment not found." };
    }

    await prisma.$transaction([
      prisma.equipmentDeployment.update({
        where: { id: deploymentId },
        data: {
          status: "RETURNED",
          returnDate,
          meterReading: finalMeterReading ?? dep.meterReading,
        },
      }),
      prisma.equipment.update({
        where: { id: dep.equipmentId },
        data: {
          status: "AVAILABLE",
        },
      }),
    ]);

    await prisma.auditLog.create({
      data: {
        action: "DEMOBILIZE_EQUIPMENT",
        entity: "EquipmentDeployment",
        entityId: dep.id,
        changes: {
          equipment: dep.equipment.name,
          project: dep.project.name,
          returnDate: returnDate.toISOString(),
          finalMeterReading,
        },
      },
    });

    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to demobilize equipment." };
  }
}
