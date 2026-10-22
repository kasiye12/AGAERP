"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  LogFuelTransactionSchema,
  UpdateDriverStatusSchema,
  UpdateVehicleSchema,
  UpdateDriverSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";

export async function logFuelTransaction(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "CREATE", "FLT_LOG_FUEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to log petroleum transactions." };
    }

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

    // Create a TripLog entry to record consumption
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
          recordedBy: auth.username || "System",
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

export async function deleteFuelTransaction(transactionId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "DELETE", "FLT_LOG_FUEL");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to delete fuel transactions." };
    }

    if (!transactionId) {
      return { success: false, message: "Valid Transaction ID is required." };
    }

    const existing = await prisma.tripLog.findUnique({
      where: { id: transactionId },
      include: { vehicle: true, driver: true },
    });

    if (!existing) {
      return { success: false, message: "Petroleum transaction record not found." };
    }

    await prisma.tripLog.delete({
      where: { id: transactionId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_FUEL_TRANSACTION",
        entity: "TripLog",
        entityId: transactionId,
        changes: {
          vehiclePlate: existing.vehicle.plateNumber,
          driver: `${existing.driver.firstName} ${existing.driver.lastName}`,
          fuelConsumed: existing.fuelConsumed ? Number(existing.fuelConsumed) : null,
          destination: existing.destination,
          deletedBy: auth.username || "System",
        },
      },
    });

    revalidatePath("/fleet");
    revalidatePath("/fleet/dispatch");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete fuel transaction." };
  }
}

export async function updateDriverStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "UPDATE", "FLT_VIEW_FLEET");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to update driver status." };
    }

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
          modifiedBy: auth.username || "System",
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

export async function updateDriver(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "UPDATE", "FLT_VIEW_FLEET");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to update driver profile." };
    }

    const validation = validateFormData(UpdateDriverSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const { driverId, firstName, lastName, licenseNumber, status } = validation.data;

    const existing = await prisma.driver.findUnique({
      where: { id: driverId },
    });

    if (!existing) {
      return { success: false, message: "Driver profile not found." };
    }

    // Check license uniqueness if changed
    if (licenseNumber !== existing.licenseNumber) {
      const duplicate = await prisma.driver.findUnique({
        where: { licenseNumber },
      });
      if (duplicate && duplicate.id !== driverId) {
        return { success: false, message: `License number '${licenseNumber}' is already registered to another driver.` };
      }
    }

    const updated = await prisma.driver.update({
      where: { id: driverId },
      data: {
        firstName,
        lastName,
        licenseNumber,
        ...(status ? { status } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_DRIVER",
        entity: "Driver",
        entityId: updated.id,
        changes: {
          previous: {
            name: `${existing.firstName} ${existing.lastName}`,
            licenseNumber: existing.licenseNumber,
            status: existing.status,
          },
          updated: {
            name: `${firstName} ${lastName}`,
            licenseNumber,
            status: status || existing.status,
          },
          modifiedBy: auth.username || "System",
        },
      },
    });

    revalidatePath("/fleet");
    revalidatePath("/fleet/dispatch");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update driver profile." };
  }
}

export async function deleteDriver(driverId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "DELETE", "FLT_VIEW_FLEET");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to delete driver." };
    }

    if (!driverId) {
      return { success: false, message: "Valid Driver ID is required." };
    }

    const driver = await prisma.driver.findUnique({
      where: { id: driverId },
      include: {
        trips: true,
      },
    });

    if (!driver) {
      return { success: false, message: "Driver record not found." };
    }

    // Safeguard 1: Active in-transit trips
    const activeTrips = driver.trips.filter((t) => !t.arrivalTime);
    if (activeTrips.length > 0) {
      return {
        success: false,
        message: `Cannot delete driver '${driver.firstName} ${driver.lastName}': Driver is currently assigned to ${activeTrips.length} active in-transit mission(s). Complete all ongoing trips first.`,
      };
    }

    // Safeguard 2: Historical mission records
    if (driver.trips.length > 0) {
      return {
        success: false,
        message: `Cannot delete driver '${driver.firstName} ${driver.lastName}': Driver has ${driver.trips.length} historical freight transit records. To deactivate this driver, set their status to 'TERMINATED' or 'SUSPENDED' to preserve dispatch audit history.`,
      };
    }

    await prisma.driver.delete({
      where: { id: driverId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_DRIVER",
        entity: "Driver",
        entityId: driverId,
        changes: {
          name: `${driver.firstName} ${driver.lastName}`,
          licenseNumber: driver.licenseNumber,
          deletedBy: auth.username || "System",
        },
      },
    });

    revalidatePath("/fleet");
    revalidatePath("/fleet/dispatch");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete driver." };
  }
}

export async function updateVehicleStatus(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "UPDATE", "FLT_VIEW_FLEET");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to update vehicle status." };
    }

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
          modifiedBy: auth.username || "System",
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

export async function updateVehicle(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "UPDATE", "FLT_VIEW_FLEET");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to update vehicle." };
    }

    const validation = validateFormData(UpdateVehicleSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const { vehicleId, plateNumber, make, model, year, status } = validation.data;

    const existing = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });

    if (!existing) {
      return { success: false, message: "Vehicle record not found." };
    }

    // Check plate uniqueness if changed
    if (plateNumber !== existing.plateNumber) {
      const duplicate = await prisma.vehicle.findUnique({
        where: { plateNumber },
      });
      if (duplicate && duplicate.id !== vehicleId) {
        return { success: false, message: `License plate '${plateNumber}' is already registered to another vehicle.` };
      }
    }

    const updated = await prisma.vehicle.update({
      where: { id: vehicleId },
      data: {
        plateNumber,
        make,
        model,
        year,
        ...(status ? { status } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_VEHICLE",
        entity: "Vehicle",
        entityId: updated.id,
        changes: {
          previous: {
            plateNumber: existing.plateNumber,
            make: existing.make,
            model: existing.model,
            year: existing.year,
            status: existing.status,
          },
          updated: {
            plateNumber,
            make,
            model,
            year,
            status: status || existing.status,
          },
          modifiedBy: auth.username || "System",
        },
      },
    });

    revalidatePath("/fleet");
    revalidatePath("/fleet/dispatch");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update vehicle." };
  }
}

export async function deleteVehicle(vehicleId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "DELETE", "FLT_VIEW_FLEET");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to delete vehicle." };
    }

    if (!vehicleId) {
      return { success: false, message: "Valid Vehicle ID is required." };
    }

    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
      include: {
        trips: true,
        jobCards: true,
        disposalRecords: true,
      },
    });

    if (!vehicle) {
      return { success: false, message: "Vehicle record not found." };
    }

    // Safeguard 1: Active in-transit trips
    const activeTrips = vehicle.trips.filter((t) => !t.arrivalTime);
    if (activeTrips.length > 0) {
      return {
        success: false,
        message: `Cannot delete vehicle '${vehicle.plateNumber}': Vehicle is currently ON_TRIP on an active dispatch. Complete all dispatches first.`,
      };
    }

    // Safeguard 2: Historical mission logs or maintenance job cards
    if (vehicle.trips.length > 0 || vehicle.jobCards.length > 0 || vehicle.disposalRecords.length > 0) {
      return {
        success: false,
        message: `Cannot delete vehicle '${vehicle.plateNumber}': Vehicle is linked to ${vehicle.trips.length} trip log(s) and ${vehicle.jobCards.length} maintenance work order(s). Set vehicle status to 'RETIRED' instead to preserve transport and maintenance audit logs.`,
      };
    }

    await prisma.vehicle.delete({
      where: { id: vehicleId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_VEHICLE",
        entity: "Vehicle",
        entityId: vehicleId,
        changes: {
          plateNumber: vehicle.plateNumber,
          make: vehicle.make,
          model: vehicle.model,
          year: vehicle.year,
          deletedBy: auth.username || "System",
        },
      },
    });

    revalidatePath("/fleet");
    revalidatePath("/fleet/dispatch");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete vehicle." };
  }
}
