import { prisma } from "@/lib/prisma";
import EquipmentReportsClientView from "./EquipmentReportsClientView";

export const dynamic = "force-dynamic";

export default async function EquipmentReportsPage() {
  const [
    equipments,
    vehicles,
    pmSchedules,
    cannibalizations,
    maintenanceReqs,
    externalOrders,
    accidents,
    tireLogs,
    auxiliaryRentals,
    serviceVehicleRosters,
    rentalAgreements,
    projects,
    nonInventoryPayments,
    purchaseOrders,
    disposalRecords,
  ] = await Promise.all([
    prisma.equipment.findMany({
      orderBy: { equipmentCode: "asc" },
      include: {
        deployments: {
          orderBy: { deployDate: "desc" },
          take: 5,
          include: {
            project: {
              select: { id: true, code: true, name: true, location: true },
            },
          },
        },
        shiftLogs: {
          orderBy: { logDate: "desc" },
          take: 30,
        },
        jobCards: {
          orderBy: { issueDate: "desc" },
          take: 15,
        },
        breakdownReports: {
          orderBy: { downDate: "desc" },
          take: 15,
        },
        sparePartExpenses: {
          orderBy: { expenseDate: "desc" },
          take: 20,
        },
        accidents: {
          orderBy: { accidentDate: "desc" },
          take: 5,
        },
        tireLogs: {
          orderBy: { installedDate: "desc" },
          take: 10,
        },
        rentalAgreements: {
          where: { status: "ACTIVE" },
          include: { paymentCertificates: true },
          take: 5,
        },
      },
    }),
    prisma.vehicle.findMany({
      orderBy: { plateNumber: "asc" },
      include: {
        jobCards: {
          orderBy: { issueDate: "desc" },
          take: 10,
        },
        accidents: {
          orderBy: { accidentDate: "desc" },
          take: 5,
        },
        tireLogs: {
          orderBy: { installedDate: "desc" },
          take: 10,
        },
      },
    }),
    prisma.preventiveMaintenanceSchedule.findMany({
      orderBy: { itemNo: "asc" },
    }),
    prisma.cannibalizationRecord.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.maintenanceRequisition.findMany({
      orderBy: { requisitionDate: "desc" },
      take: 50,
    }),
    prisma.externalRepairOrder.findMany({
      orderBy: { orderDate: "desc" },
      take: 50,
    }),
    prisma.equipmentAccident.findMany({
      orderBy: { accidentDate: "desc" },
      include: {
        project: { select: { id: true, name: true, code: true } },
      },
      take: 50,
    }),
    prisma.equipmentTireLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.equipmentAuxiliaryRental.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        project: { select: { id: true, name: true, code: true } },
      },
      take: 50,
    }),
    prisma.serviceVehicleRoster.findMany({
      orderBy: { date: "desc" },
      take: 50,
    }),
    prisma.equipmentRentalAgreement.findMany({
      orderBy: { agreementDate: "desc" },
      include: {
        project: { select: { id: true, name: true, code: true } },
        paymentCertificates: { orderBy: { certificateDate: "desc" } },
      },
      take: 50,
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true, location: true, status: true },
      orderBy: { code: "asc" },
    }),
    prisma.nonInventoryPayment.findMany({
      where: {
        category: {
          in: ["TRANSPORTATION", "FUEL_LUBRICANT", "PER_DIEM", "MAINTENANCE_REPAIR", "WORK_ADVANCE"],
        },
      },
      include: {
        project: { select: { id: true, name: true, code: true } },
      },
      orderBy: { requestDate: "desc" },
      take: 100,
    }),
    prisma.purchaseOrder.findMany({
      orderBy: { orderDate: "desc" },
      include: {
        supplier: { select: { id: true, name: true } },
        pr: { select: { id: true, prNumber: true, purpose: true, department: true } },
        project: { select: { id: true, name: true, code: true } },
      },
      take: 50,
    }),
    prisma.disposalRecord.findMany({
      where: {
        itemCategory: { in: ["HEAVY_MACHINERY", "FLEET_VEHICLE", "FIXED_ASSET"] },
      },
      orderBy: { disposalDate: "desc" },
      take: 30,
    }),
  ]);

  // Serializer function to safely convert Decimals and Dates to JSON primitives
  const serialize = (obj: any): any => {
    if (obj === null || obj === undefined) return obj;
    if (typeof obj === "bigint") return obj.toString();
    if (obj instanceof Date) return obj.toISOString();
    if (typeof obj === "object" && "toFixed" in obj && typeof obj.toFixed === "function") {
      return Number(obj);
    }
    if (Array.isArray(obj)) return obj.map(serialize);
    if (typeof obj === "object") {
      const res: any = {};
      for (const key of Object.keys(obj)) {
        res[key] = serialize(obj[key]);
      }
      return res;
    }
    return obj;
  };

  const serializedData = {
    equipments: serialize(equipments),
    vehicles: serialize(vehicles),
    pmSchedules: serialize(pmSchedules),
    cannibalizations: serialize(cannibalizations),
    maintenanceReqs: serialize(maintenanceReqs),
    externalOrders: serialize(externalOrders),
    accidents: serialize(accidents),
    tireLogs: serialize(tireLogs),
    auxiliaryRentals: serialize(auxiliaryRentals),
    serviceVehicleRosters: serialize(serviceVehicleRosters),
    rentalAgreements: serialize(rentalAgreements),
    projects: serialize(projects),
    nonInventoryPayments: serialize(nonInventoryPayments),
    purchaseOrders: serialize(purchaseOrders),
    disposalRecords: serialize(disposalRecords),
  };

  return <EquipmentReportsClientView initialData={serializedData} />;
}
