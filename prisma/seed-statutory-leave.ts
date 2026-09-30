import { PrismaClient } from "@prisma/client";
import {
  calculateAnnualLeaveEntitlement,
  generateLeaveCertificateNumber,
  calculateSickLeavePayTiers,
} from "../src/lib/statutoryLeave";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Ethiopian Labour Proclamation No. 1156/2019 Statutory Leave Records (Model LR-01)...");

  const employees = await prisma.employee.findMany();
  if (employees.length === 0) {
    console.log("No employees found. Please run base seed first.");
    return;
  }

  // Find employees by gender and department
  const femaleEmployees = employees.filter(
    (e) => (e.gender || "").toUpperCase() === "FEMALE" || (e.gender || "").toUpperCase() === "F"
  );
  const maleEmployees = employees.filter(
    (e) => (e.gender || "").toUpperCase() === "MALE" || (e.gender || "").toUpperCase() === "M"
  );

  const emp1 = employees[0]; // e.g. Eng. Dawit or Kassahun
  const emp2 = femaleEmployees[0] || employees[1]; // female for maternity
  const emp3 = maleEmployees[0] || employees[2]; // male for paternity
  const emp4 = employees[3] || employees[0]; // for inpatient sick suspension
  const emp5 = employees[4] || employees[1]; // for family event / marriage

  console.log(`Using employees: ${emp1.firstName}, ${emp2.firstName}, ${emp3.firstName}, ${emp4.firstName}, ${emp5.firstName}`);

  // Clean existing sample leaves to ensure canonical Proclamation 1156/2019 dataset
  await prisma.leaveRequest.deleteMany();

  // 1. APPROVED ANNUAL VACATION LEAVE (Art. 77)
  const tenure1 = calculateAnnualLeaveEntitlement(emp1.hireDate, new Date(2024, 6, 1));
  await prisma.leaveRequest.create({
    data: {
      employeeId: emp1.id,
      leaveType: "ANNUAL",
      startDate: new Date("2024-07-01"),
      endDate: new Date("2024-07-16"), // 16 working days
      reason: "Annual vacation rest. Site management handed over to Assistant Resident Engineer.",
      status: "APPROVED",
      certificateNo: "LR-2024-0001",
      statutoryArticle: "Article 76–80",
      payTierBreakdown: "100% Full Wages (16 Days Paid)",
      reviewedBy: "Ato Abebe Kebede (HR Director)",
      reviewedAt: new Date("2024-06-25"),
      remarks: "Approved under Labour Proclamation No. 1156/2019 Article 77.",
      appliedAt: new Date("2024-06-20"),
    },
  });

  // 2. MATERNITY LEAVE (Art. 88: 120 CONSECUTIVE DAYS)
  await prisma.leaveRequest.create({
    data: {
      employeeId: emp2.id,
      leaveType: "MATERNITY",
      startDate: new Date("2024-05-01"),
      endDate: new Date("2024-08-28"), // 120 consecutive days
      reason: "Statutory maternity confinement (30 days pre-natal + 90 days post-natal).",
      status: "APPROVED",
      certificateNo: "LR-2024-0002",
      medicalCertNo: "MAT-DELIV-2024-098",
      hospitalName: "Gandhi Memorial Hospital, Addis Ababa",
      statutoryArticle: "Article 88",
      payTierBreakdown: "100% Full Remuneration (120 Consecutive Days)",
      reviewedBy: "Ato Abebe Kebede (HR Director)",
      reviewedAt: new Date("2024-04-20"),
      remarks: "Statutory entitlement granted with full pay and job protection.",
      appliedAt: new Date("2024-04-15"),
    },
  });

  // 3. PATERNITY LEAVE (Art. 81(2): 3 CONSECUTIVE DAYS)
  await prisma.leaveRequest.create({
    data: {
      employeeId: emp3.id,
      leaveType: "PATERNITY",
      startDate: new Date("2024-08-10"),
      endDate: new Date("2024-08-12"), // 3 consecutive days
      reason: "Paternity leave upon birth of newborn child.",
      status: "APPROVED",
      certificateNo: "LR-2024-0003",
      statutoryArticle: "Article 81(2)",
      payTierBreakdown: "100% Full Wages (3 Consecutive Days)",
      reviewedBy: "HR Operations Officer",
      reviewedAt: new Date("2024-08-09"),
      remarks: "Granted contemporaneously with child delivery.",
      appliedAt: new Date("2024-08-08"),
    },
  });

  // 4. ANNUAL LEAVE WITH ARTICLE 84 INPATIENT SICKNESS SUSPENSION
  // Employee was on annual leave, fell sick and hospitalized for 5 days.
  const suspendedLeave = await prisma.leaveRequest.create({
    data: {
      employeeId: emp4.id,
      leaveType: "ANNUAL",
      startDate: new Date("2024-09-01"),
      endDate: new Date("2024-09-18"), // 18 days
      reason: "Annual vacation. Suspended due to acute emergency appendectomy and inpatient admission.",
      status: "APPROVED",
      certificateNo: "LR-2024-0004",
      statutoryArticle: "Article 77 & 84",
      isSuspended: true,
      suspendedDate: new Date("2024-09-06"),
      suspensionRemarks: "Article 84 Inpatient Suspension: Hospitalized at Tikur Anbessa Hospital (Cert #HOSP-INP-2024-8841). 5 days converted to sick leave.",
      payTierBreakdown: "100% Full Wages (Annual Leave)",
      reviewedBy: "Chief Medical Officer / HR Director",
      reviewedAt: new Date("2024-08-28"),
      appliedAt: new Date("2024-08-25"),
    },
  });

  // Converted Sick Leave for hospitalization period
  await prisma.leaveRequest.create({
    data: {
      employeeId: emp4.id,
      leaveType: "SICK",
      startDate: new Date("2024-09-06"),
      endDate: new Date("2024-09-10"), // 5 days
      reason: `Article 84 Inpatient Hospitalization conversion from Annual Leave ${suspendedLeave.certificateNo}. Emergency appendectomy.`,
      status: "APPROVED",
      certificateNo: "LR-2024-0005",
      medicalCertNo: "HOSP-INP-2024-8841",
      hospitalName: "Tikur Anbessa Specialized Hospital",
      statutoryArticle: "Article 84 & 85–86",
      payTierBreakdown: "100% Full Wages (Article 86(2)(a) Inpatient)",
      reviewedBy: "Chief Medical Officer",
      reviewedAt: new Date("2024-09-06"),
      remarks: "Converted under Labour Proclamation No. 1156/2019 Article 84.",
      appliedAt: new Date("2024-09-06"),
    },
  });

  // 5. CERTIFIED MEDICAL SICK LEAVE (Art. 85 & 86: 3-TIER PAY)
  await prisma.leaveRequest.create({
    data: {
      employeeId: emp5.id,
      leaveType: "SICK",
      startDate: new Date("2024-09-15"),
      endDate: new Date("2024-09-28"), // 14 days
      reason: "Severe typhoid and malaria treatment requiring bed rest.",
      status: "APPROVED",
      certificateNo: "LR-2024-0006",
      medicalCertNo: "MC-YK-2024-3312",
      hospitalName: "Yekatit 12 Hospital Medical College",
      statutoryArticle: "Article 85–86",
      payTierBreakdown: "14d @ 100% pay (Tier 1: 1st Month)",
      reviewedBy: "Dr. Selamawit T. (Company Physician)",
      reviewedAt: new Date("2024-09-16"),
      remarks: "Certified medical certificate verified. Days counted against 180-day 12-month cap.",
      appliedAt: new Date("2024-09-15"),
    },
  });

  // 6. FAMILY EVENTS & BEREAVEMENT LEAVE (Art. 81(1): 3 WORKING DAYS)
  await prisma.leaveRequest.create({
    data: {
      employeeId: emp1.id,
      leaveType: "FAMILY_EVENT",
      startDate: new Date("2024-04-10"),
      endDate: new Date("2024-04-12"), // 3 days
      reason: "Mourning and funeral ceremonies for deceased parent (father).",
      status: "APPROVED",
      certificateNo: "LR-2024-0007",
      statutoryArticle: "Article 81(1)(b)",
      payTierBreakdown: "100% Full Wages (3 Working Days Paid)",
      reviewedBy: "Site Supervisor",
      reviewedAt: new Date("2024-04-10"),
      remarks: "Granted in accordance with Article 81(1)(b).",
      appliedAt: new Date("2024-04-09"),
    },
  });

  // 7. PENDING ANNUAL LEAVE REQUISITION (AWAITING APPROVAL)
  await prisma.leaveRequest.create({
    data: {
      employeeId: emp3.id,
      leaveType: "ANNUAL",
      startDate: new Date("2024-10-15"),
      endDate: new Date("2024-10-31"), // 17 working days
      reason: "Scheduled annual vacation per department leave roster. Earthwork operations handed over to Site Engineer.",
      status: "PENDING",
      certificateNo: "LR-2024-0008",
      statutoryArticle: "Article 76–80",
      payTierBreakdown: "100% Full Wages (Art. 77)",
      appliedAt: new Date("2024-09-28"),
    },
  });

  console.log("✓ Successfully seeded 7 canonical Statutory Leave records (Model LR-01) under Proclamation 1156/2019!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
