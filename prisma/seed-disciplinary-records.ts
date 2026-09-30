import { PrismaClient } from "@prisma/client";
import {
  STATUTORY_OFFENSE_CATEGORIES,
  calculateStatutoryDailyWage,
  calculateFineAmount,
  calculateAppealDeadline,
} from "../src/lib/statutoryDiscipline";
import { formatEthiopianDate } from "../src/lib/ethiopianCalendar";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Labour Proclamation No. 1156/2019 Statutory Disciplinary Orders (Model DC-01)...");

  const employees = await prisma.employee.findMany({
    take: 3,
    orderBy: { employeeCode: "asc" },
  });

  const projects = await prisma.project.findMany({
    take: 3,
    orderBy: { code: "asc" },
  });

  if (employees.length === 0) {
    console.log("No employees found to seed disciplinary records.");
    return;
  }

  const p1 = projects[0] || null;
  const p2 = projects[1] || p1;
  const p3 = projects[2] || p1;

  // Case 1: Dawit Alemu - Unjustified Absence > 5 Days (Art. 27(1)(b))
  const emp1 = employees[0];
  const emp1DailyWage = calculateStatutoryDailyWage(Number(emp1.basicSalary));
  const date1 = new Date("2024-08-12T00:00:00.000Z");
  const eff1 = new Date("2024-08-16T00:00:00.000Z");

  await prisma.disciplinaryRecord.upsert({
    where: { recordNo: "DC-2026-0001" },
    update: {},
    create: {
      recordNo: "DC-2026-0001",
      employeeId: emp1.id,
      projectId: p1?.id || null,
      incidentDate: date1,
      incidentDateEth: formatEthiopianDate(date1),
      location: `${p1?.name || "Awash Project Site"} – Batching Plant Area`,
      offenseCategory: "ABSENTEEISM",
      statutoryArticle: "Article 27(1)(b)",
      offenseDetails:
        "The employee was absent from scheduled site duties for 6 consecutive working days (from August 5 to August 11, 2024) during critical bridge pier foundation casting without prior verbal or written notice to the resident site supervisor, disrupting shift scheduling.",
      witnesses: "Site Attendance Clerk biometric log, Shift Supervisor testimony (Eng. Hailu Negash)",
      employeeStatement:
        "The employee stated that an emergency occurred in his hometown regarding an ill family member, but conceded that he failed to reach out to the site office via phone or telegram to request authorized emergency leave.",
      plea: "ADMITTED",
      sanctionType: "FINAL_WARNING",
      fineAmount: calculateFineAmount(Number(emp1.basicSalary), 3),
      suspensionDays: 0,
      committeeChair: "Ato Solomon Girma (Disciplinary Board Chair)",
      unionRepName: "W/ro Martha Bekele (Labour Union Representative)",
      status: "SANCTION_APPROVED",
      hearingDate: new Date("2024-08-15T00:00:00.000Z"),
      effectiveDate: eff1,
      appealDeadline: calculateAppealDeadline(eff1),
    },
  });

  // Case 2: Abebe Kebede - Equipment Negligence / Damage (Art. 27(1)(h))
  const emp2 = employees[1] || employees[0];
  const emp2DailyWage = calculateStatutoryDailyWage(Number(emp2.basicSalary));
  const date2 = new Date("2024-08-18T00:00:00.000Z");
  const eff2 = new Date("2024-08-22T00:00:00.000Z");

  await prisma.disciplinaryRecord.upsert({
    where: { recordNo: "DC-2026-0002" },
    update: {},
    create: {
      recordNo: "DC-2026-0002",
      employeeId: emp2.id,
      projectId: p2?.id || null,
      incidentDate: date2,
      incidentDateEth: formatEthiopianDate(date2),
      location: `${p2?.name || "Megenagna Corridor"} – Excavation Zone B`,
      offenseCategory: "EQUIPMENT_DAMAGE",
      statutoryArticle: "Article 27(1)(h) & Article 30(3)",
      offenseDetails:
        "Failed to perform mandatory pre-start engine and hydraulic oil inspection on CAT 320D Hydraulic Excavator, operating the machine with low hydraulic level resulting in pump cavitation and component overheating. Cost of technical downtime estimated at 42,000 ETB.",
      witnesses: "Heavy Plant Workshop Inspector report (Job Card JC-2024-089), Fleet telematics log",
      employeeStatement:
        "Employee claimed that the dashboard oil pressure warning sensor was intermittent. However, workshop diagnostics proved the sensor was fully operational and fluid dipstick was dry.",
      plea: "DENIED",
      sanctionType: "FINE_DEDUCTION",
      fineAmount: calculateFineAmount(Number(emp2.basicSalary), 5),
      suspensionDays: 0,
      committeeChair: "Ato Solomon Girma",
      unionRepName: "Ato Tadesse Worku (Union Rep)",
      status: "ACTIVE",
      hearingDate: new Date("2024-08-21T00:00:00.000Z"),
      effectiveDate: eff2,
      appealDeadline: calculateAppealDeadline(eff2),
    },
  });

  // Case 3: Sara Tadesse - Safety Protocol Violation (Art. 27(1)(i))
  const emp3 = employees[2] || employees[0];
  const date3 = new Date("2024-07-25T00:00:00.000Z");
  const eff3 = new Date("2024-07-28T00:00:00.000Z");

  await prisma.disciplinaryRecord.upsert({
    where: { recordNo: "DC-2026-0003" },
    update: {},
    create: {
      recordNo: "DC-2026-0003",
      employeeId: emp3.id,
      projectId: p3?.id || null,
      incidentDate: date3,
      incidentDateEth: formatEthiopianDate(date3),
      location: `${p3?.name || "Bole Lemi Industrial Park"} – Substation Civil Works`,
      offenseCategory: "SAFETY_VIOLATION",
      statutoryArticle: "Article 27(1)(i) & Article 30(2)",
      offenseDetails:
        "Entered deep basement trench excavation exceeding 2.8 meters depth without wearing mandatory safety helmet (hard hat) and high-visibility vest, bypassing safety barrier during active crane overhead lifting.",
      witnesses: "HSE Site Safety Officer (W/ro Bethzatha Yilma), Photographic site inspection report",
      employeeStatement:
        "Employee acknowledged the infraction, explaining she had removed the helmet briefly due to excessive heat and forgot to put it back while inspecting concrete reinforcement cage.",
      plea: "ADMITTED",
      sanctionType: "WRITTEN_WARNING",
      fineAmount: null,
      suspensionDays: 0,
      committeeChair: "Ato Solomon Girma",
      unionRepName: "W/ro Martha Bekele",
      status: "ACTIVE",
      hearingDate: new Date("2024-07-27T00:00:00.000Z"),
      effectiveDate: eff3,
      appealDeadline: calculateAppealDeadline(eff3),
    },
  });

  // Case 4: Dawit Alemu - Refusal of Lawful Operational Directive (Article 30(1))
  const date4 = new Date("2024-06-10T00:00:00.000Z");
  const eff4 = new Date("2024-06-12T00:00:00.000Z");

  await prisma.disciplinaryRecord.upsert({
    where: { recordNo: "DC-2026-0004" },
    update: {},
    create: {
      recordNo: "DC-2026-0004",
      employeeId: emp1.id,
      projectId: p1?.id || null,
      incidentDate: date4,
      incidentDateEth: formatEthiopianDate(date4),
      location: "TNT Central Workshop – Kality Yard",
      offenseCategory: "INSUBORDINATION",
      statutoryArticle: "Article 30(1) / Enterprise Work Rules",
      offenseDetails:
        "Refused to comply with lawful verbal instruction from Section Engineer to assist with emergency night repair on Komatsu Loader before rainstorm.",
      witnesses: "Workshop Foreman (Ato Getachew Kebede)",
      employeeStatement:
        "Employee stated that his scheduled shift had ended 15 minutes prior, but acknowledged that enterprise collective agreement provides for emergency assistance during urgent operational threats.",
      plea: "ADMITTED",
      sanctionType: "VERBAL_WARNING",
      fineAmount: null,
      suspensionDays: 0,
      committeeChair: "Ato Solomon Girma",
      unionRepName: "Ato Tadesse Worku",
      status: "ACTIVE",
      hearingDate: new Date("2024-06-11T00:00:00.000Z"),
      effectiveDate: eff4,
      appealDeadline: calculateAppealDeadline(eff4),
    },
  });

  // Update employee disciplinary counts
  for (const emp of employees) {
    const c = await prisma.disciplinaryRecord.count({ where: { employeeId: emp.id } });
    await prisma.employee.update({
      where: { id: emp.id },
      data: { disciplinaryCount: c },
    });
  }

  console.log("✓ Seeded 4 canonical Model DC-01 disciplinary orders under Proclamation 1156/2019.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
