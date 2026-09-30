import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding equipment daily shift logs and fuel requisitions (Model ER-01 & FR-01)...");

  const excavator = await prisma.equipment.findFirst({
    where: { equipmentCode: "EQ-EXC-001" },
    include: { deployments: true },
  });

  const dumptruck = await prisma.equipment.findFirst({
    where: { equipmentCode: "EQ-DMP-015" },
    include: { deployments: true },
  });

  const project = await prisma.project.findFirst({
    where: { code: "PRJ-AWASH-01" },
  });

  const activeDeployment = excavator?.deployments[0];

  if (excavator && project) {
    // Shift Log 1: Excavator Day Shift
    await prisma.equipmentShiftLog.create({
      data: {
        logDate: new Date("2024-03-24T08:00:00Z"),
        shiftType: "DAY",
        workingStation: "Ch 12+400 - 13+100 (Awash River Left Embankment)",
        operatorName: "Tsegaye Woldemariam",
        operatorId: "EMP-OP-011",
        activityDesc: "Heavy rock cut & structural foundation trenching for bridge abutment A",
        openingSmu: 3210.0,
        closingSmu: 3218.5,
        totalHours: 8.5,
        workingHours: 7.5,
        idleHours: 0.7,
        idleReason: "Awaiting tipper dump truck cycle turnaround from borrow pit",
        breakdownHours: 0.3,
        breakdownReason: "Hydraulic quick-coupler inspection & track tensioning",
        fuelCouponNo: "FR-2024-0891",
        fuelLiters: 210.0,
        dispenserRef: "Mobile Fuel Bowser Truck #TNT-FB-02",
        fuelBurnRate: 28.0,
        tripsCount: 0,
        status: "APPROVED",
        verifiedBy: "Kassahun Mengistu (Timekeeper)",
        approvedBy: "Eng. Sisay Bekele (Resident Engineer)",
        remarks: "Machine performed optimally throughout rock fragmentation. Fuel bowser refueled at 12:30 PM.",
        equipmentId: excavator.id,
        deploymentId: activeDeployment?.id,
        projectId: project.id,
      },
    });

    // Shift Log 2: Excavator Day Shift Next Day
    await prisma.equipmentShiftLog.create({
      data: {
        logDate: new Date("2024-03-25T08:00:00Z"),
        shiftType: "DAY",
        workingStation: "Ch 13+100 - 13+650 (Abutment Pier Footing Excavation)",
        operatorName: "Tsegaye Woldemariam",
        operatorId: "EMP-OP-011",
        activityDesc: "Deep pit excavation for Pier 2 piling platform and river training bund",
        openingSmu: 3218.5,
        closingSmu: 3227.0,
        totalHours: 8.5,
        workingHours: 8.0,
        idleHours: 0.5,
        idleReason: "Survey team level verification and bench mark transfer",
        breakdownHours: 0.0,
        fuelCouponNo: "FR-2024-0904",
        fuelLiters: 224.0,
        dispenserRef: "Mobile Fuel Bowser Truck #TNT-FB-02",
        fuelBurnRate: 28.0,
        tripsCount: 0,
        status: "APPROVED",
        verifiedBy: "Kassahun Mengistu (Timekeeper)",
        approvedBy: "Eng. Sisay Bekele (Resident Engineer)",
        remarks: "Pier 2 foundation depth reached -4.5m below riverbed level. Rock layer encountered.",
        equipmentId: excavator.id,
        deploymentId: activeDeployment?.id,
        projectId: project.id,
      },
    });

    // Shift Log 3: Excavator Night Shift Overtime
    await prisma.equipmentShiftLog.create({
      data: {
        logDate: new Date("2024-03-25T20:00:00Z"),
        shiftType: "NIGHT",
        workingStation: "Borrow Pit 3 (Awash River Basin)",
        operatorName: "Mulugeta Kebede",
        operatorId: "EMP-OP-014",
        activityDesc: "Borrow pit gravel material extraction and direct loading onto 10-wheel tippers",
        openingSmu: 3227.0,
        closingSmu: 3235.0,
        totalHours: 8.0,
        workingHours: 6.5,
        idleHours: 1.5,
        idleReason: "Heavy unseasonal downpour halted haulage road traction",
        breakdownHours: 0.0,
        fuelCouponNo: "FR-2024-0918",
        fuelLiters: 185.0,
        dispenserRef: "Central Site Depot Tank #01",
        fuelBurnRate: 28.4,
        tripsCount: 0,
        status: "VERIFIED",
        verifiedBy: "Kassahun Mengistu (Timekeeper)",
        approvedBy: "Eng. Sisay Bekele (Resident Engineer)",
        remarks: "Night shift halted from 02:00 to 03:30 due to torrential rain on borrow pit access road.",
        equipmentId: excavator.id,
        deploymentId: activeDeployment?.id,
        projectId: project.id,
      },
    });
  }

  if (dumptruck && project) {
    // Shift Log 4: Dump Truck Day Shift
    await prisma.equipmentShiftLog.create({
      data: {
        logDate: new Date("2024-03-24T07:30:00Z"),
        shiftType: "DAY",
        workingStation: "Borrow Pit 3 to Ch 14+200 Sub-base Embankment",
        operatorName: "Haileyesus Worku",
        operatorId: "EMP-DR-021",
        activityDesc: "Sub-base granular material haulage and dumping along bridge approach road",
        openingSmu: 1420.0,
        closingSmu: 1428.0,
        totalHours: 8.0,
        workingHours: 7.0,
        idleHours: 1.0,
        idleReason: "Queue at loader excavator and traffic diversion delay at crossing",
        breakdownHours: 0.0,
        fuelCouponNo: "FR-2024-0895",
        fuelLiters: 140.0,
        dispenserRef: "Central Site Depot Tank #01",
        fuelBurnRate: 20.0,
        tripsCount: 18,
        hauledDistanceKm: 216.0,
        status: "APPROVED",
        verifiedBy: "Kassahun Mengistu (Timekeeper)",
        approvedBy: "Eng. Sisay Bekele (Resident Engineer)",
        remarks: "Total 18 round trips completed (12 km round-trip distance). No tire punctures or issues.",
        equipmentId: dumptruck.id,
        projectId: project.id,
      },
    });

    // Shift Log 5: Dump Truck Day Shift Next Day
    await prisma.equipmentShiftLog.create({
      data: {
        logDate: new Date("2024-03-25T07:30:00Z"),
        shiftType: "DAY",
        workingStation: "Crusher Plant Yard to Central Concrete Batching Plant",
        operatorName: "Haileyesus Worku",
        operatorId: "EMP-DR-021",
        activityDesc: "Aggregate Grade 01 and 02 haulage to concrete batching aggregate bins",
        openingSmu: 1428.0,
        closingSmu: 1436.5,
        totalHours: 8.5,
        workingHours: 7.5,
        idleHours: 1.0,
        idleReason: "Weighbridge calibration and batching plant bin full standby",
        breakdownHours: 0.0,
        fuelCouponNo: "FR-2024-0911",
        fuelLiters: 150.0,
        dispenserRef: "Central Site Depot Tank #01",
        fuelBurnRate: 20.0,
        tripsCount: 22,
        hauledDistanceKm: 198.0,
        status: "APPROVED",
        verifiedBy: "Kassahun Mengistu (Timekeeper)",
        approvedBy: "Eng. Sisay Bekele (Resident Engineer)",
        remarks: "Aggregate bins 100% replenished for tomorrow's 180m3 deck slab concrete pour.",
        equipmentId: dumptruck.id,
        projectId: project.id,
      },
    });
  }

  console.log("Successfully seeded equipment daily shift logs and fuel requisitions!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
