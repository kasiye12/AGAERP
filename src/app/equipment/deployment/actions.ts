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

export async function recordCommercialRental(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const deploymentId = formData.get("deploymentId") as string;
    const equipmentId = formData.get("equipmentId") as string;
    const projectId = formData.get("projectId") as string;
    const customerName = formData.get("customerName") as string;
    const customerTin = formData.get("customerTin") as string;
    const licenseNumber = formData.get("licenseNumber") as string;
    const agreementDateStr = formData.get("agreementDate") as string;
    const agreementCostStr = formData.get("agreementCost") as string;
    const hourlyRateStr = formData.get("hourlyRate") as string;
    const dailyRateStr = formData.get("dailyRate") as string;
    const durationDaysStr = formData.get("durationDays") as string;
    const location = formData.get("location") as string;
    const operatorName = formData.get("operatorName") as string;
    const openingSmuStr = formData.get("openingSmu") as string;
    const vatPercentStr = formData.get("vatPercent") as string;
    const whtPercentStr = formData.get("whtPercent") as string;

    const agreementDate = agreementDateStr ? new Date(agreementDateStr) : new Date();
    const agreementCost = agreementCostStr ? parseFloat(agreementCostStr) : null;
    const hourlyRate = hourlyRateStr ? parseFloat(hourlyRateStr) : null;
    const dailyRate = dailyRateStr ? parseFloat(dailyRateStr) : null;
    const durationDays = durationDaysStr ? parseInt(durationDaysStr) : 30;
    const openingSmu = openingSmuStr ? parseFloat(openingSmuStr) : null;
    const vatPercent = vatPercentStr ? parseFloat(vatPercentStr) : 15.0;
    const whtPercent = whtPercentStr ? parseFloat(whtPercentStr) : 2.0;

    let targetDeploymentId = deploymentId;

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
    const deploymentId = formData.get("deploymentId") as string;
    const openingSmuStr = formData.get("openingSmu") as string;
    const closingSmuStr = formData.get("closingSmu") as string;
    const totalWorkingHoursStr = formData.get("totalWorkingHours") as string;
    const idleHoursStr = formData.get("idleHours") as string;
    const breakdownHoursStr = formData.get("breakdownHours") as string;
    const fuelSuppliedLitersStr = formData.get("fuelSuppliedLiters") as string;
    const fuelBurnRateStr = formData.get("fuelBurnRate") as string;
    const totalTripsStr = formData.get("totalTrips") as string;
    const totalKmStr = formData.get("totalKm") as string;

    if (!deploymentId) {
      return { success: false, message: "Deployment record ID is required." };
    }

    const openingSmu = openingSmuStr ? parseFloat(openingSmuStr) : null;
    const closingSmu = closingSmuStr ? parseFloat(closingSmuStr) : null;
    const totalWorkingHours = totalWorkingHoursStr
      ? parseFloat(totalWorkingHoursStr)
      : closingSmu && openingSmu
      ? closingSmu - openingSmu
      : null;
    const idleHours = idleHoursStr ? parseFloat(idleHoursStr) : null;
    const breakdownHours = breakdownHoursStr ? parseFloat(breakdownHoursStr) : null;
    const fuelSuppliedLiters = fuelSuppliedLitersStr ? parseFloat(fuelSuppliedLitersStr) : null;
    const fuelBurnRate = fuelBurnRateStr
      ? parseFloat(fuelBurnRateStr)
      : fuelSuppliedLiters && totalWorkingHours && totalWorkingHours > 0
      ? parseFloat((fuelSuppliedLiters / totalWorkingHours).toFixed(2))
      : null;
    const totalTrips = totalTripsStr ? parseInt(totalTripsStr) : null;
    const totalKm = totalKmStr ? parseFloat(totalKmStr) : null;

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
    const equipmentId = formData.get("equipmentId") as string;
    const deploymentId = (formData.get("deploymentId") as string) || null;
    const projectId = (formData.get("projectId") as string) || null;
    const logDateStr = formData.get("logDate") as string;
    const shiftType = (formData.get("shiftType") as string) || "DAY";
    const workingStation = (formData.get("workingStation") as string) || null;
    const operatorName = formData.get("operatorName") as string;
    const operatorId = (formData.get("operatorId") as string) || null;
    const activityDesc = formData.get("activityDesc") as string;

    const openingSmuStr = formData.get("openingSmu") as string;
    const closingSmuStr = formData.get("closingSmu") as string;
    const workingHoursStr = formData.get("workingHours") as string;
    const idleHoursStr = formData.get("idleHours") as string;
    const idleReason = (formData.get("idleReason") as string) || null;
    const breakdownHoursStr = formData.get("breakdownHours") as string;
    const breakdownReason = (formData.get("breakdownReason") as string) || null;

    const fuelCouponNo = (formData.get("fuelCouponNo") as string) || null;
    const fuelLitersStr = formData.get("fuelLiters") as string;
    const dispenserRef = (formData.get("dispenserRef") as string) || null;

    const tripsCountStr = formData.get("tripsCount") as string;
    const hauledDistanceKmStr = formData.get("hauledDistanceKm") as string;
    const verifiedBy = (formData.get("verifiedBy") as string) || null;
    const approvedBy = (formData.get("approvedBy") as string) || null;
    const remarks = (formData.get("remarks") as string) || null;

    if (!equipmentId || !operatorName || !activityDesc || !openingSmuStr || !closingSmuStr) {
      return {
        success: false,
        message: "Please fill in all required fields (Equipment, Operator, Activity, Opening & Closing SMU).",
      };
    }

    const logDate = logDateStr ? new Date(logDateStr) : new Date();
    const openingSmu = parseFloat(openingSmuStr);
    const closingSmu = parseFloat(closingSmuStr);

    if (closingSmu < openingSmu) {
      return { success: false, message: "Closing SMU hour meter cannot be less than Opening SMU." };
    }

    const totalHours = parseFloat((closingSmu - openingSmu).toFixed(2));
    const idleHours = idleHoursStr ? parseFloat(idleHoursStr) : 0;
    const breakdownHours = breakdownHoursStr ? parseFloat(breakdownHoursStr) : 0;
    const workingHours = workingHoursStr
      ? parseFloat(workingHoursStr)
      : Math.max(0, parseFloat((totalHours - idleHours - breakdownHours).toFixed(2)));

    const fuelLiters = fuelLitersStr ? parseFloat(fuelLitersStr) : 0;
    const fuelBurnRate =
      workingHours > 0 && fuelLiters > 0
        ? parseFloat((fuelLiters / workingHours).toFixed(2))
        : null;

    const tripsCount = tripsCountStr ? parseInt(tripsCountStr) : 0;
    const hauledDistanceKm = hauledDistanceKmStr ? parseFloat(hauledDistanceKmStr) : null;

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
        idleHours,
        idleReason,
        breakdownHours,
        breakdownReason,
        fuelCouponNo,
        fuelLiters,
        dispenserRef,
        fuelBurnRate,
        tripsCount,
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
        const newFuel = prevFuel + fuelLiters;
        const newBurn = newWork > 0 ? parseFloat((newFuel / newWork).toFixed(2)) : null;

        await prisma.equipmentDeployment.update({
          where: { id: resolvedDeploymentId },
          data: {
            closingSmu: newClosingSmu,
            meterReading: newClosingSmu,
            totalWorkingHours: newWork,
            idleHours: prevIdle + idleHours,
            breakdownHours: prevBreakdown + breakdownHours,
            fuelSuppliedLiters: newFuel,
            fuelBurnRate: newBurn,
            totalTrips: prevTrips + tripsCount,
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
          equipment: shiftLog.equipment.name,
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

