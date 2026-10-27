import { prisma } from "@/lib/prisma";
import EquipmentDirectoryClient, { SerializedEquipment } from "./EquipmentDirectoryClient";

export const dynamic = "force-dynamic";

export default async function EquipmentPage() {
  const [equipments, pmSchedules, allMaintenanceReqs, allExternalOrders] = await Promise.all([
    prisma.equipment.findMany({
      orderBy: {
        equipmentCode: "asc",
      },
      include: {
        deployments: {
          orderBy: { deployDate: "desc" },
          take: 1,
          include: { project: true },
        },
        jobCards: {
          orderBy: { issueDate: "desc" },
          take: 1,
        },
        rentalAgreements: {
          where: { status: "ACTIVE" },
          orderBy: { agreementDate: "desc" },
          take: 1,
          include: {
            project: {
              select: { id: true, code: true, name: true, location: true },
            },
          },
        },
        breakdownReports: {
          orderBy: { downDate: "desc" },
          take: 1,
        },
        maintenanceReqs: {
          orderBy: { requisitionDate: "desc" },
          take: 1,
        },
        externalOrders: {
          orderBy: { orderDate: "desc" },
          take: 1,
        },
        _count: {
          select: {
            deployments: true,
            jobCards: true,
            rentalAgreements: true,
            breakdownReports: true,
            maintenanceReqs: true,
            externalOrders: true,
            sparePartExpenses: true,
          },
        },
      },
    }),
    prisma.preventiveMaintenanceSchedule.findMany(),
    prisma.maintenanceRequisition.findMany({
      orderBy: { requisitionDate: "desc" },
    }),
    prisma.externalRepairOrder.findMany({
      orderBy: { orderDate: "desc" },
    }),
  ]);

  // Lookup maps by plate and code for resilient linking
  const pmMap = new Map<string, (typeof pmSchedules)[0]>();
  pmSchedules.forEach((pm) => {
    pmMap.set(pm.plateOrSerialNo.toUpperCase().trim(), pm);
  });

  const reqMap = new Map<string, (typeof allMaintenanceReqs)[0]>();
  allMaintenanceReqs.forEach((req) => {
    reqMap.set(req.plateOrCode.toUpperCase().trim(), req);
  });

  const extMap = new Map<string, (typeof allExternalOrders)[0]>();
  allExternalOrders.forEach((ext) => {
    extMap.set(ext.plateNo.toUpperCase().trim(), ext);
  });

  const serialized: SerializedEquipment[] = equipments.map((eq) => {
    const latestDeployment = eq.deployments[0]
      ? {
          id: eq.deployments[0].id,
          deployDate: eq.deployments[0].deployDate.toISOString(),
          returnDate: eq.deployments[0].returnDate?.toISOString() || null,
          status: eq.deployments[0].status,
          meterReading: eq.deployments[0].meterReading
            ? Number(eq.deployments[0].meterReading)
            : null,
          rentalRate: eq.deployments[0].rentalRate
            ? Number(eq.deployments[0].rentalRate)
            : null,
          projectName: eq.deployments[0].project.name,
          projectCode: eq.deployments[0].project.code,
          projectLocation: eq.deployments[0].project.location,
        }
      : null;

    const latestJobCard = eq.jobCards[0]
      ? {
          id: eq.jobCards[0].id,
          jobNumber: eq.jobCards[0].jobNumber,
          issueDate: eq.jobCards[0].issueDate.toISOString(),
          complaint: eq.jobCards[0].complaint,
          serviceType: eq.jobCards[0].serviceType,
          mechanicName: eq.jobCards[0].mechanicName,
          status: eq.jobCards[0].status,
        }
      : null;

    const activeAg = eq.rentalAgreements[0] || null;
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
          minMonthlyHours: activeAg.minMonthlyHours ? Number(activeAg.minMonthlyHours) : null,
          advancePaymentAmount: Number(activeAg.advancePaymentAmount),
          advanceRecoveredAmount: Number(activeAg.advanceRecoveredAmount),
          advanceRecoveryRatePercent: Number(activeAg.advanceRecoveryRatePercent),
          fuelMode: activeAg.fuelMode,
          status: activeAg.status,
          startDate: activeAg.startDate.toISOString(),
          endDate: activeAg.endDate ? activeAg.endDate.toISOString() : null,
          projectName: activeAg.project?.name || null,
          projectCode: activeAg.project?.code || null,
        }
      : null;

    // EAMD Breakdown Linkage (OF/AGA/EAMD/030)
    const breakdown = eq.breakdownReports[0] || null;
    const activeBreakdown = breakdown
      ? {
          id: breakdown.id,
          downDate: breakdown.downDate.toISOString(),
          reasonOfDown: breakdown.reasonOfDown,
          actionTaken: breakdown.actionTaken,
          location: breakdown.location,
          repairStatus: breakdown.repairStatus,
        }
      : null;

    // EAMD Preventive Maintenance Linkage (OF/AGA/EAMD/074)
    const plateKey = (eq.plateNumber || "").toUpperCase().trim();
    const codeKey = eq.equipmentCode.toUpperCase().trim();
    const pm = pmMap.get(plateKey) || pmMap.get(codeKey) || null;
    const pmSchedule = pm
      ? {
          id: pm.id,
          serviceStatus: pm.serviceStatus,
          lastServiceReading: Number(pm.lastServiceReading || 0),
          lastServiceType: pm.lastServiceType || null,
          nextServiceReading: Number(pm.nextServiceReading || 0),
          nextServiceType: pm.nextServiceType || null,
          currentReading: Number(pm.currentReading || 0),
          remainingReading: Number(pm.remainingReading || 0),
          location: pm.location || null,
        }
      : null;

    // EAMD Maintenance Requisition Linkage (OF/AGA/EAMD/018)
    const req = eq.maintenanceReqs[0] || reqMap.get(plateKey) || reqMap.get(codeKey) || null;
    const latestMaintenanceReq = req
      ? {
          id: req.id,
          workOrderNo: req.workOrderNo,
          requisitionDate: req.requisitionDate.toISOString(),
          requiredMaintenance: req.requiredMaintenance,
          status: req.status,
        }
      : null;

    // EAMD External Repair Order Linkage (OF/AGA/EAMD/022)
    const ext = eq.externalOrders[0] || extMap.get(plateKey) || extMap.get(codeKey) || null;
    const latestExternalOrder = ext
      ? {
          id: ext.id,
          orderNo: ext.orderNo,
          outsourceGarageName: ext.outsourceGarageName || null,
          maintenanceScope: ext.maintenanceScope,
          estimatedCost: Number(ext.estimatedCost || 0),
          status: ext.status,
        }
      : null;

    return {
      id: eq.id,
      equipmentCode: eq.equipmentCode,
      name: eq.name,
      category: eq.category,
      plateNumber: eq.plateNumber,
      purchaseDate: eq.purchaseDate ? eq.purchaseDate.toISOString() : null,
      status: eq.status,
      latestDeployment,
      latestJobCard,
      activeRentalAgreement,
      ownershipRole,
      deploymentsCount: eq._count.deployments,
      jobCardsCount: eq._count.jobCards,
      activeBreakdown,
      pmSchedule,
      latestMaintenanceReq,
      latestExternalOrder,
      breakdownReportsCount: eq._count.breakdownReports,
      maintenanceReqsCount: eq._count.maintenanceReqs,
      externalOrdersCount: eq._count.externalOrders,
      sparePartExpensesCount: eq._count.sparePartExpenses,
    };
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          Plant, Machinery &amp; Heavy Equipment Asset Master
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Central fleet registry, project mobilization dispatch, Service Meter Units (SMU), EAMD downtime diagnostics, and official ISO maintenance records.
        </p>
      </div>

      <EquipmentDirectoryClient equipmentList={serialized} />
    </div>
  );
}
