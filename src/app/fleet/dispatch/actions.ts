"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateFormData,
  CreateDispatchRequestSchema,
  CompleteTripSchema,
  RegisterVehicleSchema,
  RegisterDriverSchema,
  UpdateDispatchRequestSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { requireProjectTaskAccess } from "@/lib/projectAccess";

export async function createDispatchRequest(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "CREATE", "FLT_DISPATCH_TRIP");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to dispatch fleet vehicles." };
    }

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

    if (auth.userId && projectId && projectId !== "NONE") {
      const taskAccess = await requireProjectTaskAccess(auth.userId, projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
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

export async function updateDispatchRequest(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "UPDATE", "FLT_DISPATCH_TRIP");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to update dispatch records." };
    }

    const validation = validateFormData(UpdateDispatchRequestSchema, formData);
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const {
      tripId,
      vehicleId,
      driverId,
      projectId,
      destination,
      purpose,
      departureTime: departureTimeStr,
      arrivalTime: arrivalTimeStr,
      mileage,
      fuelConsumed,
    } = validation.data;

    const existingTrip = await prisma.tripLog.findUnique({
      where: { id: tripId },
      include: { vehicle: true, driver: true },
    });

    if (!existingTrip) {
      return { success: false, message: "Trip record not found." };
    }

    const targetProjId = (projectId && projectId !== "NONE" ? projectId : null) || existingTrip.projectId;
    if (auth.userId && targetProjId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, targetProjId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    const departureTime = departureTimeStr ? new Date(departureTimeStr) : existingTrip.departureTime;
    const arrivalTime = arrivalTimeStr ? new Date(arrivalTimeStr) : null;

    // Vehicle reassignment & status sync:
    if (existingTrip.vehicleId !== vehicleId) {
      // Revert old vehicle if it was on trip and has no other active trips
      const otherActiveOld = await prisma.tripLog.count({
        where: {
          vehicleId: existingTrip.vehicleId,
          arrivalTime: null,
          id: { not: tripId },
        },
      });
      if (otherActiveOld === 0) {
        await prisma.vehicle.update({
          where: { id: existingTrip.vehicleId },
          data: { status: "AVAILABLE" },
        });
      }

      // If new trip is active (no arrival time), mark new vehicle as ON_TRIP
      if (!arrivalTime) {
        await prisma.vehicle.update({
          where: { id: vehicleId },
          data: { status: "ON_TRIP" },
        });
      }
    } else {
      // Same vehicle, but arrivalTime may have changed
      if (arrivalTime) {
        // Trip is completed: if vehicle has no other active trips, set to AVAILABLE
        const otherActive = await prisma.tripLog.count({
          where: {
            vehicleId,
            arrivalTime: null,
            id: { not: tripId },
          },
        });
        if (otherActive === 0) {
          await prisma.vehicle.update({
            where: { id: vehicleId },
            data: { status: "AVAILABLE" },
          });
        }
      } else {
        // Trip is ongoing: ensure vehicle status is ON_TRIP
        await prisma.vehicle.update({
          where: { id: vehicleId },
          data: { status: "ON_TRIP" },
        });
      }
    }

    const updatedTrip = await prisma.tripLog.update({
      where: { id: tripId },
      data: {
        vehicleId,
        driverId,
        projectId: projectId && projectId !== "NONE" ? projectId : null,
        destination: destination.trim(),
        purpose: purpose.trim(),
        departureTime,
        arrivalTime,
        mileage: mileage != null ? mileage : null,
        fuelConsumed: fuelConsumed != null ? fuelConsumed : null,
      },
      include: {
        vehicle: true,
        driver: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_DISPATCH_TRIP",
        entity: "TripLog",
        entityId: updatedTrip.id,
        changes: {
          plateNumber: updatedTrip.vehicle.plateNumber,
          driver: `${updatedTrip.driver.firstName} ${updatedTrip.driver.lastName}`,
          destination: updatedTrip.destination,
          purpose: updatedTrip.purpose,
          mileage,
          fuelConsumed,
          departureTime: updatedTrip.departureTime.toISOString(),
          arrivalTime: updatedTrip.arrivalTime ? updatedTrip.arrivalTime.toISOString() : null,
        },
      },
    });

    revalidatePath("/fleet/dispatch");
    revalidatePath("/fleet");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to update trip record." };
  }
}

export async function deleteDispatchRequest(tripId: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "DELETE", "FLT_DISPATCH_TRIP");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to delete dispatch records." };
    }

    const trip = await prisma.tripLog.findUnique({
      where: { id: tripId },
      include: { vehicle: true, driver: true },
    });

    if (!trip) {
      return { success: false, message: "Trip record not found." };
    }

    if (auth.userId && trip.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, trip.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
    }

    // If trip was active (no arrival time), check if vehicle needs to be restored to AVAILABLE
    if (!trip.arrivalTime) {
      const otherActive = await prisma.tripLog.count({
        where: {
          vehicleId: trip.vehicleId,
          arrivalTime: null,
          id: { not: tripId },
        },
      });
      if (otherActive === 0) {
        await prisma.vehicle.update({
          where: { id: trip.vehicleId },
          data: { status: "AVAILABLE" },
        });
      }
    }

    await prisma.tripLog.delete({
      where: { id: tripId },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_DISPATCH_TRIP",
        entity: "TripLog",
        entityId: trip.id,
        changes: {
          deletedTripId: trip.id,
          plateNumber: trip.vehicle.plateNumber,
          driver: `${trip.driver.firstName} ${trip.driver.lastName}`,
          destination: trip.destination,
          departureTime: trip.departureTime.toISOString(),
        },
      },
    });

    revalidatePath("/fleet/dispatch");
    revalidatePath("/fleet");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete trip record." };
  }
}

export async function completeTrip(formData: FormData): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "FLEET", "UPDATE", "FLT_DISPATCH_TRIP");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to complete trip logs." };
    }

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

    if (auth.userId && trip.projectId) {
      const taskAccess = await requireProjectTaskAccess(auth.userId, trip.projectId, "EQUIPMENT_REQUESTS");
      if (!taskAccess.allowed) {
        return { success: false, message: taskAccess.message };
      }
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
    const auth = await requireModulePermission(undefined, "FLEET", "CREATE", "FLT_VIEW_FLEET");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to register fleet vehicles." };
    }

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
    const auth = await requireModulePermission(undefined, "FLEET", "CREATE", "FLT_VIEW_FLEET");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to register drivers." };
    }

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
