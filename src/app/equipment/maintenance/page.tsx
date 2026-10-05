import { prisma } from "@/lib/prisma";
import MaintenanceClientView, {
  SerializedJobCard,
  SerializedBreakdownReport,
  SerializedSparePartExpense,
  SerializedPMSchedule,
  SerializedMaintenanceReq,
  SerializedExternalOrder,
  SerializedToolControl,
  SerializedCannibalization,
} from "./MaintenanceClientView";

export const dynamic = "force-dynamic";

export default async function JobCardsPage() {
  const [
    jobCards,
    equipments,
    vehicles,
    materials,
    totalEquipmentCount,
    totalVehicleCount,
    breakdownReports,
    sparePartExpenses,
    pmSchedules,
    maintenanceReqs,
    externalOrders,
    toolControls,
    cannibalizationRecords,
  ] = await Promise.all([
    prisma.jobCard.findMany({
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
        category: true,
        status: true,
        plateNumber: true,
        rentalAgreements: {
          where: { status: "ACTIVE" },
          orderBy: { agreementDate: "desc" },
          take: 1,
        },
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
    prisma.equipmentBreakdownReport.findMany({
      orderBy: { downDate: "desc" },
    }),
    prisma.sparePartDailyExpense.findMany({
      orderBy: { expenseDate: "desc" },
    }),
    prisma.preventiveMaintenanceSchedule.findMany({
      orderBy: [{ scheduleCategory: "asc" }, { itemNo: "asc" }],
    }),
    prisma.maintenanceRequisition.findMany({
      orderBy: { requisitionDate: "desc" },
    }),
    prisma.externalRepairOrder.findMany({
      orderBy: { orderDate: "desc" },
    }),
    prisma.workshopToolControl.findMany({
      orderBy: { borrowedDate: "desc" },
    }),
    prisma.cannibalizationRecord.findMany({
      orderBy: { requestDate: "desc" },
    }),
  ]);

  const equipmentList = equipments.map((e) => {
    const activeAg = e.rentalAgreements?.[0] || null;
    const ownershipRole: "OWNED" | "HIRED_IN" | "HIRED_OUT" = activeAg
      ? (activeAg.agreementType as "HIRED_IN" | "HIRED_OUT")
      : "OWNED";

    return {
      id: e.id,
      name: e.name,
      code: e.equipmentCode,
      plateNumber: e.plateNumber,
      category: e.category,
      status: e.status,
      ownershipRole,
      activeAgreementNo: activeAg?.agreementNo || null,
      vendorOrCustomerName: activeAg?.vendorOrCustomerName || null,
    };
  });

  const vehicleList = vehicles.map((v) => ({
    id: v.id,
    plateNumber: v.plateNumber,
    model: `${v.make} ${v.model}`,
    make: v.make,
    status: v.status,
  }));

  const materialList = materials.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    category: m.category,
    unit: m.uom,
    unitCost: m.unitCost ? Number(m.unitCost) : 0,
    partNumber: m.partNumber || null,
    quantityOnHand: m.inventory.reduce((acc, inv) => acc + Number(inv.quantityOnHand), 0),
  }));

  const serializedJobCards: SerializedJobCard[] = jobCards.map((c) => {
    const activeAg = c.equipment?.rentalAgreements?.[0] || null;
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
          fuelMode: activeAg.fuelMode,
        }
      : null;

    return {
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
            ownershipRole,
            activeRentalAgreement,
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
    };
  });

  const serializedBreakdownReports: SerializedBreakdownReport[] = breakdownReports.map((b) => ({
    id: b.id,
    reportNo: b.reportNo,
    category: b.category,
    equipmentType: b.equipmentType,
    plateNo: b.plateNo,
    downDate: b.downDate.toISOString(),
    downDateStr: b.downDateStr,
    reasonOfDown: b.reasonOfDown,
    actionTaken: b.actionTaken,
    location: b.location,
    repairStatus: b.repairStatus,
    finishedDate: b.finishedDate ? b.finishedDate.toISOString() : null,
    remarks: b.remarks,
  }));

  const serializedSparePartExpenses: SerializedSparePartExpense[] = sparePartExpenses.map((s) => ({
    id: s.id,
    reportName: s.reportName,
    equipmentType: s.equipmentType,
    equipmentPlate: s.equipmentPlate,
    sparePartName: s.sparePartName,
    poNo: s.poNo,
    unit: s.unit,
    quantity: Number(s.quantity),
    unitCost: Number(s.unitCost),
    totalCostWithVat: Number(s.totalCostWithVat),
    supplier: s.supplier,
    expenseDate: s.expenseDate.toISOString(),
    expenseDateEth: s.expenseDateEth,
  }));

  const serializedPMSchedules: SerializedPMSchedule[] = pmSchedules.map((p) => ({
    id: p.id,
    formDocNo: p.formDocNo,
    scheduleCategory: p.scheduleCategory,
    itemNo: p.itemNo,
    equipmentType: p.equipmentType,
    make: p.make,
    model: p.model,
    plateOrSerialNo: p.plateOrSerialNo,
    serialNo: p.serialNo,
    location: p.location,
    lastServiceReading: Number(p.lastServiceReading || 0),
    lastServiceDate: p.lastServiceDate ? p.lastServiceDate.toISOString() : null,
    lastServiceType: p.lastServiceType,
    nextServiceReading: Number(p.nextServiceReading || 0),
    nextServiceType: p.nextServiceType,
    currentReading: Number(p.currentReading || 0),
    currentReadingDate: p.currentReadingDate ? p.currentReadingDate.toISOString() : null,
    remainingReading: Number(p.remainingReading || 0),
    serviceStatus: p.serviceStatus,
    remarks: p.remarks,
  }));

  const serializedMaintenanceReqs: SerializedMaintenanceReq[] = maintenanceReqs.map((m) => ({
    id: m.id,
    formDocNo: m.formDocNo,
    workOrderNo: m.workOrderNo,
    requisitionDate: m.requisitionDate.toISOString(),
    recipient: m.recipient,
    equipmentType: m.equipmentType,
    plateOrCode: m.plateOrCode,
    meterReading: Number(m.meterReading || 0),
    requiredMaintenance: m.requiredMaintenance,
    driverOrOperatorName: m.driverOrOperatorName,
    verifiedByName: m.verifiedByName,
    approvedByName: m.approvedByName,
    dateIn: m.dateIn ? m.dateIn.toISOString() : null,
    dateOut: m.dateOut ? m.dateOut.toISOString() : null,
    maintenancePerformed: m.maintenancePerformed,
    sparePartsReplaced: m.sparePartsReplaced,
    additionalRemarks: m.additionalRemarks,
    mechanicName: m.mechanicName,
    handoverToName: m.handoverToName,
    status: m.status,
  }));

  const serializedExternalOrders: SerializedExternalOrder[] = externalOrders.map((e) => ({
    id: e.id,
    formDocNo: e.formDocNo,
    orderNo: e.orderNo,
    orderDate: e.orderDate.toISOString(),
    recipient: e.recipient,
    makeAndModel: e.makeAndModel,
    engineNo: e.engineNo,
    chassisNo: e.chassisNo,
    plateNo: e.plateNo,
    maintenanceScope: e.maintenanceScope,
    outsourceGarageName: e.outsourceGarageName,
    requestedBy: e.requestedBy,
    approvedBy: e.approvedBy,
    inspectedBy: e.inspectedBy,
    authorizedBy: e.authorizedBy,
    estimatedCost: Number(e.estimatedCost || 0),
    actualCost: Number(e.actualCost || 0),
    status: e.status,
  }));

  const serializedToolControls: SerializedToolControl[] = toolControls.map((t) => ({
    id: t.id,
    formDocNo: t.formDocNo,
    assignedWorkstation: t.assignedWorkstation,
    toolType: t.toolType,
    toolCode: t.toolCode,
    recipientEmployee: t.recipientEmployee,
    borrowedDate: t.borrowedDate.toISOString(),
    returnedDate: t.returnedDate ? t.returnedDate.toISOString() : null,
    inspectionRemarks: t.inspectionRemarks,
    status: t.status,
  }));

  const serializedCannibalizations: SerializedCannibalization[] = cannibalizationRecords.map((c) => ({
    id: c.id,
    formDocNo: c.formDocNo,
    requestNo: c.requestNo,
    requestDate: c.requestDate.toISOString(),
    fromEquipmentType: c.fromEquipmentType,
    fromEquipmentMake: c.fromEquipmentMake,
    fromModel: c.fromModel,
    fromPlateNo: c.fromPlateNo,
    fromAssignedSite: c.fromAssignedSite,
    fromEquipmentStatus: c.fromEquipmentStatus,
    toEquipmentType: c.toEquipmentType,
    toEquipmentMake: c.toEquipmentMake,
    toModel: c.toModel,
    toPlateNo: c.toPlateNo,
    toAssignedSite: c.toAssignedSite,
    toEquipmentStatus: c.toEquipmentStatus,
    partsListJson: c.partsListJson,
    reasonOfCannibalization: c.reasonOfCannibalization,
    requestedByName: c.requestedByName,
    approvedByName: c.approvedByName,
    authorizationComment: c.authorizationComment,
    status: c.status,
  }));

  return (
    <MaintenanceClientView
      initialJobCards={serializedJobCards}
      equipmentList={equipmentList}
      vehicleList={vehicleList}
      materialList={materialList}
      totalEquipmentCount={totalEquipmentCount}
      totalVehicleCount={totalVehicleCount}
      breakdownReports={serializedBreakdownReports}
      sparePartExpenses={serializedSparePartExpenses}
      pmSchedules={serializedPMSchedules}
      maintenanceReqs={serializedMaintenanceReqs}
      externalOrders={serializedExternalOrders}
      toolControls={serializedToolControls}
      cannibalizationRecords={serializedCannibalizations}
    />
  );
}
