import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OF008ClientView } from "./OF008ClientView";
import { redirect } from "next/navigation";

export const metadata = {
  title: "OF/AGA/EAMD/008 Vehicle Trip Ticket, Mission Dispatch & Logsheet Dossier • TNT ERP",
  description: "Official Fleet Trip Ticket, Gate Pass Clearance, Mileage & Fuel Telemetry Audit Dossier.",
};

export default async function FleetTripTicketReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/auth/signin");
  }

  const [tripsRaw, vehicles, projects] = await Promise.all([
    prisma.tripLog.findMany({
      orderBy: { departureTime: "desc" },
      include: {
        vehicle: true,
        driver: true,
        project: true,
      },
    }),
    prisma.vehicle.findMany({
      select: {
        id: true,
        plateNumber: true,
        make: true,
        model: true,
      },
      orderBy: { plateNumber: "asc" },
    }),
    prisma.project.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        location: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const totalCount = tripsRaw.length;
  const serializedTrips = tripsRaw.map((t, idx) => {
    const km = t.mileage ? Number(t.mileage) : 0;
    const fuel = t.fuelConsumed ? Number(t.fuelConsumed) : 0;
    const efficiency = fuel > 0 && km > 0 ? Math.round((km / fuel) * 100) / 100 : 0;

    const depDate = new Date(t.departureTime);
    const yr = depDate.getFullYear() || 2026;
    const seq = String(totalCount - idx).padStart(4, "0");
    const tripTicketNo = `TT-${yr}-${seq}`;

    return {
      id: t.id,
      tripTicketNo,
      vehicleId: t.vehicleId,
      vehiclePlate: t.vehicle?.plateNumber || "N/A",
      vehicleMake: t.vehicle?.make || "Toyota",
      vehicleModel: t.vehicle?.model || "Hilux",
      vehicleYear: t.vehicle?.year || 2020,
      driverId: t.driverId,
      driverName: `${t.driver?.firstName || ""} ${t.driver?.lastName || ""}`.trim() || "Assigned Driver",
      driverLicense: t.driver?.licenseNumber || "DL-PENDING",
      projectId: t.projectId,
      projectCode: t.project?.code || null,
      projectName: t.project?.name || null,
      projectLocation: t.project?.location || null,
      destination: t.destination || "Project Site",
      purpose: t.purpose || "Official Mission",
      departureTime: t.departureTime.toISOString(),
      arrivalTime: t.arrivalTime ? t.arrivalTime.toISOString() : null,
      mileageKm: km,
      fuelConsumedLitres: fuel,
      fuelEfficiencyKmPerL: efficiency,
      status: t.arrivalTime ? "COMPLETED" : "ON_MISSION",
    };
  });

  return (
    <OF008ClientView
      initialTrips={serializedTrips}
      vehicles={vehicles}
      projects={projects}
    />
  );
}
