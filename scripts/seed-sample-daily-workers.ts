import { prisma } from "../src/lib/prisma";

function utcDay(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
}

async function main() {
  const projects = await prisma.project.findMany({
    select: { id: true, code: true, name: true, location: true },
  });
  const byCode = new Map(projects.map((p) => [p.code, p]));
  const pickProject = (code: string) => byCode.get(code) || projects[0] || null;

  const pBishoftu = pickProject("0096");
  const pCorridor = pickProject("0089");
  const pAmbo = pickProject("0049");
  const pDebreBirhan = pickProject("0061");

  const sampleWorkers = [
    {
      workerCode: "DW-1001",
      fullName: "Abebe Bikila Worku",
      fullNameAmharic: "አበበ ቢቂላ ወርቁ",
      phone: "+251-911-442211",
      nationalId: "ETH-AD-883920",
      trade: "Mason (ግንበኛ)",
      skillLevel: "SKILLED",
      department: "Finishing & Masonry Works",
      location: "Bishoftu Ethiopian Airlines 340 Villa Site",
      projectId: pBishoftu?.id || null,
      dailyWageRate: 650,
      overtimeHourlyRate: 110,
      hireDate: utcDay("2026-10-01"),
      notes: "Sample test mason crew lead",
    },
    {
      workerCode: "DW-1002",
      fullName: "Dawit Tadesse Mengistu",
      fullNameAmharic: "ዳዊት ታደሰ መንግስቱ",
      phone: "+251-912-335577",
      nationalId: "ETH-OR-772104",
      trade: "Carpenter / Formwork (አናጢ)",
      skillLevel: "SKILLED",
      department: "Civil Engineering & Structural Works",
      location: "Bishoftu Ethiopian Airlines 340 Villa Site",
      projectId: pBishoftu?.id || null,
      dailyWageRate: 620,
      overtimeHourlyRate: 105,
      hireDate: utcDay("2026-10-05"),
      notes: "Formwork & shuttering specialist",
    },
    {
      workerCode: "DW-1003",
      fullName: "Kifle Alemu Tesema",
      fullNameAmharic: "ክፍሌ አለሙ ተሰማ",
      phone: "+251-913-908812",
      nationalId: "ETH-AA-441092",
      trade: "Bar Bender / Steel Fixer (ፈረጃዮ)",
      skillLevel: "SKILLED",
      department: "Civil Engineering & Structural Works",
      location: "Addis Ababa Smart Corridor Transit Sites",
      projectId: pCorridor?.id || null,
      dailyWageRate: 600,
      overtimeHourlyRate: 100,
      hireDate: utcDay("2026-10-12"),
      notes: "Rebar cutting & tying crew",
    },
    {
      workerCode: "DW-1004",
      fullName: "Tesfaye Bekele Gudeta",
      fullNameAmharic: "ተስፋዬ በቀለ ጉደታ",
      phone: "+251-911-776621",
      nationalId: "ETH-AA-339182",
      trade: "Foreman / Gang Leader (ፎርማን)",
      skillLevel: "SKILLED",
      department: "Site Operations",
      location: "Addis Ababa Smart Corridor Transit Sites",
      projectId: pCorridor?.id || null,
      dailyWageRate: 800,
      overtimeHourlyRate: 135,
      hireDate: utcDay("2026-09-15"),
      notes: "Corridor daily gang supervisor",
    },
    {
      workerCode: "DW-1005",
      fullName: "Mulugeta Haile Giorgis",
      fullNameAmharic: "ሙሉጌታ ኃይሌ ጊዮርጊስ",
      phone: "+251-914-129044",
      nationalId: "ETH-OR-551901",
      trade: "Daily Laborer (የቀን ሠራተኛ)",
      skillLevel: "UNSKILLED",
      department: "Earthworks & Road Construction",
      location: "Ambo Teaching & Referral Hospital Site",
      projectId: pAmbo?.id || null,
      dailyWageRate: 350,
      overtimeHourlyRate: 60,
      hireDate: utcDay("2026-11-01"),
      notes: "Trenching & material handling",
    },
    {
      workerCode: "DW-1006",
      fullName: "Chaltu Gemechu Tola",
      fullNameAmharic: "ጫልቱ ገመቹ ቶላ",
      phone: "+251-920-663218",
      nationalId: "ETH-OR-610283",
      trade: "Concrete Mixer Crew",
      skillLevel: "SEMI_SKILLED",
      department: "Concrete & Batching Crew",
      location: "Ambo Teaching & Referral Hospital Site",
      projectId: pAmbo?.id || null,
      dailyWageRate: 450,
      overtimeHourlyRate: 75,
      hireDate: utcDay("2026-11-03"),
      notes: "Concrete pour & curing support",
    },
    {
      workerCode: "DW-1007",
      fullName: "Hassen Mohammed Ahmed",
      fullNameAmharic: "ሀሰን መሀመድ አህመድ",
      phone: "+251-918-550192",
      nationalId: "ETH-AM-918273",
      trade: "Plasterer (ለሳኝ)",
      skillLevel: "SKILLED",
      department: "Finishing & Masonry Works",
      location: "Debre Birhan WWTP Project Site",
      projectId: pDebreBirhan?.id || null,
      dailyWageRate: 580,
      overtimeHourlyRate: 95,
      hireDate: utcDay("2026-10-20"),
      notes: "Tank waterproofing & plastering",
    },
    {
      workerCode: "DW-1008",
      fullName: "Tigist Kebede Ayele",
      fullNameAmharic: "ትግስት ከበደ አየለ",
      phone: "+251-910-883411",
      nationalId: "ETH-AA-204911",
      trade: "Daily Laborer (የቀን ሠራተኛ)",
      skillLevel: "UNSKILLED",
      department: "Camp & Site Logistics",
      location: "Addis Ababa Head Office",
      projectId: null,
      dailyWageRate: 360,
      overtimeHourlyRate: 65,
      hireDate: utcDay("2026-11-10"),
      notes: "Head office yard loading/unloading crew",
    },
  ];

  const today = new Date();
  const baseUtc = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 0, 0, 0, 0)
  );
  const dayKeys: string[] = [];
  for (let offset = 4; offset >= 0; offset--) {
    const d = new Date(baseUtc.getTime() - offset * 86400000);
    dayKeys.push(d.toISOString().split("T")[0]);
  }

  let createdWorkers = 0;
  let upsertedAttendances = 0;

  for (let i = 0; i < sampleWorkers.length; i++) {
    const sw = sampleWorkers[i];
    const worker = await prisma.dailyWorker.upsert({
      where: { workerCode: sw.workerCode },
      create: {
        ...sw,
        status: "ACTIVE",
      },
      update: {
        fullName: sw.fullName,
        fullNameAmharic: sw.fullNameAmharic,
        phone: sw.phone,
        nationalId: sw.nationalId,
        trade: sw.trade,
        skillLevel: sw.skillLevel,
        department: sw.department,
        location: sw.location,
        projectId: sw.projectId,
        dailyWageRate: sw.dailyWageRate,
        overtimeHourlyRate: sw.overtimeHourlyRate,
        notes: sw.notes,
        status: "ACTIVE",
      },
    });
    createdWorkers++;

    for (let dIdx = 0; dIdx < dayKeys.length; dIdx++) {
      const workDate = utcDay(dayKeys[dIdx]);
      // Deterministic realistic pattern across the 5 days
      let attendanceStatus: "PRESENT" | "HALF_DAY" | "ABSENT" = "PRESENT";
      if ((i + dIdx) % 7 === 0) attendanceStatus = "HALF_DAY";
      else if (i === 6 && dIdx === 2) attendanceStatus = "ABSENT";

      const approvedDays =
        attendanceStatus === "PRESENT" ? 1 : attendanceStatus === "HALF_DAY" ? 0.5 : 0;
      const regularHours = approvedDays * 8;
      const otHours =
        attendanceStatus === "PRESENT" && (i + dIdx) % 3 === 0 ? 2 : 0;
      const calculatedWage =
        Math.round(
          (approvedDays * sw.dailyWageRate + otHours * sw.overtimeHourlyRate) * 100
        ) / 100;
      const approvalStatus =
        dIdx <= 1 ? "PAID" : dIdx <= 3 ? "APPROVED" : "PENDING";

      await prisma.dailyWorkerAttendance.upsert({
        where: { workerId_workDate: { workerId: worker.id, workDate } },
        create: {
          workerId: worker.id,
          workDate,
          projectId: sw.projectId,
          location: sw.location,
          department: sw.department,
          attendanceStatus,
          approvedDays,
          regularHours,
          otHours,
          dailyRateApplied: sw.dailyWageRate,
          calculatedWage,
          approvalStatus,
          approvedBy: approvalStatus !== "PENDING" ? "Site Timekeeper" : null,
          approvedAt: approvalStatus !== "PENDING" ? new Date() : null,
          remarks: "Sample test daily attendance log",
        },
        update: {},
      });
      upsertedAttendances++;
    }
  }

  console.log(
    `SEEDED_DAILY_WORKERS=${createdWorkers}, UPSERTED_ATTENDANCES=${upsertedAttendances}, DATES=${dayKeys.join(",")}`
  );
}

main()
  .catch((err) => {
    console.error("Failed seeding sample daily workers:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
