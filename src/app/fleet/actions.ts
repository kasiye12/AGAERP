"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  LogFuelTransactionSchema,
  UpdateDriverStatusSchema,
} from "@/lib/validation";

export async function logFuelTransaction(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const validation = validateFormData(LogFuelTransactionSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      vehicleId,
      driverId,
      provider = "National Oil Ethiopia (NOC)",
      voucherNumber = "NOC-VOUCHER",
      liters,
      pricePerLiter = 105.5,
      odometer = 0,
      fuelType = "DIESEL_AGO",
    } = validation.data;

    const totalCost = liters * (pricePerLiter || 105.5);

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
    const validation = validateFormData(UpdateDriverStatusSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const { driverId, status } = validation.data;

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
    const vehicleId = (formData.get("vehicleId") as string)?.trim();
    const status = (formData.get("status") as string)?.trim();

    const validStatuses = ["AVAILABLE", "ON_TRIP", "MAINTENANCE", "RETIRED"];
    if (!vehicleId || !status || !validStatuses.includes(status)) {
      return { success: false, message: `Valid Vehicle ID and status (${validStatuses.join(", ")}) are required.` };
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
