"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  CreateDispatchRequestSchema,
  CompleteTripSchema,
  RegisterVehicleSchema,
  RegisterDriverSchema,
} from "@/lib/validation";

export async function createDispatchRequest(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const validation = validateFormData(CreateDispatchRequestSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      vehicleId,
      driverId,
      projectId,
      destination,
      purpose,
      departureTime: departureTimeStr,
    } = validation.data;

    const departureTime = departureTimeStr ? new Date(departureTimeStr) : new Date();

    // 1. Mark vehicle as ON_TRIP
    await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { status: "ON_TRIP" },
    });

    // 2. Create TripLog record
    const trip = await prisma.tripLog.create({
      data: {
        vehicleId,
        driverId,
        projectId: projectId && projectId !== "NONE" ? projectId : null,
        destination: destination.trim(),
        purpose: purpose.trim(),
        departureTime,
      },
      include: {
        vehicle: true,
        driver: true,
      },
    });

    // 3. Audit trail
    await prisma.auditLog.create({
      data: {
        action: "DISPATCH_VEHICLE",
        entity: "TripLog",
        entityId: trip.id,
        changes: {
          plateNumber: trip.vehicle.plateNumber,
          driver: `${trip.driver.firstName} ${trip.driver.lastName}`,
          destination: trip.destination,
          purpose: trip.purpose,
        },
      },
    });

    revalidatePath("/fleet/dispatch");
    revalidatePath("/fleet");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to dispatch vehicle." };
  }
}

export async function completeTrip(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const validation = validateFormData(CompleteTripSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      tripId,
      mileage,
      fuelConsumed,
      arrivalTime: arrivalTimeStr,
    } = validation.data;

    const arrivalTime = arrivalTimeStr ? new Date(arrivalTimeStr) : new Date();

    const trip = await prisma.tripLog.findUnique({
      where: { id: tripId },
      include: { vehicle: true },
    });

    if (!trip) {
      return { success: false, message: "Trip log record not found." };
    }

    // 1. Update Trip Log
    await prisma.tripLog.update({
      where: { id: tripId },
      data: {
        arrivalTime,
        mileage: mileage != null ? mileage : null,
        fuelConsumed: fuelConsumed != null ? fuelConsumed : null,
      },
    });

    // 2. Restore vehicle status to AVAILABLE
    await prisma.vehicle.update({
      where: { id: trip.vehicleId },
      data: { status: "AVAILABLE" },
    });

    // 3. Audit trail
    await prisma.auditLog.create({
      data: {
        action: "COMPLETE_TRIP",
        entity: "TripLog",
        entityId: trip.id,
        changes: {
          plateNumber: trip.vehicle.plateNumber,
          mileage,
          fuelConsumed,
          arrivalTime: arrivalTime.toISOString(),
        },
      },
    });

    revalidatePath("/fleet/dispatch");
    revalidatePath("/fleet");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to log trip arrival." };
  }
}

export async function registerVehicle(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const validation = validateFormData(RegisterVehicleSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const { plateNumber, make, model, year } = validation.data;

    const vehicle = await prisma.vehicle.create({
      data: {
        plateNumber,
        make,
        model,
        year,
        status: "AVAILABLE",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REGISTER_VEHICLE",
        entity: "Vehicle",
        entityId: vehicle.id,
        changes: { plateNumber, make, model, year },
      },
    });

    revalidatePath("/fleet");
    revalidatePath("/fleet/dispatch");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to register vehicle." };
  }
}

export async function registerDriver(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const validation = validateFormData(RegisterDriverSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const { firstName, lastName, licenseNumber } = validation.data;

    const driver = await prisma.driver.create({
      data: {
        firstName,
        lastName,
        licenseNumber,
        status: "ACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "REGISTER_DRIVER",
        entity: "Driver",
        entityId: driver.id,
        changes: { firstName, lastName, licenseNumber },
      },
    });

    revalidatePath("/fleet");
    revalidatePath("/fleet/dispatch");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to register driver." };
  }
}
