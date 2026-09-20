import { prisma } from "@/lib/prisma";
import FleetClientView, {
  SerializedVehicle,
  SerializedDriver,
  SerializedTrip,
} from "./FleetClientView";

export const dynamic = "force-dynamic";

export default async function FleetPage() {
  const [vehiclesRaw, driversRaw, recentTripsRaw] = await Promise.all([
    prisma.vehicle.findMany({
      orderBy: { plateNumber: "asc" },
      include: {
        trips: {
          orderBy: { departureTime: "desc" },
          include: {
            driver: true,
            project: true,
          },
        },
      },
    }),
    prisma.driver.findMany({
      orderBy: { firstName: "asc" },
      include: {
        trips: {
          select: {
            mileage: true,
            fuelConsumed: true,
          },
        },
      },
    }),
    prisma.tripLog.findMany({
      take: 20,
      orderBy: { departureTime: "desc" },
      include: {
        vehicle: true,
        driver: true,
        project: true,
      },
    }),
  ]);

  // Serialize Vehicles
  const vehicles: SerializedVehicle[] = vehiclesRaw.map((v) => {
    const totalTripsCount = v.trips.length;
    const totalMileage = v.trips.reduce((acc, t) => acc + (t.mileage || 0), 0);
    const totalFuel = v.trips.reduce((acc, t) => acc + Number(t.fuelConsumed || 0), 0);

    const latest = v.trips.length > 0 ? v.trips[0] : null;

    return {
      id: v.id,
      plateNumber: v.plateNumber,
      make: v.make,
      model: v.model,
      year: v.year,
      status: v.status,
      totalTripsCount,
      totalMileage,
      totalFuel,
      lastTrip: latest
        ? {
            id: latest.id,
            destination: latest.destination,
            purpose: latest.purpose,
            departureTime: latest.departureTime.toISOString(),
            arrivalTime: latest.arrivalTime ? latest.arrivalTime.toISOString() : null,
            driverName: `${latest.driver.firstName} ${latest.driver.lastName}`,
            projectName: latest.project?.name || null,
          }
        : null,
    };
  });

  // Serialize Drivers
  const drivers: SerializedDriver[] = driversRaw.map((d) => {
    const tripsCount = d.trips.length;
    const totalDistance = d.trips.reduce((acc, t) => acc + (t.mileage || 0), 0);
    const totalFuel = d.trips.reduce((acc, t) => acc + Number(t.fuelConsumed || 0), 0);

    return {
      id: d.id,
      licenseNumber: d.licenseNumber,
      firstName: d.firstName,
      lastName: d.lastName,
      status: d.status,
      tripsCount,
      totalDistance,
      totalFuel,
    };
  });

  // Serialize Recent Trips
  const recentTrips: SerializedTrip[] = recentTripsRaw.map((t) => ({
    id: t.id,
    destination: t.destination,
    purpose: t.purpose,
    departureTime: t.departureTime.toISOString(),
    arrivalTime: t.arrivalTime ? t.arrivalTime.toISOString() : null,
    fuelConsumed: t.fuelConsumed ? Number(t.fuelConsumed) : null,
    mileage: t.mileage,
    vehiclePlate: t.vehicle.plateNumber,
    vehicleModel: `${t.vehicle.make} ${t.vehicle.model}`,
    driverName: `${t.driver.firstName} ${t.driver.lastName}`,
    projectName: t.project?.name || null,
  }));

  return (
    <FleetClientView
      vehicles={vehicles}
      drivers={drivers}
      recentTrips={recentTrips}
    />
  );
}
