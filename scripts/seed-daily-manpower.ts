import { PrismaClient } from "@prisma/client";
import { formatEthiopianDate, gregorianToEthiopian } from "../src/lib/ethiopianCalendar";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Daily Manpower Reports...");

  const corridorProject = await prisma.project.findFirst({
    where: {
      OR: [
        { code: "PRJ-COR-001" },
        { name: { contains: "Corridor" } },
      ],
    },
  });

  const boleProject = await prisma.project.findFirst({
    where: {
      OR: [
        { code: "PRJ-ADDIS-15" },
        { name: { contains: "Bole" } },
      ],
    },
  });

  const awashProject = await prisma.project.findFirst({
    where: {
      OR: [
        { code: "PRJ-AWASH-01" },
        { name: { contains: "Bridge" } },
      ],
    },
  });

  if (!corridorProject && !boleProject) {
    console.log("No projects found to seed manpower for.");
    return;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const twoDaysAgo = new Date(today);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  // Seed Corridor Project - Today
  if (corridorProject) {
    const ethDate = formatEthiopianDate(today);

    const permanentRoster = [
      {
        employeeId: "emp-perm-01",
        name: "Tariku Moges",
        code: "EMP-TNT-101",
        position: "Resident Site Engineer",
        department: "Engineering & Construction",
        attendanceStatus: "PRESENT",
        hoursWorked: 8,
        dutyStation: "Site Office / Segment 1",
        supervisedActivities: "Pier 2 & Retaining wall QA inspections",
      },
      {
        employeeId: "emp-perm-02",
        name: "Abebe Kebede",
        code: "EMP-001",
        position: "Project Manager",
        department: "Engineering",
        attendanceStatus: "PRESENT",
        hoursWorked: 8,
        dutyStation: "Resident Engineer Camp",
        supervisedActivities: "Client & Consultant weekly progress walk",
      },
      {
        employeeId: "emp-perm-03",
        name: "Chala Bekele",
        code: "EMP-TNT-102",
        position: "Senior Heavy Equipment Operator",
        department: "Plant & Equipment",
        attendanceStatus: "PRESENT",
        hoursWorked: 8,
        dutyStation: "Excavator CAT 336D",
        supervisedActivities: "Sub-base trimming & trench backfilling",
      },
      {
        employeeId: "emp-perm-04",
        name: "Yared Haile",
        code: "EMP-TNT-104",
        position: "Central Storekeeper",
        department: "Procurement & Warehouse",
        attendanceStatus: "PRESENT",
        hoursWorked: 8,
        dutyStation: "Site Store / Container 02",
        supervisedActivities: "Rebar & cement bag issuance (Model 19 SIV)",
      },
    ];

    const contractRoster = [
      {
        employeeId: "emp-cont-01",
        name: "Hans Muller",
        code: "EMP-TNT-105",
        position: "Senior Asphalt Plant Specialist",
        department: "Technical Services",
        attendanceStatus: "PRESENT",
        shiftType: "DAY_SHIFT",
        hoursWorked: 8,
        otHours: 2,
        assignedZone: "Batching & Asphalt Plant",
        remarks: "Aggregate moisture content calibration",
      },
      {
        employeeId: "emp-cont-02",
        name: "Solomon Desta",
        code: "CNT-SUR-002",
        position: "Senior Site Surveyor",
        department: "Survey & Geomatics",
        attendanceStatus: "PRESENT",
        shiftType: "DAY_SHIFT",
        hoursWorked: 8,
        otHours: 1.5,
        assignedZone: "Chainage 12+400 - 13+000",
        remarks: "Total station centerline and elevation staking",
      },
      {
        employeeId: "emp-cont-03",
        name: "Fikadu Tsegaye",
        code: "CNT-FRM-007",
        position: "Junior Structural Foreman",
        department: "Site Operations",
        attendanceStatus: "PRESENT",
        shiftType: "DAY_SHIFT",
        hoursWorked: 8,
        otHours: 0,
        assignedZone: "Zone B - Terminal Bus Shelters",
        remarks: "Supervising carpenter and steel fixer gangs",
      },
      {
        employeeId: "emp-cont-04",
        name: "Ermias Assefa",
        code: "CNT-LAB-003",
        position: "Materials Lab Technician",
        department: "QA/QC",
        attendanceStatus: "PRESENT",
        shiftType: "DAY_SHIFT",
        hoursWorked: 8,
        otHours: 0,
        assignedZone: "On-site Testing Laboratory",
        remarks: "7-day concrete cube crushing and slump tests",
      },
    ];

    const dailyLaborRoster = [
      {
        id: "gang-01",
        gangLeader: "Mulugeta Bekele (Master Carpenter)",
        trade: "Carpentry & Formwork",
        tradeAmharic: "አናጺዎችና ፎርምዎርክ",
        skillLevel: "SKILLED",
        workerCount: 8,
        workerNames: "Mulugeta B., Dawit K., Teshome G., Birhanu A., Alene M., Yohannes T., Worku S., Tamirat E.",
        dailyRate: 900,
        regularHours: 8,
        otHours: 2,
        totalPay: 9900,
        taskDescription: "Abutment A & Pier 2 Cantilever formwork erection and tie-rod alignment",
        paymentStatus: "PENDING_PAYROLL",
      },
      {
        id: "gang-02",
        gangLeader: "Alazar Wolde (Steel Foreman)",
        trade: "Bar Bending & Steel Fixing",
        tradeAmharic: "ብረት አጣፊዎችና አስሪዎች",
        skillLevel: "SKILLED",
        workerCount: 10,
        workerNames: "Alazar W., Kassahun M., Hailemariam D., Girma T., Getu B., Dereje A., Samuel K., Daniel E., Nebiyu G., Solomon F.",
        dailyRate: 950,
        regularHours: 8,
        otHours: 2,
        totalPay: 13062.5,
        taskDescription: "Deck slab bottom rebar reinforcement tying (Ø24mm & Ø16mm high-yield steel)",
        paymentStatus: "PENDING_PAYROLL",
      },
      {
        id: "gang-03",
        gangLeader: "Tesfaye Negash (Concrete Foreman)",
        trade: "Concreting & Pouring",
        tradeAmharic: "ኮንክሪት ማፍሰስና ቫይብሬተር",
        skillLevel: "SEMI_SKILLED",
        workerCount: 14,
        workerNames: "Tesfaye N., Alemu K., Belayneh S., Chane M., Demeke G., Endale W., Fisseha T., Gebre A., Habte M., Jembere S., Kassa L., Lemma B., Mengistu D., Nigussie T.",
        dailyRate: 650,
        regularHours: 8,
        otHours: 3,
        totalPay: 14218.75,
        taskDescription: "C-30 concrete pouring for retaining wall RW-04 using boom pump and mechanical vibrators",
        paymentStatus: "PENDING_PAYROLL",
      },
      {
        id: "gang-04",
        gangLeader: "Girma Haile (Senior Mason)",
        trade: "Masonry & Stone Pitching",
        tradeAmharic: "ግንበኞችና ድንጋይ ፈላጮች",
        skillLevel: "SKILLED",
        workerCount: 6,
        workerNames: "Girma H., Assefa M., Bogale T., Chekole K., Desta W., Eyob B.",
        dailyRate: 850,
        regularHours: 8,
        otHours: 0,
        totalPay: 5100,
        taskDescription: "Dry stone masonry pitching for drainage slope protection Ch 12+100 - 12+250",
        paymentStatus: "PAID_DAILY_CASH",
      },
      {
        id: "gang-05",
        gangLeader: "Getachew Tola (Lead Helper)",
        trade: "Excavation & Earthwork Helpers",
        tradeAmharic: "የመቆፈሪያና አፈር አውራጅ ረዳቶች",
        skillLevel: "UNSKILLED",
        workerCount: 18,
        workerNames: "Getachew T., 17 helpers on muster roll",
        dailyRate: 450,
        regularHours: 8,
        otHours: 1,
        totalPay: 9618.75,
        taskDescription: "Foundation trench trimming, pipe bedding leveling and utility cable manual excavation",
        paymentStatus: "PENDING_PAYROLL",
      },
      {
        id: "gang-06",
        gangLeader: "Kefyalew Zewde",
        trade: "Traffic Safety Flagmen & Watchmen",
        tradeAmharic: "የትራፊክ ምልክት አሳዮችና ጠባቂዎች",
        skillLevel: "UNSKILLED",
        workerCount: 6,
        workerNames: "Kefyalew Z., Melaku A., Negash T., Oumer S., Petros D., Robel M.",
        dailyRate: 400,
        regularHours: 8,
        otHours: 4,
        totalPay: 4200,
        taskDescription: "Corridor vehicular traffic diversion and heavy machinery flag signaling at Megenagna junction",
        paymentStatus: "TELEBIRR_DISBURSED",
      },
    ];

    const gangDistribution = [
      { trade: "Supervision & Engineering", category: "SUPERVISION", count: 8, activity: "QA/QC, Setting-out & Site Management", location: "Entire Project Site" },
      { trade: "Carpentry & Shuttering", category: "SKILLED", count: 8, activity: "Pier 2 & Abutment A formwork", location: "Station 0+450" },
      { trade: "Bar Bending & Steel Fixing", category: "SKILLED", count: 10, activity: "Deck slab rebar installation", location: "Station 0+450" },
      { trade: "Concreting & Pouring", category: "SEMI_SKILLED", count: 14, activity: "Retaining wall RW-04 casting", location: "Station 0+800" },
      { trade: "Masonry & Stone Pitching", category: "SKILLED", count: 6, activity: "Drainage trapezoidal ditch pitching", location: "Station 1+200" },
      { trade: "Excavation & General Helpers", category: "UNSKILLED", count: 18, activity: "Trench excavation & site clearance", location: "Terminal Bay 3" },
      { trade: "Traffic Control & Flagmen", category: "UNSKILLED", count: 6, activity: "Traffic diversion & safety demarcation", location: "Main Roundabout Access" },
    ];

    await prisma.dailyManpowerReport.upsert({
      where: {
        projectId_reportDate_shiftType: {
          projectId: corridorProject.id,
          reportDate: today,
          shiftType: "DAY_SHIFT",
        },
      },
      update: {},
      create: {
        reportNumber: `OF/TNT/HR/019-2024-1109`,
        reportDate: today,
        reportDateEth: ethDate,
        projectId: corridorProject.id,
        shiftType: "DAY_SHIFT",
        weatherCondition: "CLEAR_SUNNY",
        siteCondition: "NORMAL",
        hoursLost: 0,
        temperatureCelsius: 23,
        workingHours: 8,
        permanentCount: 4,
        contractCount: 4,
        dailyCasualCount: 62,
        totalManpower: 70,
        skilledCasualCount: 24,
        unskilledCasualCount: 24,
        totalDailyWages: 56100,
        totalOvertimeHours: 82,
        totalOvertimePay: 14800,
        permanentRoster: JSON.stringify(permanentRoster),
        contractRoster: JSON.stringify(contractRoster),
        dailyLaborRoster: JSON.stringify(dailyLaborRoster),
        gangDistribution: JSON.stringify(gangDistribution),
        workActivities: "1. Concreting of retaining wall RW-04 (120m³ C-30 mix poured).\n2. Abutment A pier cantilever formwork alignment and tie-rod securing.\n3. Deck slab bottom layer rebar placement (Ø24mm and Ø16mm).\n4. Side drain stone pitching from Ch 12+100 to 12+250.\n5. Excavation and trimming for Terminal Bay 3 sub-base layer.",
        chainageLocation: "Ch 0+200 to Ch 1+450 (Megenagna Hub Sector)",
        safetyIncidents: "Zero lost-time injuries (LTI). Mandatory morning safety toolbox talk conducted on Working at Heights and PPE compliance.",
        adequateManpower: true,
        remarks: "Manpower deployment at 100% of planned resource curve. Additional 10 rebar benders recommended for tomorrow's top mat reinforcement tying.",
        preparedBy: "Yohannes Zeleke",
        preparedByTitle: "Site Timekeeper & HR Clerk",
        verifiedBy: "Tariku Moges",
        verifiedByTitle: "Resident Site Engineer",
        approvedBy: "Abebe Kebede",
        approvedByTitle: "Project Manager",
        status: "APPROVED",
      },
    });

    console.log("Seeded Corridor Today report.");

    // Seed Corridor Project - Yesterday
    const ethYesterday = formatEthiopianDate(yesterday);
    await prisma.dailyManpowerReport.upsert({
      where: {
        projectId_reportDate_shiftType: {
          projectId: corridorProject.id,
          reportDate: yesterday,
          shiftType: "DAY_SHIFT",
        },
      },
      update: {},
      create: {
        reportNumber: `OF/TNT/HR/019-2024-1108`,
        reportDate: yesterday,
        reportDateEth: ethYesterday,
        projectId: corridorProject.id,
        shiftType: "DAY_SHIFT",
        weatherCondition: "PARTLY_CLOUDY",
        siteCondition: "NORMAL",
        hoursLost: 0,
        temperatureCelsius: 22,
        workingHours: 8,
        permanentCount: 4,
        contractCount: 3,
        dailyCasualCount: 54,
        totalManpower: 61,
        skilledCasualCount: 22,
        unskilledCasualCount: 20,
        totalDailyWages: 48900,
        totalOvertimeHours: 64,
        totalOvertimePay: 11400,
        permanentRoster: JSON.stringify(permanentRoster),
        contractRoster: JSON.stringify(contractRoster.slice(0, 3)),
        dailyLaborRoster: JSON.stringify(dailyLaborRoster.slice(0, 5)),
        gangDistribution: JSON.stringify(gangDistribution.slice(0, 6)),
        workActivities: "Preparation for Retaining Wall RW-04 casting, site leveling, and drainage ditch excavation.",
        chainageLocation: "Ch 0+400 to Ch 1+200",
        safetyIncidents: "No safety incidents reported.",
        adequateManpower: true,
        remarks: "Normal progress achieved.",
        preparedBy: "Yohannes Zeleke",
        preparedByTitle: "Site Timekeeper & HR Clerk",
        verifiedBy: "Tariku Moges",
        verifiedByTitle: "Resident Site Engineer",
        approvedBy: "Abebe Kebede",
        approvedByTitle: "Project Manager",
        status: "APPROVED",
      },
    });
  }

  // Seed Bole Road Expansion
  if (boleProject) {
    const ethToday = formatEthiopianDate(today);

    const bolePermanent = [
      {
        employeeId: "emp-bole-01",
        name: "Kasiye Taye Eshete",
        code: "EMP-010",
        position: "software Administrator / Engineering Lead",
        department: "Engineering",
        attendanceStatus: "PRESENT",
        hoursWorked: 8,
        dutyStation: "Bole Site Field Office",
        supervisedActivities: "Site network, GPS rover base, and progress logging",
      },
      {
        employeeId: "emp-bole-02",
        name: "Dawit Alemu",
        code: "EMP-003",
        position: "Fleet Manager",
        department: "Logistics",
        attendanceStatus: "PRESENT",
        hoursWorked: 8,
        dutyStation: "Asphalt Paver & Roller staging zone",
        supervisedActivities: "Tipper dispatch coordination & fuel monitoring",
      },
    ];

    const boleContract = [
      {
        employeeId: "emp-bcont-01",
        name: "Moges Haile",
        code: "CNT-ENG-019",
        position: "Asphalt Laying Foreman",
        department: "Paving Division",
        attendanceStatus: "PRESENT",
        shiftType: "DAY_SHIFT",
        hoursWorked: 8,
        otHours: 3,
        assignedZone: "Ch 4+200 - 5+000 (Northbound Carriage)",
        remarks: "Wearing course bituminous concrete laying at 150°C",
      },
      {
        employeeId: "emp-bcont-02",
        name: "Tamrat Worku",
        code: "CNT-SUR-011",
        position: "Junior Surveyor",
        department: "Survey & Geomatics",
        attendanceStatus: "PRESENT",
        shiftType: "DAY_SHIFT",
        hoursWorked: 8,
        otHours: 1,
        assignedZone: "Asphalt level sensor stringlines",
        remarks: "Monitoring cross fall and surface tolerance",
      },
    ];

    const boleCasual = [
      {
        id: "bole-gang-01",
        gangLeader: "Asfaw Mengistu",
        trade: "Asphalt Raking & Surface Finishing",
        tradeAmharic: "አስፋልት ሬከሮችና አጨራረስ",
        skillLevel: "SKILLED",
        workerCount: 12,
        workerNames: "Asfaw M., 11 skilled asphalt finishers",
        dailyRate: 900,
        regularHours: 8,
        otHours: 2,
        totalPay: 13500,
        taskDescription: "Bituminous binder layer manual joint raking, edge trimming, and hand compaction",
        paymentStatus: "PENDING_PAYROLL",
      },
      {
        id: "bole-gang-02",
        gangLeader: "Dagne Bedane",
        trade: "Kerbstone Laying & Paving",
        tradeAmharic: "ከርቭስቶንና የእግረኛ መንገድ",
        skillLevel: "SKILLED",
        workerCount: 10,
        workerNames: "Dagne B., 9 masons and setters",
        dailyRate: 850,
        regularHours: 8,
        otHours: 1,
        totalPay: 9562.5,
        taskDescription: "Precast concrete kerbstone setting with mortar backing along walkway Ch 4+300",
        paymentStatus: "PENDING_PAYROLL",
      },
      {
        id: "bole-gang-03",
        gangLeader: "Wondwossen T.",
        trade: "Bitumen Tack Coat & Spraying Helpers",
        tradeAmharic: "የቢቱመን ርጭትና ማጽዳት ረዳቶች",
        skillLevel: "UNSKILLED",
        workerCount: 16,
        workerNames: "Wondwossen T., 15 site laborers",
        dailyRate: 480,
        regularHours: 8,
        otHours: 2,
        totalPay: 9600,
        taskDescription: "Air compressor dust sweeping, RC-70 prime coat spraying and traffic barricading",
        paymentStatus: "PENDING_PAYROLL",
      },
    ];

    const boleDistribution = [
      { trade: "Site Engineering & Supervision", category: "SUPERVISION", count: 4, activity: "Asphalt QC & Level control", location: "Ch 4+200 - 5+000" },
      { trade: "Asphalt Rakers & Finishers", category: "SKILLED", count: 12, activity: "Hot mix asphalt laying", location: "Northbound Roadway" },
      { trade: "Kerbstone Masons", category: "SKILLED", count: 10, activity: "Sidewalk kerbstone placement", location: "Pedestrian Walkway" },
      { trade: "Surface Preparation Helpers", category: "UNSKILLED", count: 16, activity: "Air sweeping & primer spraying", location: "Sub-base preparation" },
    ];

    await prisma.dailyManpowerReport.upsert({
      where: {
        projectId_reportDate_shiftType: {
          projectId: boleProject.id,
          reportDate: today,
          shiftType: "DAY_SHIFT",
        },
      },
      update: {},
      create: {
        reportNumber: `OF/TNT/HR/019-2024-BOL-1109`,
        reportDate: today,
        reportDateEth: ethToday,
        projectId: boleProject.id,
        shiftType: "DAY_SHIFT",
        weatherCondition: "CLEAR_SUNNY",
        siteCondition: "NORMAL",
        hoursLost: 0,
        temperatureCelsius: 25,
        workingHours: 8,
        permanentCount: 2,
        contractCount: 2,
        dailyCasualCount: 38,
        totalManpower: 42,
        skilledCasualCount: 22,
        unskilledCasualCount: 16,
        totalDailyWages: 32662.5,
        totalOvertimeHours: 64,
        totalOvertimePay: 8200,
        permanentRoster: JSON.stringify(bolePermanent),
        contractRoster: JSON.stringify(boleContract),
        dailyLaborRoster: JSON.stringify(boleCasual),
        gangDistribution: JSON.stringify(boleDistribution),
        workActivities: "Asphalt wearing course paving from Ch 4+200 to 4+850 (650 linear meters). Sidewalk kerbstone alignment and precast paver laying.",
        chainageLocation: "Ch 4+200 to Ch 5+000 (Airport Approach Way)",
        safetyIncidents: "No safety incidents. Full high-visibility vests and thermal protective footwear enforced.",
        adequateManpower: true,
        remarks: "Paving finished ahead of schedule. Road opens for morning traffic test.",
        preparedBy: "Binyam Bekele",
        preparedByTitle: "Bole Site Timekeeper",
        verifiedBy: "Moges Haile",
        verifiedByTitle: "Paving Division Foreman",
        approvedBy: "Getahun Wendmkun Adane",
        approvedByTitle: "Project Manager",
        status: "APPROVED",
      },
    });

    console.log("Seeded Bole Road Expansion report.");
  }

  // Seed Awash Bridge
  if (awashProject) {
    const ethToday = formatEthiopianDate(today);

    const awashPermanent = [
      {
        employeeId: "emp-aw-01",
        name: "Tariku Moges",
        code: "EMP-TNT-101",
        position: "Resident Site Engineer",
        department: "Engineering & Construction",
        attendanceStatus: "PRESENT",
        hoursWorked: 8,
        dutyStation: "Awash Gorge North Abutment",
        supervisedActivities: "Pier foundation pile cap reinforcement",
      },
    ];

    const awashContract = [
      {
        employeeId: "emp-awc-01",
        name: "Girma Welde",
        code: "CNT-ENG-044",
        position: "Bridge Structural Inspector",
        department: "Engineering",
        attendanceStatus: "PRESENT",
        shiftType: "DAY_SHIFT",
        hoursWorked: 8,
        otHours: 2,
        assignedZone: "Pier 1 Cofferdam",
        remarks: "Dewatering pump and bentonite slurry inspection",
      },
    ];

    const awashCasual = [
      {
        id: "awash-gang-01",
        gangLeader: "Hailu Tadesse (Deep Foundation Foreman)",
        trade: "Caisson & Pile Cap Steel Fixing",
        tradeAmharic: "የድልድይ ካሶንና ፓይል ካፕ ብረት አስሪዎች",
        skillLevel: "SKILLED",
        workerCount: 16,
        workerNames: "Hailu T., 15 heavy structural steel fixers",
        dailyRate: 1100,
        regularHours: 8,
        otHours: 3,
        totalPay: 25850,
        taskDescription: "Heavy Ø32mm high-strength rebar cage assembly and lowering into Bored Pile P-03",
        paymentStatus: "PENDING_PAYROLL",
      },
      {
        id: "awash-gang-02",
        gangLeader: "Abdi Mohammed",
        trade: "River Diversion & Dewatering Helpers",
        tradeAmharic: "የወንዝ አቅጣጫ ማስቀየሪያና የውሃ ማድረቂያ ረዳቶች",
        skillLevel: "UNSKILLED",
        workerCount: 22,
        workerNames: "Abdi M., 21 local laborers",
        dailyRate: 500,
        regularHours: 8,
        otHours: 2,
        totalPay: 14850,
        taskDescription: "Sandbag cofferdam raising and submersible dewatering pump suction maintenance",
        paymentStatus: "PENDING_PAYROLL",
      },
    ];

    const awashDistribution = [
      { trade: "Bridge Engineering & Inspection", category: "SUPERVISION", count: 2, activity: "Bored pile verticality check", location: "Pier 1" },
      { trade: "Heavy Steel Fixers", category: "SKILLED", count: 16, activity: "Pile cage fabrication", location: "Riverbank Rebar Yard" },
      { trade: "Dewatering & Earthwork Helpers", category: "UNSKILLED", count: 22, activity: "Sandbag placement & pumping", location: "Cofferdam P-01" },
    ];

    await prisma.dailyManpowerReport.upsert({
      where: {
        projectId_reportDate_shiftType: {
          projectId: awashProject.id,
          reportDate: today,
          shiftType: "DAY_SHIFT",
        },
      },
      update: {},
      create: {
        reportNumber: `OF/TNT/HR/019-2024-AW-1109`,
        reportDate: today,
        reportDateEth: ethToday,
        projectId: awashProject.id,
        shiftType: "DAY_SHIFT",
        weatherCondition: "CLEAR_SUNNY",
        siteCondition: "NORMAL",
        hoursLost: 0,
        temperatureCelsius: 32,
        workingHours: 8,
        permanentCount: 1,
        contractCount: 1,
        dailyCasualCount: 38,
        totalManpower: 40,
        skilledCasualCount: 16,
        unskilledCasualCount: 22,
        totalDailyWages: 40700,
        totalOvertimeHours: 92,
        totalOvertimePay: 14300,
        permanentRoster: JSON.stringify(awashPermanent),
        contractRoster: JSON.stringify(awashContract),
        dailyLaborRoster: JSON.stringify(awashCasual),
        gangDistribution: JSON.stringify(awashDistribution),
        workActivities: "Bored piling for Pier 1. Sandbag barrier stabilization against river flow surge. Steel cage lowering and sonic logging tube checks.",
        chainageLocation: "Awash Gorge Bridge Pier 1 (Ch 108+400)",
        safetyIncidents: "Strict life vest, harness, and lifeline protocol maintained over water.",
        adequateManpower: true,
        remarks: "Pile 3 boring completed to 28m depth. Tremie pipe concrete pour scheduled for 06:00 tomorrow.",
        preparedBy: "Kassahun D.",
        preparedByTitle: "Awash Bridge Timekeeper",
        verifiedBy: "Tariku Moges",
        verifiedByTitle: "Resident Site Engineer",
        approvedBy: "Abebe Kebede",
        approvedByTitle: "Project Manager",
        status: "APPROVED",
      },
    });

    console.log("Seeded Awash Bridge report.");
  }

  console.log("Seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
