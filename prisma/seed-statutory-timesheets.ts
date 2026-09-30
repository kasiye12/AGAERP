import { PrismaClient } from "@prisma/client";
import {
  calculateStatutoryOvertime,
  generateTimesheetNumber,
} from "../src/lib/statutoryOvertime";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Labour Proclamation No. 1156/2019 Statutory Timesheets & Overtime Records (Model TS-01)...");

  const [employees, projects] = await Promise.all([
    prisma.employee.findMany({ orderBy: { hireDate: "asc" } }),
    prisma.project.findMany({ take: 3 }),
  ]);

  if (employees.length === 0) {
    console.log("No employees found. Run base seed first.");
    return;
  }

  console.log(`Found ${employees.length} employees and ${projects.length} projects.`);

  // Clean existing timesheets to ensure clean canonical set
  await prisma.timeSheet.deleteMany();

  const primaryProject = projects[0];

  const timesheetData = [
    {
      empIndex: 0,
      month: 8,
      year: 2024,
      periodName: "August 2024 / ነሐሴ 2016",
      scheduledDays: 26,
      daysPresent: 26,
      daysOnLeave: 0,
      daysAbsent: 0,
      regularHours: 208,
      dayOtHours: 16,
      nightOtHours: 8,
      restDayOtHours: 8,
      holidayOtHours: 0,
      workLocation: "Awash River Bridge Pier 2 Casting",
      dutyDescription: "Supervising continuous structural concrete pour and night batching",
      timekeeperName: "Ato Yared Assefa",
      supervisorName: "Eng. Dawit Tadesse",
      remarks: "Critical path milestone casting required continuous 24-hour pour sequence.",
      syncedToPayroll: true,
    },
    {
      empIndex: 1,
      month: 8,
      year: 2024,
      periodName: "August 2024 / ነሐሴ 2016",
      scheduledDays: 26,
      daysPresent: 25,
      daysOnLeave: 1,
      daysAbsent: 0,
      regularHours: 200,
      dayOtHours: 20,
      nightOtHours: 12,
      restDayOtHours: 0,
      holidayOtHours: 8,
      workLocation: "Central QA/QC Materials Testing Laboratory",
      dutyDescription: "Accelerated ASTM cylinder compression testing and asphalt core sampling",
      timekeeperName: "W/t Tigist Mengistu",
      supervisorName: "Ato Kassahun Tsegaye",
      remarks: "Urgent 7-day cube testing for bridge deck prestressing tension sign-off.",
      syncedToPayroll: true,
    },
    {
      empIndex: 2,
      month: 8,
      year: 2024,
      periodName: "August 2024 / ነሐሴ 2016",
      scheduledDays: 26,
      daysPresent: 26,
      daysOnLeave: 0,
      daysAbsent: 0,
      regularHours: 208,
      dayOtHours: 24,
      nightOtHours: 16,
      restDayOtHours: 8,
      holidayOtHours: 0,
      workLocation: "Akaki Central Workshop & Heavy Plant Yard",
      dutyDescription: "Emergency Komatsu D85 transmission overhaul and hydraulic diagnostics",
      timekeeperName: "Ato Yared Assefa",
      supervisorName: "Eng. Berhanu Haile",
      remarks: "Weekend and night emergency repairs prevented site machinery stoppage.",
      syncedToPayroll: false,
    },
    {
      empIndex: 0,
      month: 7,
      year: 2024,
      periodName: "July 2024 / ሐምሌ 2016",
      scheduledDays: 26,
      daysPresent: 24,
      daysOnLeave: 2,
      daysAbsent: 0,
      regularHours: 192,
      dayOtHours: 12,
      nightOtHours: 4,
      restDayOtHours: 0,
      holidayOtHours: 0,
      workLocation: "Awash River Bridge Abutment Works",
      dutyDescription: "Deep pile foundation drilling and reinforcement cage installation",
      timekeeperName: "Ato Yared Assefa",
      supervisorName: "Eng. Dawit Tadesse",
      remarks: "High river level mitigation overtime.",
      syncedToPayroll: true,
    },
    {
      empIndex: 1,
      month: 7,
      year: 2024,
      periodName: "July 2024 / ሐምሌ 2016",
      scheduledDays: 26,
      daysPresent: 26,
      daysOnLeave: 0,
      daysAbsent: 0,
      regularHours: 208,
      dayOtHours: 14,
      nightOtHours: 6,
      restDayOtHours: 4,
      holidayOtHours: 0,
      workLocation: "Kality Central Batching Plant",
      dutyDescription: "Aggregates moisture calibration and high-early-strength cement sampling",
      timekeeperName: "W/t Tigist Mengistu",
      supervisorName: "Ato Kassahun Tsegaye",
      remarks: "Pre-pour aggregate grading checks.",
      syncedToPayroll: true,
    },
    {
      empIndex: 2,
      month: 7,
      year: 2024,
      periodName: "July 2024 / ሐምሌ 2016",
      scheduledDays: 26,
      daysPresent: 25,
      daysOnLeave: 1,
      daysAbsent: 0,
      regularHours: 200,
      dayOtHours: 18,
      nightOtHours: 10,
      restDayOtHours: 0,
      holidayOtHours: 0,
      workLocation: "Akaki Central Workshop",
      dutyDescription: "CAT 336D excavator bucket teeth replacement and hydraulic seal renewals",
      timekeeperName: "Ato Yared Assefa",
      supervisorName: "Eng. Berhanu Haile",
      remarks: "Scheduled 500-hour preventive maintenance overhaul.",
      syncedToPayroll: true,
    },
  ];

  for (let i = 0; i < timesheetData.length; i++) {
    const item = timesheetData[i];
    const employee = employees[item.empIndex % employees.length];
    const timesheetNo = generateTimesheetNumber(i + 1);

    const basicSalary = Number(employee.basicSalary);
    const overtimeCalc = calculateStatutoryOvertime(basicSalary, {
      dayOtHours: item.dayOtHours,
      nightOtHours: item.nightOtHours,
      restDayOtHours: item.restDayOtHours,
      holidayOtHours: item.holidayOtHours,
    });

    const record = await prisma.timeSheet.create({
      data: {
        timesheetNo,
        employeeId: employee.id,
        projectId: primaryProject ? primaryProject.id : null,
        month: item.month,
        year: item.year,
        periodName: item.periodName,
        scheduledDays: item.scheduledDays,
        daysPresent: item.daysPresent,
        daysOnLeave: item.daysOnLeave,
        daysAbsent: item.daysAbsent,
        regularHours: item.regularHours,
        dayOtHours: item.dayOtHours,
        nightOtHours: item.nightOtHours,
        restDayOtHours: item.restDayOtHours,
        holidayOtHours: item.holidayOtHours,
        totalOtHours: overtimeCalc.totalRawOtHours,
        hourlyRate: overtimeCalc.hourlyRate,
        dayOtPay: overtimeCalc.tiers.day.totalPay,
        nightOtPay: overtimeCalc.tiers.night.totalPay,
        restDayOtPay: overtimeCalc.tiers.restDay.totalPay,
        holidayOtPay: overtimeCalc.tiers.holiday.totalPay,
        grossOtPay: overtimeCalc.grossOtPay,
        workLocation: item.workLocation,
        dutyDescription: item.dutyDescription,
        timekeeperName: item.timekeeperName,
        supervisorName: item.supervisorName,
        remarks: item.remarks,
        status: "APPROVED",
        syncedToPayroll: item.syncedToPayroll,
      },
    });

    console.log(
      `✓ Created ${timesheetNo} for ${employee.firstName} ${employee.lastName} (${item.periodName}): OT ${overtimeCalc.totalRawOtHours} hrs (+${overtimeCalc.grossOtPay.toLocaleString()} ETB)`
    );
  }

  console.log("Statutory timesheets seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error seeding timesheets:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
