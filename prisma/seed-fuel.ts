import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Phase 165: Equipment Fuel Consumption & Tanker Bowsers Logistics Engine...");

  const projects = await prisma.project.findMany();
  const awash = projects.find((p) => p.code === "PRJ-AWASH-01") || projects[0];
  const bole = projects.find((p) => p.code === "PRJ-ADDIS-15") || projects[1] || projects[0];

  // Clean existing fuel records
  await prisma.fuelDipstickReconciliation.deleteMany({});
  await prisma.fuelDispenseLog.deleteMany({});
  await prisma.fuelIntakeRecord.deleteMany({});
  await prisma.fuelBowser.deleteMany({});

  // Ensure heavy equipment exists for referencing
  let catExcavator = await prisma.equipment.findFirst({
    where: { equipmentCode: "EQ-CAT-330D" },
  });
  if (!catExcavator) {
    catExcavator = await prisma.equipment.create({
      data: {
        equipmentCode: "EQ-CAT-330D",
        name: "Caterpillar 330D Hydraulic Excavator",
        category: "Heavy Machinery",
        plateNumber: "ET-EQ-1049",
        status: "DEPLOYED",
      },
    });
  }

  let catDozer = await prisma.equipment.findFirst({
    where: { equipmentCode: "EQ-CAT-D8R" },
  });
  if (!catDozer) {
    catDozer = await prisma.equipment.create({
      data: {
        equipmentCode: "EQ-CAT-D8R",
        name: "Caterpillar D8R Heavy Crawler Bulldozer",
        category: "Heavy Machinery",
        plateNumber: "ET-EQ-1082",
        status: "DEPLOYED",
      },
    });
  }

  let komatsuLoader = await prisma.equipment.findFirst({
    where: { equipmentCode: "EQ-KOM-WA380" },
  });
  if (!komatsuLoader) {
    komatsuLoader = await prisma.equipment.create({
      data: {
        equipmentCode: "EQ-KOM-WA380",
        name: "Komatsu WA380-6 Heavy Wheel Loader",
        category: "Heavy Machinery",
        plateNumber: "ET-EQ-2015",
        status: "DEPLOYED",
      },
    });
  }

  // 1. Create Fuel Bowsers / Storage Depots
  const bowser1 = await prisma.fuelBowser.create({
    data: {
      bowserCode: "FB-AWASH-01",
      name: "Mercedes-Benz Actros 3340 Mobile Fuel Bowser (15,000L)",
      bowserType: "MOBILE_BOWSER",
      plateNumber: "ET-3-48192",
      capacityLiters: 15000.0,
      currentFuelBalance: 9250.0,
      meterCurrentTotalizer: 142700.0,
      dispenserFlowMeterNo: "FM-PIUSI-8821",
      assignedDriver: "Kassahun Tadesse (Senior Bowser Driver)",
      assignedDriverPhone: "+251 91 184 7201",
      status: "ACTIVE",
      projectId: awash.id,
    },
  });

  const bowser2 = await prisma.fuelBowser.create({
    data: {
      bowserCode: "FB-BOLE-02",
      name: "IVECO Trakker Mobile Dispenser Tanker (10,000L)",
      bowserType: "MOBILE_BOWSER",
      plateNumber: "ET-3-51209",
      capacityLiters: 10000.0,
      currentFuelBalance: 6100.0,
      meterCurrentTotalizer: 98420.0,
      dispenserFlowMeterNo: "FM-FILLRITE-4402",
      assignedDriver: "Mulugeta Haile (Mobile Dispenser Tech)",
      assignedDriverPhone: "+251 92 344 9182",
      status: "ACTIVE",
      projectId: bole.id,
    },
  });

  const staticTank = await prisma.fuelBowser.create({
    data: {
      bowserCode: "TANK-MODJO-01",
      name: "Modjo Main Workshop Static Diesel Reservoir (45,000L)",
      bowserType: "STATIC_TANK",
      plateNumber: null,
      capacityLiters: 45000.0,
      currentFuelBalance: 31800.0,
      meterCurrentTotalizer: 412600.0,
      dispenserFlowMeterNo: "FM-LC-M15-INDUSTRIAL",
      assignedDriver: "Ato Sisay Worku (Chief Fuel Storekeeper)",
      assignedDriverPhone: "+251 91 155 8390",
      status: "ACTIVE",
      projectId: awash.id,
    },
  });

  // 2. Create Bulk Fuel Inflows (Intake Records)
  await prisma.fuelIntakeRecord.create({
    data: {
      intakeNumber: "FIN-2026-0041",
      bowserId: bowser1.id,
      supplierName: "TotalEnergies Marketing Ethiopia",
      deliveryNoteNumber: "DN-TOT-99214",
      quantityLiters: 10000.0,
      unitPriceETB: 96.5,
      totalCostETB: 965000.0,
      intakeDate: new Date("2026-09-28T09:30:00Z"),
      meterReadingBefore: 132700.0,
      meterReadingAfter: 132700.0,
      densityCheck: 0.834,
      waterDipCheck: true,
      receivedBy: "Kassahun Tadesse (Bowser Custodian)",
      verifiedBy: "Eng. Daniel Worku (Plant Inspector)",
      invoiceRef: "INV-TOT-2026-8819",
      remarks: "High grade automotive diesel fuel (Gasoil 0.05% S). Delivery checked with paste water test, clean.",
    },
  });

  await prisma.fuelIntakeRecord.create({
    data: {
      intakeNumber: "FIN-2026-0042",
      bowserId: staticTank.id,
      supplierName: "National Oil Ethiopia (NOC)",
      deliveryNoteNumber: "DN-NOC-88319",
      quantityLiters: 15000.0,
      unitPriceETB: 95.8,
      totalCostETB: 1437000.0,
      intakeDate: new Date("2026-09-29T14:15:00Z"),
      meterReadingBefore: 397600.0,
      meterReadingAfter: 397600.0,
      densityCheck: 0.8355,
      waterDipCheck: true,
      receivedBy: "Ato Sisay Worku (Storekeeper)",
      verifiedBy: "Eng. Samuel Getachew (Site RE)",
      invoiceRef: "INV-NOC-2026-5502",
      remarks: "Direct bulk depot delivery via NOC 40,000L road tanker. Storage reservoir dipstick checked.",
    },
  });

  await prisma.fuelIntakeRecord.create({
    data: {
      intakeNumber: "FIN-2026-0043",
      bowserId: bowser2.id,
      supplierName: "OiLibya / OLA Energy Ethiopia",
      deliveryNoteNumber: "DN-OLA-55102",
      quantityLiters: 8000.0,
      unitPriceETB: 96.2,
      totalCostETB: 769600.0,
      intakeDate: new Date("2026-10-02T11:00:00Z"),
      meterReadingBefore: 90420.0,
      meterReadingAfter: 90420.0,
      densityCheck: 0.836,
      waterDipCheck: true,
      receivedBy: "Mulugeta Haile",
      verifiedBy: "Eng. Meron Tadesse (PM Bole)",
      invoiceRef: "INV-OLA-2026-1934",
      remarks: "Replenished for asphalt paving works on Bole Ring Road interchange.",
    },
  });

  // 3. Create Daily Dispensing Logs (Form OF-033: Fuel Issue Voucher)
  // Voucher 1: CAT 330D Excavator - Optimal efficiency
  await prisma.fuelDispenseLog.create({
    data: {
      voucherNumber: "FIV/AWASH/2026/0128",
      bowserId: bowser1.id,
      equipmentId: catExcavator.id,
      equipmentCode: "EQ-CAT-330D",
      equipmentName: "Caterpillar 330D Hydraulic Excavator",
      equipmentCategory: "HEAVY_EXCAVATOR",
      dispenseDate: new Date("2026-10-04T07:15:00Z"),
      meterBefore: 142020.0,
      meterAfter: 142200.0,
      quantityLiters: 180.0,
      unitPriceETB: 96.5,
      totalValueETB: 17370.0,
      currentSMU: 4828.0,
      previousSMU: 4820.0,
      operatingHoursDiff: 8.0,
      burnRatePerHour: 22.5,
      benchmarkRate: 24.0,
      anomalyStatus: "NORMAL",
      workActivity: "Riverbed pier foundation excavation at Ch. 12+400",
      siteLocation: "Awash Sector A - Pier 3 Deep Footing",
      equipmentOperator: "Tewodros Girma (Certified Operator)",
      dispenserOperator: "Kassahun Tadesse",
      verifiedBy: "Abebe Belay (Senior Plant Foreman)",
      approvedBy: "Eng. Samuel Getachew (Resident Engineer)",
      status: "VERIFIED",
      remarks: "Smooth engine sound, normal fuel combustion, zero smoke.",
    },
  });

  // Voucher 2: CAT D8R Bulldozer - Heavy earthmoving
  await prisma.fuelDispenseLog.create({
    data: {
      voucherNumber: "FIV/AWASH/2026/0129",
      bowserId: bowser1.id,
      equipmentId: catDozer.id,
      equipmentCode: "EQ-CAT-D8R",
      equipmentName: "Caterpillar D8R Heavy Crawler Bulldozer",
      equipmentCategory: "BULLDOZER",
      dispenseDate: new Date("2026-10-04T08:00:00Z"),
      meterBefore: 142200.0,
      meterAfter: 142520.0,
      quantityLiters: 320.0,
      unitPriceETB: 96.5,
      totalValueETB: 30880.0,
      currentSMU: 6117.5,
      previousSMU: 6110.0,
      operatingHoursDiff: 7.5,
      burnRatePerHour: 42.67,
      benchmarkRate: 40.0,
      anomalyStatus: "NORMAL",
      workActivity: "Borrow pit rock ripping and mass overburden push",
      siteLocation: "Awash Quarry Sector C",
      equipmentOperator: "Hailemariam Tekle (Master Dozer Operator)",
      dispenserOperator: "Kassahun Tadesse",
      verifiedBy: "Abebe Belay (Senior Plant Foreman)",
      approvedBy: "Eng. Samuel Getachew (Resident Engineer)",
      status: "VERIFIED",
      remarks: "Heavy ripper duty in basalt layer, burn rate within acceptable limits.",
    },
  });

  // Voucher 3: Sinotruk Howo Tipper - Fleet hauling
  await prisma.fuelDispenseLog.create({
    data: {
      voucherNumber: "FIV/AWASH/2026/0130",
      bowserId: bowser1.id,
      equipmentId: null,
      equipmentCode: "ET-3-89102",
      equipmentName: "Sinotruk Howo 25T Heavy Tipper Truck",
      equipmentCategory: "DUMP_TRUCK",
      dispenseDate: new Date("2026-10-04T09:45:00Z"),
      meterBefore: 142520.0,
      meterAfter: 142660.0,
      quantityLiters: 140.0,
      unitPriceETB: 96.5,
      totalValueETB: 13510.0,
      currentOdometer: 48540,
      previousOdometer: 48200,
      distanceDiffKm: 340,
      efficiencyKmPerL: 2.43,
      benchmarkRate: 2.5,
      anomalyStatus: "NORMAL",
      workActivity: "Crushed stone 0-40mm base course haulage from crusher to site",
      siteLocation: "Modjo-Awash Highway corridor",
      equipmentOperator: "Yared Birhanu (Heavy Duty Driver)",
      dispenserOperator: "Kassahun Tadesse",
      verifiedBy: "Abebe Belay (Plant Foreman)",
      approvedBy: "Eng. Samuel Getachew",
      status: "VERIFIED",
      remarks: "Full fuel tank lock applied after refueling.",
    },
  });

  // Voucher 4: Komatsu WA380 - High burn rate anomaly flagged!
  await prisma.fuelDispenseLog.create({
    data: {
      voucherNumber: "FIV/BOLE/2026/0088",
      bowserId: bowser2.id,
      equipmentId: komatsuLoader.id,
      equipmentCode: "EQ-KOM-WA380",
      equipmentName: "Komatsu WA380-6 Heavy Wheel Loader",
      equipmentCategory: "WHEEL_LOADER",
      dispenseDate: new Date("2026-10-04T10:30:00Z"),
      meterBefore: 98210.0,
      meterAfter: 98420.0,
      quantityLiters: 210.0,
      unitPriceETB: 96.2,
      totalValueETB: 20202.0,
      currentSMU: 3456.0,
      previousSMU: 3450.0,
      operatingHoursDiff: 6.0,
      burnRatePerHour: 35.0,
      benchmarkRate: 22.0,
      anomalyStatus: "HIGH_CONSUMPTION",
      workActivity: "Loading aggregate into asphalt bin hoppers",
      siteLocation: "Bole Sub-base Batching Station",
      equipmentOperator: "Getachew Bekele (Wheel Loader Operator)",
      dispenserOperator: "Mulugeta Haile",
      verifiedBy: "Tigist Assefa (Equipment Maintenance Sup)",
      approvedBy: "Eng. Meron Tadesse (PM Bole)",
      status: "FLAGGED_AUDIT",
      remarks: "WARNING: High burn rate of 35.0 L/hr detected (59% above benchmark of 22 L/hr). Site mechanic dispatched to inspect fuel injectors, turbocharger, and air filter for clogging.",
    },
  });

  // Voucher 5: Generator - Night shift operation
  await prisma.fuelDispenseLog.create({
    data: {
      voucherNumber: "FIV/AWASH/2026/0131",
      bowserId: bowser1.id,
      equipmentId: null,
      equipmentCode: "EQ-GEN-250KVA",
      equipmentName: "Cummins 250kVA Prime Heavy Diesel Generator",
      equipmentCategory: "GENERATOR",
      dispenseDate: new Date("2026-10-04T18:00:00Z"),
      meterBefore: 142660.0,
      meterAfter: 142700.0,
      quantityLiters: 40.0,
      unitPriceETB: 96.5,
      totalValueETB: 3860.0,
      currentSMU: 1848.0,
      previousSMU: 1840.0,
      operatingHoursDiff: 8.0,
      burnRatePerHour: 5.0,
      benchmarkRate: 30.0,
      anomalyStatus: "NORMAL",
      workActivity: "Camp lighting and security tower floodlights supply",
      siteLocation: "Awash Main Contractor Camp & Mess",
      equipmentOperator: "Ermias Melaku (Camp Electrician)",
      dispenserOperator: "Kassahun Tadesse",
      verifiedBy: "Abebe Belay (Plant Foreman)",
      approvedBy: "Eng. Samuel Getachew",
      status: "VERIFIED",
      remarks: "Night illumination fuel top-up.",
    },
  });

  // 4. Create Daily Bowser Dipstick Audits
  await prisma.fuelDipstickReconciliation.create({
    data: {
      auditCode: "FDIP-2026-0088",
      bowserId: bowser1.id,
      auditDate: new Date("2026-10-04T18:30:00Z"),
      shiftType: "DAY_SHIFT",
      dipstickHeightCm: 148.5,
      dipstickLiters: 9240.0,
      ledgerExpectedBalance: 9250.0,
      varianceLiters: -10.0,
      variancePercentage: -0.11,
      flowMeterReading: 142700.0,
      auditVerdict: "ACCEPTABLE_TOLERANCE",
      inspectorName: "Dawit Kebede (Site Quality & Plant Auditor)",
      bowserOperatorName: "Kassahun Tadesse",
      notes: "Physical dipstick measurement performed on leveled horizontal ground. Variance of -10L (-0.11%) is well within allowable construction evaporative tolerance of +/- 0.5%.",
    },
  });

  await prisma.fuelDipstickReconciliation.create({
    data: {
      auditCode: "FDIP-2026-0089",
      bowserId: bowser2.id,
      auditDate: new Date("2026-10-04T19:00:00Z"),
      shiftType: "DAY_SHIFT",
      dipstickHeightCm: 118.0,
      dipstickLiters: 6095.0,
      ledgerExpectedBalance: 6100.0,
      varianceLiters: -5.0,
      variancePercentage: -0.08,
      flowMeterReading: 98420.0,
      auditVerdict: "ACCEPTABLE_TOLERANCE",
      inspectorName: "Henok Tilahun (Internal Auditor)",
      bowserOperatorName: "Mulugeta Haile",
      notes: "Dispenser nozzle totalizer matches daily voucher log sum. Fuel tank seals verified intact.",
    },
  });

  console.log("Phase 165 seed executed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
