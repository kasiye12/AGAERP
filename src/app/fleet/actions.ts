"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function logFuelTransaction(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const vehicleId = formData.get("vehicleId") as string;
    const driverId = formData.get("driverId") as string;
    const provider = (formData.get("provider") as string)?.trim() || "National Oil Ethiopia (NOC)";
    const voucherNumber = (formData.get("voucherNumber") as string)?.trim() || "NOC-VOUCHER";
    const litersStr = formData.get("liters") as string;
    const pricePerLiterStr = formData.get("pricePerLiter") as string;
    const odometerStr = formData.get("odometer") as string;
    const fuelType = (formData.get("fuelType") as string) || "DIESEL_AGO";

    if (!vehicleId || !driverId || !litersStr) {
      return { success: false, message: "Vehicle, driver, and fuel volume are required." };
    }

    const liters = parseFloat(litersStr);
    const pricePerLiter = pricePerLiterStr ? parseFloat(pricePerLiterStr) : 105.5; // ETB / liter market baseline
    const totalCost = liters * pricePerLiter;
    const odometer = odometerStr ? parseInt(odometerStr, 10) : null;

    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });

    const driver = await prisma.driver.findUnique({
      where: { id: driverId },
    });

    if (!vehicle || !driver) {
      return { success: false, message: "Selected vehicle or driver not found." };
    }

    // Create a TripLog or Fuel Log entry to record consumption
    const fuelLog = await prisma.tripLog.create({
      data: {
        vehicleId,
        driverId,
        destination: `Petroleum Refill (${provider} Depot)`,
        purpose: `Fuel Card Refill - Voucher #${voucherNumber} (${fuelType}, ${liters}L @ ${pricePerLiter} ETB)`,
        fuelConsumed: liters,
        mileage: odometer || 0,
        departureTime: new Date(),
        arrivalTime: new Date(),
      },
    });

    // Record audit log
    await prisma.auditLog.create({
      data: {
        action: "LOG_FUEL_TRANSACTION",
        entity: "TripLog",
        entityId: fuelLog.id,
        changes: {
          vehiclePlate: vehicle.plateNumber,
          driver: `${driver.firstName} ${driver.lastName}`,
          provider,
          voucherNumber,
          fuelType,
          liters,
          pricePerLiter,
          totalCostETB: totalCost,
          odometer,
        },
      },
    });

    revalidatePath("/fleet");
    revalidatePath("/fleet/dispatch");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to log fuel transaction." };
  }
}

export async function updateDriverStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const driverId = formData.get("driverId") as string;
    const status = formData.get("status") as string;

    if (!driverId || !status) {
      return { success: false, message: "Driver ID and status are required." };
    }

    const driver = await prisma.driver.update({
      where: { id: driverId },
      data: { status },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_DRIVER_STATUS",
        entity: "Driver",
        entityId: driver.id,
        changes: {
          licenseNumber: driver.licenseNumber,
          name: `${driver.firstName} ${driver.lastName}`,
          newStatus: status,
        },
      },
    });

    revalidatePath("/fleet");
    revalidatePath("/fleet/dispatch");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update driver status." };
  }
}

export async function updateVehicleStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const vehicleId = formData.get("vehicleId") as string;
    const status = formData.get("status") as string;

    if (!vehicleId || !status) {
      return { success: false, message: "Vehicle ID and status are required." };
    }

    const vehicle = await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { status },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_VEHICLE_STATUS",
        entity: "Vehicle",
        entityId: vehicle.id,
        changes: {
          plateNumber: vehicle.plateNumber,
          make: vehicle.make,
          model: vehicle.model,
          newStatus: status,
        },
      },
    });

    revalidatePath("/fleet");
    revalidatePath("/fleet/dispatch");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update vehicle status." };
  }
}
