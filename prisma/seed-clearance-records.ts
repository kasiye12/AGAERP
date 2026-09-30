import { PrismaClient } from "@prisma/client";
import {
  calculateStatutorySeverance,
  calculateStatutoryDailyWage,
} from "../src/lib/statutoryClearance";
import { formatEthiopianDate } from "../src/lib/ethiopianCalendar";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Labour Proclamation No. 1156/2019 Statutory Clearance & Service Certificates (Model TC-01)...");

  const employees = await prisma.employee.findMany({
    take: 3,
    orderBy: { employeeCode: "asc" },
  });

  const projects = await prisma.project.findMany({
    take: 3,
    orderBy: { code: "asc" },
  });

  if (employees.length === 0) {
    console.log("No employees found to seed clearance records.");
    return;
  }

  const p1 = projects[0] || null;
  const p2 = projects[1] || p1;
  const p3 = projects[2] || p1;

  // Case 1: Sara Tadesse - Expiration of Fixed Term Contract (4.5 Years Tenure)
  const emp1 = employees[2] || employees[0];
  const hire1 = new Date(emp1.hireDate);
  const term1 = new Date("2024-08-30T00:00:00.000Z");
  const calc1 = calculateStatutorySeverance(
    Number(emp1.basicSalary),
    hire1,
    term1,
    "EXPIRY_OF_CONTRACT",
    { unusedLeaveDays: 18, noticeDays: 0, deductions: 1200 }
  );

  await prisma.clearanceRecord.upsert({
    where: { clearanceNo: "TC-2026-0001" },
    update: {},
    create: {
      clearanceNo: "TC-2026-0001",
      employeeId: emp1.id,
      projectId: p1?.id || null,
      terminationDate: term1,
      terminationDateEth: formatEthiopianDate(term1),
      terminationType: "EXPIRY_OF_CONTRACT",
      reasonDescription:
        "Completion of contracted project duration for Awash Bridge Substructure Package. Handover successfully concluded.",
      hireDateSnapshot: hire1,
      tenureYears: calc1.tenureYears,
      tenureMonths: calc1.tenureMonths,
      dailyWage: calc1.dailyWage,
      severanceDays: calc1.severanceDays,
      severancePay: calc1.severancePay,
      unusedLeaveDays: calc1.unusedLeaveDays,
      unusedLeavePayout: calc1.unusedLeavePayout,
      noticePay: calc1.noticePay,
      grossTerminalBenefit: calc1.grossTerminalBenefit,
      deductions: calc1.deductions,
      netTerminalPay: calc1.netTerminalPay,
      siteToolsCleared: true,
      siteToolsOfficer: "Eng. Hailu Negash (Resident Engineer)",
      siteToolsDate: new Date("2024-08-28T00:00:00.000Z"),
      storeInventoryCleared: true,
      storeKeeperOfficer: "Ato Getachew Kebede (Warehouse Storekeeper)",
      storeKeeperDate: new Date("2024-08-28T00:00:00.000Z"),
      fleetTransportCleared: true,
      fleetOfficer: "Ato Solomon Worku (Fleet Dispatcher)",
      fleetDate: new Date("2024-08-29T00:00:00.000Z"),
      financeSettled: true,
      financeOfficer: "W/ro Tigist Lemma (Chief Accountant)",
      financeDate: new Date("2024-08-29T00:00:00.000Z"),
      itAccessRevoked: true,
      itOfficer: "Ato Dawit Tadesse (IT Systems Admin)",
      itDate: new Date("2024-08-30T00:00:00.000Z"),
      securityPassReturned: true,
      securityOfficer: "Ato Bekele Desta (Compound Security Chief)",
      securityDate: new Date("2024-08-30T00:00:00.000Z"),
      jobSummary:
        "Supervised ASTM & EBCS concrete core compressive tests, aggregate sieve grading, and rebar tensile certifications.",
      conductGrade: "EXCELLENT",
      certificateNotes:
        "Demonstrated outstanding professional diligence, meticulous laboratory compliance, and exemplary team ethics.",
      status: "TERMINAL_PAY_DISBURSED",
      disbursedAt: new Date("2024-09-02T00:00:00.000Z"),
      approvedBy: "Ato Solomon Girma (Finance Controller)",
    },
  });

  // Case 2: Abebe Kebede - Reduction of Workforce / Redundancy (Art. 28(2) & 29)
  const emp2 = employees[1] || employees[0];
  const hire2 = new Date(emp2.hireDate);
  const term2 = new Date("2024-07-31T00:00:00.000Z");
  const calc2 = calculateStatutorySeverance(
    Number(emp2.basicSalary),
    hire2,
    term2,
    "REDUCTION_OF_WORKFORCE",
    { unusedLeaveDays: 22, noticeDays: 30, deductions: 2500 }
  );

  await prisma.clearanceRecord.upsert({
    where: { clearanceNo: "TC-2026-0002" },
    update: {},
    create: {
      clearanceNo: "TC-2026-0002",
      employeeId: emp2.id,
      projectId: p2?.id || null,
      terminationDate: term2,
      terminationDateEth: formatEthiopianDate(term2),
      terminationType: "REDUCTION_OF_WORKFORCE",
      reasonDescription:
        "Demobilization following completion of bulk earthwork and corridor pavement phase at Megenagna Bus Terminal.",
      hireDateSnapshot: hire2,
      tenureYears: calc2.tenureYears,
      tenureMonths: calc2.tenureMonths,
      dailyWage: calc2.dailyWage,
      severanceDays: calc2.severanceDays,
      severancePay: calc2.severancePay,
      unusedLeaveDays: calc2.unusedLeaveDays,
      unusedLeavePayout: calc2.unusedLeavePayout,
      noticePay: calc2.noticePay,
      grossTerminalBenefit: calc2.grossTerminalBenefit,
      deductions: calc2.deductions,
      netTerminalPay: calc2.netTerminalPay,
      siteToolsCleared: true,
      siteToolsOfficer: "Eng. Meron Fekadu",
      siteToolsDate: new Date("2024-07-29T00:00:00.000Z"),
      storeInventoryCleared: true,
      storeKeeperOfficer: "Ato Getachew Kebede",
      storeKeeperDate: new Date("2024-07-29T00:00:00.000Z"),
      fleetTransportCleared: true,
      fleetOfficer: "Ato Solomon Worku",
      fleetDate: new Date("2024-07-30T00:00:00.000Z"),
      financeSettled: true,
      financeOfficer: "W/ro Tigist Lemma",
      financeDate: new Date("2024-07-30T00:00:00.000Z"),
      itAccessRevoked: true,
      itOfficer: "Ato Dawit Tadesse",
      itDate: new Date("2024-07-31T00:00:00.000Z"),
      securityPassReturned: false,
      securityOfficer: null,
      securityDate: null,
      jobSummary:
        "Operated CAT 320D hydraulic excavator and Komatsu loaders across high-volume corridor excavation and grading.",
      conductGrade: "VERY_GOOD",
      certificateNotes:
        "High mechanical proficiency and zero worksite lost-time injuries throughout tenure.",
      status: "CLEARANCE_IN_PROGRESS",
    },
  });

  // Case 3: Dawit Alemu - Voluntary Resignation (Leave Payout, No Severance)
  const emp3 = employees[0];
  const hire3 = new Date(emp3.hireDate);
  const term3 = new Date("2024-06-25T00:00:00.000Z");
  const calc3 = calculateStatutorySeverance(
    Number(emp3.basicSalary),
    hire3,
    term3,
    "RESIGNATION",
    { unusedLeaveDays: 16, noticeDays: 0, deductions: 0 }
  );

  await prisma.clearanceRecord.upsert({
    where: { clearanceNo: "TC-2026-0003" },
    update: {},
    create: {
      clearanceNo: "TC-2026-0003",
      employeeId: emp3.id,
      projectId: p3?.id || null,
      terminationDate: term3,
      terminationDateEth: formatEthiopianDate(term3),
      terminationType: "RESIGNATION",
      reasonDescription:
        "Voluntary resignation to pursue overseas graduate academic scholarship. Handover completed with 30-day notice.",
      hireDateSnapshot: hire3,
      tenureYears: calc3.tenureYears,
      tenureMonths: calc3.tenureMonths,
      dailyWage: calc3.dailyWage,
      severanceDays: 0,
      severancePay: 0,
      unusedLeaveDays: calc3.unusedLeaveDays,
      unusedLeavePayout: calc3.unusedLeavePayout,
      noticePay: 0,
      grossTerminalBenefit: calc3.grossTerminalBenefit,
      deductions: 0,
      netTerminalPay: calc3.netTerminalPay,
      siteToolsCleared: true,
      siteToolsOfficer: "Eng. Hailu Negash",
      storeInventoryCleared: true,
      storeKeeperOfficer: "Ato Getachew Kebede",
      fleetTransportCleared: true,
      fleetOfficer: "Ato Solomon Worku",
      financeSettled: true,
      financeOfficer: "W/ro Tigist Lemma",
      itAccessRevoked: true,
      itOfficer: "Ato Dawit Tadesse",
      securityPassReturned: true,
      securityOfficer: "Ato Bekele Desta",
      jobSummary:
        "Managed enterprise fleet dispatching, preventive maintenance work orders, and fuel optimization telemetry.",
      conductGrade: "EXCELLENT",
      certificateNotes:
        "Exemplary service record, reliable team coordination, and dedicated operational stewardship.",
      status: "DEPARTMENTALLY_CLEARED",
    },
  });

  console.log("✓ Seeded 3 canonical Model TC-01 clearance and service certificate records under Proclamation 1156/2019.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
