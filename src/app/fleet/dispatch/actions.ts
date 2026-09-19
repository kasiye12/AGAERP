"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createDispatchRequest(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const vehicleId = formData.get("vehicleId") as string;
    const driverId = formData.get("driverId") as string;
    const projectId = (formData.get("projectId") as string) || null;
    const destination = formData.get("destination") as string;
    const purpose = formData.get("purpose") as string;
    const departureTimeStr = formData.get("departureTime") as string;

    if (!vehicleId || !driverId || !destination || !purpose) {
      return { success: false, message: "Please fill in all mandatory dispatch fields." };
    }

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
    const tripId = formData.get("tripId") as string;
    const mileageStr = formData.get("mileage") as string;
    const fuelConsumedStr = formData.get("fuelConsumed") as string;
    const arrivalTimeStr = formData.get("arrivalTime") as string;

    if (!tripId) {
      return { success: false, message: "Missing trip ID." };
    }

    const mileage = mileageStr ? parseInt(mileageStr, 10) : null;
    const fuelConsumed = fuelConsumedStr ? parseFloat(fuelConsumedStr) : null;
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
        mileage,
        fuelConsumed,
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
    const plateNumber = (formData.get("plateNumber") as string)?.trim().toUpperCase();
    const make = (formData.get("make") as string)?.trim();
    const model = (formData.get("model") as string)?.trim();
    const yearStr = formData.get("year") as string;

    if (!plateNumber || !make || !model || !yearStr) {
      return { success: false, message: "Missing required vehicle parameters." };
    }

    const year = parseInt(yearStr, 10);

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
    const firstName = (formData.get("firstName") as string)?.trim();
    const lastName = (formData.get("lastName") as string)?.trim();
    const licenseNumber = (formData.get("licenseNumber") as string)?.trim().toUpperCase();

    if (!firstName || !lastName || !licenseNumber) {
      return { success: false, message: "Missing required driver fields." };
    }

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
