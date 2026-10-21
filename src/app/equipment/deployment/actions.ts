"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import {
  validateFormData,
  DispatchEquipmentSchema,
  TransferEquipmentSchema,
  DemobilizeEquipmentSchema,
  RecordCommercialRentalSchema,
  LogEquipmentTimeSheetSchema,
  LogEquipmentDailyShiftSchema,
} from "@/lib/validation";

export async function dispatchEquipmentToSite(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(DispatchEquipmentSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { equipmentId, projectId, deployDate: deployDateStr, meterReading, rentalRate } = validation.data;

    const deployDate = new Date(deployDateStr);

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
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(TransferEquipmentSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { currentDeploymentId, targetProjectId, transferDate: transferDateStr, meterReading, rentalRate } = validation.data;

    const transferDate = new Date(transferDateStr);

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
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(DemobilizeEquipmentSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const { deploymentId, returnDate: returnDateStr, finalMeterReading } = validation.data;

    const returnDate = returnDateStr ? new Date(returnDateStr) : new Date();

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

export async function recordCommercialRental(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "CREATE", "EQP_MANAGE_LEASES");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(RecordCommercialRentalSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      deploymentId,
      equipmentId,
      projectId,
      customerName,
      customerTin,
      licenseNumber,
      agreementDate: agreementDateStr,
      agreementCost,
      hourlyRate,
      dailyRate,
      durationDays,
      location,
      operatorName,
      openingSmu,
      vatPercent,
      whtPercent,
    } = validation.data;

    const agreementDate = agreementDateStr ? new Date(agreementDateStr) : new Date();

    let targetDeploymentId = deploymentId || undefined;

    if (!targetDeploymentId) {
      if (!equipmentId || !projectId) {
        return { success: false, message: "Please specify equipment and site/project for the rental agreement." };
      }
      const dep = await prisma.equipmentDeployment.create({
        data: {
          equipmentId,
          projectId,
          deployDate: agreementDate,
          rentalRate: hourlyRate,
          meterReading: openingSmu,
          status: "ACTIVE",
          customerName,
          customerTin,
          licenseNumber,
          agreementDate,
          agreementCost,
          hourlyRate,
          dailyRate,
          durationDays,
          vatPercent,
          whtPercent,
          location,
          operatorName,
          openingSmu,
        },
      });
      targetDeploymentId = dep.id;
      await prisma.equipment.update({
        where: { id: equipmentId },
        data: { status: "DEPLOYED" },
      });
    } else {
      await prisma.equipmentDeployment.update({
        where: { id: targetDeploymentId },
        data: {
          customerName,
          customerTin,
          licenseNumber,
          agreementDate,
          agreementCost,
          hourlyRate,
          dailyRate,
          durationDays,
          vatPercent,
          whtPercent,
          location,
          operatorName,
          openingSmu,
          rentalRate: hourlyRate,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "RECORD_COMMERCIAL_AGREEMENT",
        entity: "EquipmentDeployment",
        entityId: targetDeploymentId,
        changes: {
          customerName,
          customerTin,
          licenseNumber,
          agreementDate: agreementDate.toISOString(),
          hourlyRate,
          agreementCost,
          location,
        },
      },
    });

    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to record rental agreement." };
  }
}

export async function logEquipmentTimeSheet(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(LogEquipmentTimeSheetSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      deploymentId,
      openingSmu,
      closingSmu,
      totalWorkingHours: rawWork,
      idleHours,
      breakdownHours,
      fuelSuppliedLiters,
      fuelBurnRate: rawBurn,
      totalTrips,
      totalKm,
    } = validation.data;

    const totalWorkingHours = rawWork ?? (closingSmu != null && openingSmu != null ? closingSmu - openingSmu : null);
    const fuelBurnRate = rawBurn ?? (fuelSuppliedLiters && totalWorkingHours && totalWorkingHours > 0
      ? parseFloat((fuelSuppliedLiters / totalWorkingHours).toFixed(2))
      : null);

    const dep = await prisma.equipmentDeployment.update({
      where: { id: deploymentId },
      data: {
        openingSmu,
        closingSmu,
        totalWorkingHours,
        idleHours,
        breakdownHours,
        fuelSuppliedLiters,
        fuelBurnRate,
        totalTrips,
        totalKm,
        meterReading: closingSmu ?? undefined,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "LOG_EQUIPMENT_TIMESHEET",
        entity: "EquipmentDeployment",
        entityId: dep.id,
        changes: {
          openingSmu,
          closingSmu,
          totalWorkingHours,
          idleHours,
          breakdownHours,
          fuelSuppliedLiters,
          fuelBurnRate,
          totalTrips,
          totalKm,
        },
      },
    });

    revalidatePath("/equipment/deployment");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to log equipment timesheet." };
  }
}

export async function logEquipmentDailyShift(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "WRITE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    const validation = validateFormData(LogEquipmentDailyShiftSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const {
      equipmentId,
      deploymentId,
      projectId,
      logDate: logDateStr,
      shiftType,
      workingStation,
      operatorName,
      operatorId,
      activityDesc,
      openingSmu,
      closingSmu,
      workingHours: rawWorking,
      idleHours,
      idleReason,
      breakdownHours,
      breakdownReason,
      fuelCouponNo,
      fuelLiters,
      dispenserRef,
      tripsCount,
      hauledDistanceKm,
      verifiedBy,
      approvedBy,
      remarks,
    } = validation.data;

    const logDate = logDateStr ? new Date(logDateStr) : new Date();
    const totalHours = parseFloat((closingSmu - openingSmu).toFixed(2));
    const workingHours = rawWorking ?? Math.max(0, parseFloat((totalHours - (idleHours || 0) - (breakdownHours || 0)).toFixed(2)));
    const fuelBurnRate = workingHours > 0 && (fuelLiters || 0) > 0
      ? parseFloat(((fuelLiters || 0) / workingHours).toFixed(2))
      : null;

    // Resolve project and deployment if not explicitly passed
    let resolvedProjectId = projectId;
    let resolvedDeploymentId = deploymentId;

    if (!resolvedProjectId && resolvedDeploymentId) {
      const dep = await prisma.equipmentDeployment.findUnique({
        where: { id: resolvedDeploymentId },
        select: { projectId: true },
      });
      if (dep) resolvedProjectId = dep.projectId;
    } else if (!resolvedDeploymentId) {
      const activeDep = await prisma.equipmentDeployment.findFirst({
        where: { equipmentId, status: "ACTIVE" },
        select: { id: true, projectId: true },
      });
      if (activeDep) {
        resolvedDeploymentId = activeDep.id;
        if (!resolvedProjectId) resolvedProjectId = activeDep.projectId;
      }
    }

    const shiftLog = await prisma.equipmentShiftLog.create({
      data: {
        equipmentId,
        deploymentId: resolvedDeploymentId,
        projectId: resolvedProjectId,
        logDate,
        shiftType,
        workingStation,
        operatorName,
        operatorId,
        activityDesc,
        openingSmu,
        closingSmu,
        totalHours,
        workingHours,
        idleHours: idleHours ?? 0,
        idleReason,
        breakdownHours: breakdownHours ?? 0,
        breakdownReason,
        fuelCouponNo,
        fuelLiters: fuelLiters ?? 0,
        dispenserRef,
        fuelBurnRate,
        tripsCount: tripsCount ?? 0,
        hauledDistanceKm,
        verifiedBy,
        approvedBy,
        remarks,
        status: "VERIFIED",
      },
      include: {
        equipment: true,
        project: true,
      },
    });

    // If linked to active deployment, update cumulative counters
    if (resolvedDeploymentId) {
      const dep = await prisma.equipmentDeployment.findUnique({
        where: { id: resolvedDeploymentId },
      });
      if (dep) {
        const newClosingSmu = Math.max(Number(dep.closingSmu || 0), closingSmu);
        const prevWork = Number(dep.totalWorkingHours || 0);
        const prevIdle = Number(dep.idleHours || 0);
        const prevBreakdown = Number(dep.breakdownHours || 0);
        const prevFuel = Number(dep.fuelSuppliedLiters || 0);
        const prevTrips = Number(dep.totalTrips || 0);
        const prevKm = Number(dep.totalKm || 0);

        const newWork = prevWork + workingHours;
        const newFuel = prevFuel + (fuelLiters || 0);
        const newBurn = newWork > 0 ? parseFloat((newFuel / newWork).toFixed(2)) : null;

        await prisma.equipmentDeployment.update({
          where: { id: resolvedDeploymentId },
          data: {
            closingSmu: newClosingSmu,
            meterReading: newClosingSmu,
            totalWorkingHours: newWork,
            idleHours: prevIdle + (idleHours || 0),
            breakdownHours: prevBreakdown + (breakdownHours || 0),
            fuelSuppliedLiters: newFuel,
            fuelBurnRate: newBurn,
            totalTrips: prevTrips + (tripsCount || 0),
            totalKm: prevKm + (hauledDistanceKm || 0),
          },
        });
      }
    }

    await prisma.auditLog.create({
      data: {
        action: "LOG_EQUIPMENT_SHIFT",
        entity: "EquipmentShiftLog",
        entityId: shiftLog.id,
        changes: {
          equipment: (shiftLog as any).equipment?.name || shiftLog.equipmentId,
          shiftType,
          logDate: logDate.toISOString(),
          operatorName,
          openingSmu,
          closingSmu,
          workingHours,
          fuelLiters,
          fuelCouponNo,
        },
      },
    });

    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment");
    revalidatePath("/reports");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to record daily equipment shift log." };
  }
}

export async function deleteEquipmentDailyShift(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const perm = await requireModulePermission(undefined, "EQUIPMENT", "DELETE", "EQP_DISPATCH_SITE");
    if (!perm.allowed) {
      return { success: false, message: perm.message };
    }

    if (!id || typeof id !== "string") {
      return { success: false, message: "Valid Shift Log ID is required." };
    }

    const shift = await prisma.equipmentShiftLog.findUnique({
      where: { id },
      include: { equipment: true },
    });
    if (!shift) {
      return { success: false, message: "Shift log record not found." };
    }

    await prisma.equipmentShiftLog.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_EQUIPMENT_SHIFT",
        entity: "EquipmentShiftLog",
        entityId: id,
        changes: {
          equipment: shift.equipment.name,
          operator: shift.operatorName,
          logDate: shift.logDate.toISOString(),
          hours: Number(shift.workingHours),
        },
      },
    });

    revalidatePath("/equipment/deployment");
    revalidatePath("/equipment");
    revalidatePath("/reports");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete shift log." };
  }
}

