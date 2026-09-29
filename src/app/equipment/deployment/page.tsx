import { prisma } from "@/lib/prisma";
import DeploymentClientView, { SerializedDeployment } from "./DeploymentClientView";

export const dynamic = "force-dynamic";

export default async function EquipmentDeploymentPage() {
  const [deployments, availableEquipment, allEquipmentCount, projects] = await Promise.all([
    prisma.equipmentDeployment.findMany({
      orderBy: { deployDate: "desc" },
      include: {
        equipment: true,
        project: true,
      },
    }),
    prisma.equipment.findMany({
      where: { status: "AVAILABLE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, plateNumber: true, category: true },
    }),
    prisma.equipment.count(),
    prisma.project.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, location: true },
    }),
  ]);

  const serializedDeployments: SerializedDeployment[] = deployments.map((dep) => ({
    id: dep.id,
    deployDate: dep.deployDate.toISOString(),
    returnDate: dep.returnDate ? dep.returnDate.toISOString() : null,
    transferDate: dep.transferDate ? dep.transferDate.toISOString() : null,
    status: dep.status,
    rentalRate: dep.rentalRate ? Number(dep.rentalRate) : null,
    meterReading: dep.meterReading ? Number(dep.meterReading) : null,
    equipmentId: dep.equipmentId,
    projectId: dep.projectId,
    // Phase 118: Commercial Agreement & Time Tracking fields
    customerName: dep.customerName,
    customerTin: dep.customerTin,
    licenseNumber: dep.licenseNumber,
    agreementDate: dep.agreementDate ? dep.agreementDate.toISOString() : null,
    agreementCost: dep.agreementCost ? Number(dep.agreementCost) : null,
    hourlyRate: dep.hourlyRate ? Number(dep.hourlyRate) : null,
    dailyRate: dep.dailyRate ? Number(dep.dailyRate) : null,
    durationDays: dep.durationDays ?? null,
    vatPercent: dep.vatPercent ? Number(dep.vatPercent) : null,
    whtPercent: dep.whtPercent ? Number(dep.whtPercent) : null,
    location: dep.location,
    operatorName: dep.operatorName,
    openingSmu: dep.openingSmu ? Number(dep.openingSmu) : null,
    closingSmu: dep.closingSmu ? Number(dep.closingSmu) : null,
    totalWorkingHours: dep.totalWorkingHours ? Number(dep.totalWorkingHours) : null,
    idleHours: dep.idleHours ? Number(dep.idleHours) : null,
    breakdownHours: dep.breakdownHours ? Number(dep.breakdownHours) : null,
    fuelSuppliedLiters: dep.fuelSuppliedLiters ? Number(dep.fuelSuppliedLiters) : null,
    fuelBurnRate: dep.fuelBurnRate ? Number(dep.fuelBurnRate) : null,
    totalTrips: dep.totalTrips ?? 0,
    totalKm: dep.totalKm ? Number(dep.totalKm) : null,
    equipment: {
      id: dep.equipment.id,
      equipmentCode: dep.equipment.equipmentCode,
      name: dep.equipment.name,
      category: dep.equipment.category,
      plateNumber: dep.equipment.plateNumber,
      status: dep.equipment.status,
    },
    project: {
      id: dep.project.id,
      code: dep.project.code,
      name: dep.project.name,
      location: dep.project.location,
    },
  }));

  return (
    <DeploymentClientView
      initialDeployments={serializedDeployments}
      availableEquipment={availableEquipment}
      allEquipmentCount={allEquipmentCount}
      projects={projects}
    />
  );
}
