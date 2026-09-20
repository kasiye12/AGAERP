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
