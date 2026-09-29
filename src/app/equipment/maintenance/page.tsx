import { prisma } from "@/lib/prisma";
import MaintenanceClientView, { SerializedJobCard } from "./MaintenanceClientView";

export const dynamic = "force-dynamic";

export default async function JobCardsPage() {
  const [jobCards, equipments, vehicles, materials, totalEquipmentCount, totalVehicleCount] = await Promise.all([
    prisma.jobCard.findMany({
      include: {
        equipment: true,
        vehicle: true,
        serviceInputs: {
          include: {
            material: true,
          },
        },
      },
      orderBy: { issueDate: "desc" },
    }),
    prisma.equipment.findMany({
      select: {
        id: true,
        name: true,
        equipmentCode: true,
        status: true,
        plateNumber: true,
      },
      orderBy: { equipmentCode: "asc" },
    }),
    prisma.vehicle.findMany({
      select: {
        id: true,
        plateNumber: true,
        model: true,
        make: true,
        status: true,
      },
      orderBy: { plateNumber: "asc" },
    }),
    prisma.materialItem.findMany({
      include: {
        inventory: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.equipment.count(),
    prisma.vehicle.count(),
  ]);

  const equipmentList = equipments.map((e) => ({
    id: e.id,
    name: e.name,
    code: e.equipmentCode,
  }));

  const vehicleList = vehicles.map((v) => ({
    id: v.id,
    plateNumber: v.plateNumber,
    model: `${v.make} ${v.model}`,
  }));

  const materialList = materials.map((m) => ({
    id: m.id,
    name: m.name,
    unit: m.uom,
    quantityOnHand: m.inventory.reduce((acc, inv) => acc + Number(inv.quantityOnHand), 0),
  }));

  const serializedJobCards: SerializedJobCard[] = jobCards.map((c) => ({
    id: c.id,
    jobNumber: c.jobNumber,
    equipmentId: c.equipmentId,
    vehicleId: c.vehicleId,
    issueDate: c.issueDate.toISOString(),
    complaint: c.complaint,
    serviceType: c.serviceType,
    mechanicName: c.mechanicName,
    status: c.status,
    completionDate: c.completionDate ? c.completionDate.toISOString() : null,
    partsCost: c.partsCost !== null ? Number(c.partsCost) : null,
    laborCost: c.laborCost !== null ? Number(c.laborCost) : null,
    outsourcedCost: c.outsourcedCost !== null ? Number(c.outsourcedCost) : null,
    totalCost: c.totalCost !== null ? Number(c.totalCost) : null,
    paymentStatus: c.paymentStatus,
    paymentReference: c.paymentReference,
    paymentMethod: c.paymentMethod,
    equipment: c.equipment
      ? {
          id: c.equipment.id,
          equipmentCode: c.equipment.equipmentCode,
          name: c.equipment.name,
          category: c.equipment.category,
          plateNumber: c.equipment.plateNumber,
          status: c.equipment.status,
        }
      : null,
    vehicle: c.vehicle
      ? {
          id: c.vehicle.id,
          plateNumber: c.vehicle.plateNumber,
          make: c.vehicle.make,
          model: c.vehicle.model,
          status: c.vehicle.status,
        }
      : null,
    serviceInputs: c.serviceInputs.map((inp) => ({
      id: inp.id,
      description: inp.description,
      quantityUsed: Number(inp.quantityUsed),
      materialId: inp.materialId,
      material: inp.material
        ? {
            id: inp.material.id,
            code: inp.material.code,
            name: inp.material.name,
            category: inp.material.category,
            uom: inp.material.uom,
            unitCost: Number(inp.material.unitCost),
          }
        : null,
    })),
  }));

  return (
    <MaintenanceClientView
      initialJobCards={serializedJobCards}
      equipmentList={equipmentList}
      vehicleList={vehicleList}
      materialList={materialList}
      totalEquipmentCount={totalEquipmentCount}
      totalVehicleCount={totalVehicleCount}
    />
  );
}
