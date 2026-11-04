import { prisma } from "@/lib/prisma";
import FleetDispatchClientView, {
  SerializedTrip,
  SerializedVehicle,
  SerializedDriver,
  SerializedProject,
} from "./FleetDispatchClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function FleetDispatchPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "EQUIPMENT_REQUESTS")
    : null;

  const tripWhere = accessibleProjectIds !== null ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] } : undefined;
  const projectWhere = accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined;

  const [trips, vehicles, drivers, projects] = await Promise.all([
    prisma.tripLog.findMany({
      where: tripWhere,
      include: {
        vehicle: true,
        driver: true,
        project: true,
      },
      orderBy: { departureTime: "desc" },
    }),
    prisma.vehicle.findMany({
      orderBy: { plateNumber: "asc" },
    }),
    prisma.driver.findMany({
      orderBy: { firstName: "asc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        name: true,
        code: true,
        location: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedTrips: SerializedTrip[] = trips.map((t) => ({
    id: t.id,
    departureTime: t.departureTime.toISOString(),
    arrivalTime: t.arrivalTime ? t.arrivalTime.toISOString() : null,
    destination: t.destination,
    purpose: t.purpose,
    fuelConsumed: t.fuelConsumed ? Number(t.fuelConsumed) : null,
    mileage: t.mileage,
    vehicleId: t.vehicleId,
    vehicle: {
      id: t.vehicle.id,
      plateNumber: t.vehicle.plateNumber,
      make: t.vehicle.make,
      model: t.vehicle.model,
      year: t.vehicle.year,
      status: t.vehicle.status,
    },
    driverId: t.driverId,
    driver: {
      id: t.driver.id,
      licenseNumber: t.driver.licenseNumber,
      firstName: t.driver.firstName,
      lastName: t.driver.lastName,
      status: t.driver.status,
    },
    projectId: t.projectId,
    project: t.project
      ? {
          id: t.project.id,
          name: t.project.name,
          code: t.project.code,
          location: t.project.location,
        }
      : null,
  }));

  const serializedVehicles: SerializedVehicle[] = vehicles.map((v) => ({
    id: v.id,
    plateNumber: v.plateNumber,
    make: v.make,
    model: v.model,
    year: v.year,
    status: v.status,
  }));

  const serializedDrivers: SerializedDriver[] = drivers.map((d) => ({
    id: d.id,
    licenseNumber: d.licenseNumber,
    firstName: d.firstName,
    lastName: d.lastName,
    status: d.status,
  }));

  const serializedProjects: SerializedProject[] = projects.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
  }));

  return (
    <FleetDispatchClientView
      trips={serializedTrips}
      vehicles={serializedVehicles}
      drivers={serializedDrivers}
      projects={serializedProjects}
    />
  );
}
