import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import DeploymentClientView, { SerializedDeployment } from "./DeploymentClientView";
import { EquipmentShiftLogData } from "@/components/common/EquipmentShiftLogModal";

export const dynamic = "force-dynamic";

export default async function EquipmentDeploymentPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "EQUIPMENT_REQUESTS")
    : null;

  const projectFilter =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const deploymentFilter =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const shiftLogFilter =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const [deployments, availableEquipment, allEquipmentCount, projects, shiftLogs] = await Promise.all([
    prisma.equipmentDeployment.findMany({
      where: deploymentFilter,
      orderBy: { deployDate: "desc" },
      include: {
        equipment: {
          include: {
            rentalAgreements: {
              where: { status: "ACTIVE" },
              orderBy: { agreementDate: "desc" },
              take: 1,
            },
          },
        },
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
      where: projectFilter,
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, location: true },
    }),
    prisma.equipmentShiftLog.findMany({
      where: shiftLogFilter,
      orderBy: { logDate: "desc" },
      include: {
        equipment: true,
        project: true,
      },
      take: 100,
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
    equipment: (() => {
      const activeAg = dep.equipment.rentalAgreements?.[0] || null;
      const ownershipRole: "OWNED" | "HIRED_IN" | "HIRED_OUT" = activeAg
        ? (activeAg.agreementType as "HIRED_IN" | "HIRED_OUT")
        : "OWNED";

      const activeRentalAgreement = activeAg
        ? {
            id: activeAg.id,
            agreementNo: activeAg.agreementNo,
            agreementType: activeAg.agreementType as "HIRED_IN" | "HIRED_OUT",
            vendorOrCustomerName: activeAg.vendorOrCustomerName,
            vendorOrCustomerTin: activeAg.vendorOrCustomerTin,
            agreedHourlyRate: Number(activeAg.agreedHourlyRate),
            agreedDailyRate: activeAg.agreedDailyRate ? Number(activeAg.agreedDailyRate) : null,
            advancePaymentAmount: Number(activeAg.advancePaymentAmount),
            advanceRecoveredAmount: Number(activeAg.advanceRecoveredAmount),
            advanceRecoveryRatePercent: Number(activeAg.advanceRecoveryRatePercent),
            fuelMode: activeAg.fuelMode,
            status: activeAg.status,
            startDate: activeAg.startDate.toISOString(),
            endDate: activeAg.endDate ? activeAg.endDate.toISOString() : null,
          }
        : null;

      return {
        id: dep.equipment.id,
        equipmentCode: dep.equipment.equipmentCode,
        name: dep.equipment.name,
        category: dep.equipment.category,
        plateNumber: dep.equipment.plateNumber,
        status: dep.equipment.status,
        ownershipRole,
        activeRentalAgreement,
      };
    })(),
    project: {
      id: dep.project.id,
      code: dep.project.code,
      name: dep.project.name,
      location: dep.project.location,
    },
  }));

  const serializedShiftLogs: EquipmentShiftLogData[] = shiftLogs.map((log) => ({
    id: log.id,
    logDate: log.logDate.toISOString(),
    shiftType: log.shiftType,
    workingStation: log.workingStation,
    operatorName: log.operatorName,
    operatorId: log.operatorId,
    activityDesc: log.activityDesc,
    openingSmu: Number(log.openingSmu),
    closingSmu: Number(log.closingSmu),
    totalHours: Number(log.totalHours),
    workingHours: Number(log.workingHours),
    idleHours: Number(log.idleHours),
    idleReason: log.idleReason,
    breakdownHours: Number(log.breakdownHours),
    breakdownReason: log.breakdownReason,
    fuelCouponNo: log.fuelCouponNo,
    fuelLiters: Number(log.fuelLiters),
    dispenserRef: log.dispenserRef,
    fuelBurnRate: log.fuelBurnRate ? Number(log.fuelBurnRate) : null,
    tripsCount: log.tripsCount,
    hauledDistanceKm: log.hauledDistanceKm ? Number(log.hauledDistanceKm) : null,
    status: log.status,
    verifiedBy: log.verifiedBy,
    approvedBy: log.approvedBy,
    remarks: log.remarks,
    equipmentId: log.equipmentId,
    equipmentCode: log.equipment?.equipmentCode,
    equipmentName: log.equipment?.name,
    plateNumber: log.equipment?.plateNumber,
    category: log.equipment?.category,
    projectCode: log.project?.code,
    projectName: log.project?.name,
    projectLocation: log.project?.location,
  }));

  return (
    <DeploymentClientView
      initialDeployments={serializedDeployments}
      availableEquipment={availableEquipment}
      allEquipmentCount={allEquipmentCount}
      projects={projects}
      initialShiftLogs={serializedShiftLogs}
    />
  );
}
