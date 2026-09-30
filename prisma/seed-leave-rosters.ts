import { PrismaClient } from "@prisma/client";
import {
  calculateAnnualLeaveRosterEntitlement,
  generateRosterNumber,
} from "../src/lib/statutoryLeaveRoster";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding canonical Model AL-01 Annual Leave Roster records...");

  const employees = await prisma.employee.findMany({
    orderBy: { employeeCode: "asc" },
  });
  const projects = await prisma.project.findMany();

  if (employees.length === 0) {
    console.log("No employees found. Skipping leave roster seeding.");
    return;
  }

  const emp1 = employees.find((e) => e.employeeCode === "EMP-001") || employees[0];
  const emp2 = employees.find((e) => e.employeeCode === "EMP-002") || employees[1] || employees[0];
  const emp3 = employees.find((e) => e.employeeCode === "EMP-003") || employees[2] || employees[0];
  const emp4 = employees.find((e) => e.employeeCode === "EMP-004") || employees[3] || employees[0];

  const projAwash = projects.find((p) => p.name.includes("Awash")) || projects[0];
  const projBole = projects.find((p) => p.name.includes("Bole")) || projects[1] || projects[0];

  // Case 1: Q1 Batch Roster - Senior Site Engineer (EMP-001)
  const ent1 = calculateAnnualLeaveRosterEntitlement(new Date(emp1.hireDate), new Date("2025-01-01"), 0);
  const roster1 = await prisma.annualLeaveRoster.upsert({
    where: { rosterNo: "AL-2025-0001" },
    update: {},
    create: {
      rosterNo: "AL-2025-0001",
      employeeId: emp1.id,
      projectId: projAwash?.id || null,
      calendarYear: 2025,
      calendarYearEth: "2017 ዓ.ም",
      department: emp1.department,
      hireDateSnapshot: emp1.hireDate,
      tenureYears: ent1.tenureYears,
      baseStatutoryDays: ent1.baseStatutoryDays,
      serviceIncrementDays: ent1.serviceIncrementDays,
      statutoryDays: ent1.statutoryDays,
      carriedOverDays: 0,
      totalEntitlementDays: ent1.totalEntitlementDays,
      staggeredBatch: "BATCH_Q1",
      scheduledStart: new Date("2025-01-20T00:00:00Z"),
      scheduledEnd: new Date("2025-02-08T00:00:00Z"),
      scheduledDurationDays: ent1.statutoryDays,
      reliefEmployeeId: emp2.id,
      reliefEmployeeName: `${emp2.firstName} ${emp2.lastName}`,
      handoverPlan:
        "Structural pier casting inspection responsibilities temporarily delegated to Eng. Dawit. Daily concrete test logs maintained in Site Office A.",
      isPostponed: false,
      consecutivePostponementYears: 0,
      status: "HR_APPROVED",
      supervisorName: "Eng. Hailemariam Assefa (Project Manager)",
      hrApproverName: "W/ro Bethlehem Tadesse (HR Director)",
      remarks: "Annual vacation schedule finalized in compliance with Art. 78 of Labour Proclamation 1156/2019.",
    },
  });

  // Case 2: Q2 Batch Roster with Carried-Over Days under Art. 79 - Surveyor (EMP-002)
  const ent2 = calculateAnnualLeaveRosterEntitlement(new Date(emp2.hireDate), new Date("2025-01-01"), 4);
  const roster2 = await prisma.annualLeaveRoster.upsert({
    where: { rosterNo: "AL-2025-0002" },
    update: {},
    create: {
      rosterNo: "AL-2025-0002",
      employeeId: emp2.id,
      projectId: projBole?.id || null,
      calendarYear: 2025,
      calendarYearEth: "2017 ዓ.ም",
      department: emp2.department,
      hireDateSnapshot: emp2.hireDate,
      tenureYears: ent2.tenureYears,
      baseStatutoryDays: ent2.baseStatutoryDays,
      serviceIncrementDays: ent2.serviceIncrementDays,
      statutoryDays: ent2.statutoryDays,
      carriedOverDays: 4,
      totalEntitlementDays: ent2.totalEntitlementDays,
      staggeredBatch: "BATCH_Q2",
      scheduledStart: new Date("2025-04-14T00:00:00Z"),
      scheduledEnd: new Date("2025-05-08T00:00:00Z"),
      scheduledDurationDays: ent2.totalEntitlementDays,
      reliefEmployeeId: emp3.id,
      reliefEmployeeName: `${emp3.firstName} ${emp3.lastName}`,
      handoverPlan:
        "Total station calibration certificates and GPS control benchmarks handed over to Assistant Surveyor. Drainage invert levels pinned.",
      isPostponed: false,
      consecutivePostponementYears: 0,
      status: "HR_APPROVED",
      supervisorName: "Eng. Samuel Kebede (Resident Engineer)",
      hrApproverName: "W/ro Bethlehem Tadesse (HR Director)",
      remarks: "Includes 4 statutory carried-over days from 2024 postponement within Art. 79(3) limit.",
    },
  });

  // Case 3: Q3 Batch Roster with Active Postponement under Art. 79 - Plant Mechanic (EMP-003)
  const ent3 = calculateAnnualLeaveRosterEntitlement(new Date(emp3.hireDate), new Date("2025-01-01"), 0);
  const roster3 = await prisma.annualLeaveRoster.upsert({
    where: { rosterNo: "AL-2025-0003" },
    update: {},
    create: {
      rosterNo: "AL-2025-0003",
      employeeId: emp3.id,
      projectId: projAwash?.id || null,
      calendarYear: 2025,
      calendarYearEth: "2017 ዓ.ም",
      department: emp3.department,
      hireDateSnapshot: emp3.hireDate,
      tenureYears: ent3.tenureYears,
      baseStatutoryDays: ent3.baseStatutoryDays,
      serviceIncrementDays: ent3.serviceIncrementDays,
      statutoryDays: ent3.statutoryDays,
      carriedOverDays: 0,
      totalEntitlementDays: ent3.totalEntitlementDays,
      staggeredBatch: "BATCH_Q3",
      scheduledStart: new Date("2025-07-07T00:00:00Z"),
      scheduledEnd: new Date("2025-07-26T00:00:00Z"),
      scheduledDurationDays: ent3.statutoryDays,
      reliefEmployeeId: emp4.id,
      reliefEmployeeName: `${emp4.firstName} ${emp4.lastName}`,
      handoverPlan: "Heavy equipment workshop overhaul schedule coordinated with Depot Lead.",
      isPostponed: true,
      postponementReason: "OPERATIONAL_REQUIREMENT",
      postponementJustification:
        "Urgent mobilization for continuous night-shift superstructure deck slab casting requiring dedicated lead mechanic on site (Art. 79(1)).",
      postponedToDate: new Date("2025-11-10T00:00:00Z"),
      postponementApprovedBy: "Ato Yonas Tesfaye (Operations VP)",
      consecutivePostponementYears: 1,
      status: "POSTPONED",
      supervisorName: "Eng. Hailemariam Assefa (Project Manager)",
      hrApproverName: "W/ro Bethlehem Tadesse (HR Director)",
      remarks: "Postponed for 1st consecutive year under Proclamation 1156/2019 Art. 79. Must be taken before 2026 deadline.",
    },
  });

  // Case 4: Q4 Batch Roster - Finance & Procurement Officer (EMP-004)
  const ent4 = calculateAnnualLeaveRosterEntitlement(new Date(emp4.hireDate), new Date("2025-01-01"), 0);
  const roster4 = await prisma.annualLeaveRoster.upsert({
    where: { rosterNo: "AL-2025-0004" },
    update: {},
    create: {
      rosterNo: "AL-2025-0004",
      employeeId: emp4.id,
      projectId: null,
      calendarYear: 2025,
      calendarYearEth: "2017 ዓ.ም",
      department: emp4.department,
      hireDateSnapshot: emp4.hireDate,
      tenureYears: ent4.tenureYears,
      baseStatutoryDays: ent4.baseStatutoryDays,
      serviceIncrementDays: ent4.serviceIncrementDays,
      statutoryDays: ent4.statutoryDays,
      carriedOverDays: 0,
      totalEntitlementDays: ent4.totalEntitlementDays,
      staggeredBatch: "BATCH_Q4",
      scheduledStart: new Date("2025-10-13T00:00:00Z"),
      scheduledEnd: new Date("2025-10-31T00:00:00Z"),
      scheduledDurationDays: ent4.statutoryDays,
      reliefEmployeeId: emp1.id,
      reliefEmployeeName: `${emp1.firstName} ${emp1.lastName}`,
      handoverPlan: "Store issue vouchers (SIV) and monthly supplier balance reconciliations delegated to Senior Accountant.",
      isPostponed: false,
      consecutivePostponementYears: 0,
      status: "SUPERVISOR_ENDORSED",
      supervisorName: "Ato Girma Wolde (Finance Head)",
      hrApproverName: null,
      remarks: "Proposed for Q4 rotation. Pending final annual endorsement by HR department.",
    },
  });

  console.log("Successfully seeded 4 Model AL-01 Annual Leave Roster entries:");
  console.log(`- ${roster1.rosterNo} (${emp1.firstName} ${emp1.lastName}, Q1 - HR_APPROVED)`);
  console.log(`- ${roster2.rosterNo} (${emp2.firstName} ${emp2.lastName}, Q2 - HR_APPROVED, Carried Over)`);
  console.log(`- ${roster3.rosterNo} (${emp3.firstName} ${emp3.lastName}, Q3 - POSTPONED Art. 79)`);
  console.log(`- ${roster4.rosterNo} (${emp4.firstName} ${emp4.lastName}, Q4 - SUPERVISOR_ENDORSED)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
