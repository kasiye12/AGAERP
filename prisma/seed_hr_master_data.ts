import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding HR & Organizational Master Data (HR Cards)...");

  // 1. DEPARTMENTS
  const departments = [
    {
      code: "DEP-ENG",
      name: "Civil Engineering & Technical Office",
      nameAmharic: "የሲቪል ምህንድስና እና ቴክኒክ መምሪያ",
      division: "Operations Division",
      headOfDepartment: "Eng. Dawit Tadesse",
      costCenterCode: "CC-101",
      description: "Structural design, BOQ verification, shop drawings, and technical engineering oversight.",
    },
    {
      code: "DEP-OPS",
      name: "Construction Project Operations",
      nameAmharic: "የኮንስትራክሽን ፕሮጀክቶች ኦፕሬሽን መምሪያ",
      division: "Operations Division",
      headOfDepartment: "Eng. Kassahun Wolde",
      costCenterCode: "CC-102",
      description: "Site execution, resident engineers, earthworks, and sub-contractor mobilization across project sites.",
    },
    {
      code: "DEP-PLANT",
      name: "Plant & Heavy Equipment Administration",
      nameAmharic: "የከባድ ማሽነሪዎችና መሣሪያዎች መምሪያ",
      division: "Technical & Logistics Division",
      headOfDepartment: "Ato Getachew Belay",
      costCenterCode: "CC-103",
      description: "Heavy earthmoving machinery, batching plants, preventive maintenance, and fleet logistics.",
    },
    {
      code: "DEP-FIN",
      name: "Finance, Treasury & Accounts",
      nameAmharic: "የፋይናንስና ሂሳብ መምሪያ",
      division: "Corporate Administration Division",
      headOfDepartment: "W/ro Martha Alemu",
      costCenterCode: "CC-104",
      description: "General Ledger, project cost accounting, bank guarantees, tax compliance, and commercial payroll.",
    },
    {
      code: "DEP-SCM",
      name: "Procurement & Supply Chain Management",
      nameAmharic: "የግዥና አቅርቦት ሰንሰለት መምሪያ",
      division: "Corporate Administration Division",
      headOfDepartment: "Ato Yonas Girma",
      costCenterCode: "CC-105",
      description: "Bulk cement, rebar, fuel procurement, import LCs, and centralized store warehouse distribution.",
    },
    {
      code: "DEP-HR",
      name: "Human Resources & Personnel Development",
      nameAmharic: "የሰው ኃይል አስተዳደርና ልማት መምሪያ",
      division: "Corporate Administration Division",
      headOfDepartment: "Ato Abebe Kebede",
      costCenterCode: "CC-106",
      description: "Recruitment, statutory payroll, POEPA pension, employee files, official letters, and labor relations.",
    },
    {
      code: "DEP-HSE",
      name: "Occupational Health, Safety & Environment",
      nameAmharic: "የደህንነት፣ ጤና እና አካባቢ ጥበቃ ክፍል",
      division: "Operations Division",
      headOfDepartment: "Sr. Almaz Desta",
      costCenterCode: "CC-107",
      description: "OSHA site compliance, PPE enforcement, workplace injury claims, and environmental clearance.",
    },
    {
      code: "DEP-LEG",
      name: "Legal Affairs & Commercial Contract Admin",
      nameAmharic: "የህግና ኮንትራት አስተዳደር ክፍል",
      division: "Executive Office",
      headOfDepartment: "Adv. Michael Haile",
      costCenterCode: "CC-108",
      description: "FIDIC conditions of contract, variation claims, dispute avoidance, and municipal licensure.",
    },
    {
      code: "DEP-QA",
      name: "Quality Assurance & Materials Testing Lab",
      nameAmharic: "የጥራት ቁጥጥርና የላቦራቶሪ ምርመራ ክፍል",
      division: "Operations Division",
      headOfDepartment: "Eng. Berhanu Mengistu",
      costCenterCode: "CC-109",
      description: "ASTM / EBCS compressive strength tests, soil compaction, aggregate gradation, and concrete quality.",
    },
  ];

  for (const dep of departments) {
    await prisma.department.upsert({
      where: { code: dep.code },
      update: dep,
      create: dep,
    });
  }
  console.log(`✓ Seeded ${departments.length} departments`);

  // Fetch created departments for relations
  const depMap = new Map();
  const allDeps = await prisma.department.findMany();
  for (const d of allDeps) {
    depMap.set(d.code, d.id);
  }

  // 2. JOB POSITIONS
  const positions = [
    {
      code: "POS-PM",
      title: "Project Manager",
      titleAmharic: "የፕሮጀክት ሥራ አስኪያጅ",
      departmentId: depMap.get("DEP-OPS"),
      gradeLevel: "Grade XI",
      minSalary: 65000.0,
      maxSalary: 95000.0,
      educationRequirement: "MSc / BSc in Civil Engineering or Construction Technology Management",
      experienceYears: 10,
      jobType: "FULL_TIME",
      description: "Overall site leadership, resource allocation, client liaison, FIDIC schedule and financial profitability.",
    },
    {
      code: "POS-RE",
      title: "Resident Project Engineer",
      titleAmharic: "ነዋሪ መሐንዲስ",
      departmentId: depMap.get("DEP-OPS"),
      gradeLevel: "Grade X",
      minSalary: 48000.0,
      maxSalary: 68000.0,
      educationRequirement: "BSc in Civil Engineering",
      experienceYears: 7,
      jobType: "FULL_TIME",
      description: "Direct site supervisory control, daily work sequencing, inspection approvals, and subcontractor coordination.",
    },
    {
      code: "POS-OE",
      title: "Office / Technical Engineer",
      titleAmharic: "የቴክኒክ መሐንዲስ",
      departmentId: depMap.get("DEP-ENG"),
      gradeLevel: "Grade IX",
      minSalary: 32000.0,
      maxSalary: 48000.0,
      educationRequirement: "BSc in Civil Engineering",
      experienceYears: 4,
      jobType: "FULL_TIME",
      description: "Preparation of interim payment certificates (IPC), variations, shop drawings, and bar bending schedules.",
    },
    {
      code: "POS-QS",
      title: "Quantity Surveyor",
      titleAmharic: "ብዛት ቀያሽ መሐንዲስ",
      departmentId: depMap.get("DEP-ENG"),
      gradeLevel: "Grade IX",
      minSalary: 30000.0,
      maxSalary: 45000.0,
      educationRequirement: "BSc in Construction Technology Management / Civil",
      experienceYears: 4,
      jobType: "FULL_TIME",
      description: "BOQ measurement, monthly work takeoff, subcontractor payment reconciliation, and cost variance reporting.",
    },
    {
      code: "POS-SURV",
      title: "Senior Geodetic Surveyor",
      titleAmharic: "ዋና የቅየሳ ባለሙያ",
      departmentId: depMap.get("DEP-ENG"),
      gradeLevel: "Grade VIII",
      minSalary: 25000.0,
      maxSalary: 38000.0,
      educationRequirement: "BSc / Diploma in Surveying Technology",
      experienceYears: 5,
      jobType: "FULL_TIME",
      description: "Total station baseline setup, GPS benchmark leveling, road centerlines, and elevation control.",
    },
    {
      code: "POS-FM",
      title: "General Site Foreman",
      titleAmharic: "ዋና የሳይት ፎርማን",
      departmentId: depMap.get("DEP-OPS"),
      gradeLevel: "Grade VII",
      minSalary: 20000.0,
      maxSalary: 30000.0,
      educationRequirement: "TVET Level IV in Building Construction / Experienced Craftsman",
      experienceYears: 8,
      jobType: "FULL_TIME",
      description: "Direct labor deployment, daily concrete casting, rebar fixing, and formwork assembly supervision.",
    },
    {
      code: "POS-MEC",
      title: "Heavy Duty Equipment Mechanic",
      titleAmharic: "የከባድ ማሽነሪ መካኒክ",
      departmentId: depMap.get("DEP-PLANT"),
      gradeLevel: "Grade VII",
      minSalary: 18000.0,
      maxSalary: 28000.0,
      educationRequirement: "TVET Level IV in Automotive / Heavy Equipment Mechanics",
      experienceYears: 5,
      jobType: "FULL_TIME",
      description: "Engine diagnostics, hydraulic pump repairs, 250h/500h preventive maintenance on CAT, Komatsu, and Volvo fleet.",
    },
    {
      code: "POS-COP",
      title: "Heavy Excavator & Crane Operator",
      titleAmharic: "የከባድ ኤክስካቫተር እና ክሬን ኦፕሬተር",
      departmentId: depMap.get("DEP-PLANT"),
      gradeLevel: "Grade VI",
      minSalary: 16000.0,
      maxSalary: 24000.0,
      educationRequirement: "8th Grade Complete + Professional Heavy Equipment Operator License (Special Grade)",
      experienceYears: 4,
      jobType: "FULL_TIME",
      description: "Safe machine operation, deep trench excavation, precast girder lifting, and daily pre-start SMU inspection.",
    },
    {
      code: "POS-ACC",
      title: "Senior Project Accountant",
      titleAmharic: "ዋና የሂሳብ ሹም",
      departmentId: depMap.get("DEP-FIN"),
      gradeLevel: "Grade VIII",
      minSalary: 24000.0,
      maxSalary: 35000.0,
      educationRequirement: "BA in Accounting & Finance",
      experienceYears: 5,
      jobType: "FULL_TIME",
      description: "Petty cash administration, project expense auditing, payroll withholding remittance, and bank reconciliations.",
    },
    {
      code: "POS-HRM",
      title: "HR & Personnel Officer",
      titleAmharic: "የሰው ኃይል ኦፊሰር",
      departmentId: depMap.get("DEP-HR"),
      gradeLevel: "Grade VII",
      minSalary: 18000.0,
      maxSalary: 26000.0,
      educationRequirement: "BA in Management / Human Resource Management",
      experienceYears: 3,
      jobType: "FULL_TIME",
      description: "Staff attendance, biometric logging, employment contracts, leave balances, and labor union relations.",
    },
    {
      code: "POS-SO",
      title: "Occupational Safety & Health Officer",
      titleAmharic: "የደህንነትና ጤና ኦፊሰር",
      departmentId: depMap.get("DEP-HSE"),
      gradeLevel: "Grade VII",
      minSalary: 18000.0,
      maxSalary: 28000.0,
      educationRequirement: "BSc in Environmental Health / OSH Certification",
      experienceYears: 3,
      jobType: "FULL_TIME",
      description: "Daily toolbox meetings, PPE distribution, incident reporting, scaffolding tagging, and fire prevention.",
    },
    {
      code: "POS-SK",
      title: "Central Storekeeper",
      titleAmharic: "ዋና የዕቃ ግምጃ ቤት ሹም",
      departmentId: depMap.get("DEP-SCM"),
      gradeLevel: "Grade VI",
      minSalary: 14000.0,
      maxSalary: 20000.0,
      educationRequirement: "Diploma in Supply Chain / Accounting",
      experienceYears: 3,
      jobType: "FULL_TIME",
      description: "Receiving Goods Note (Model 19 / GRN), Store Issue Vouchers (SIV / Model 20), bin cards, and stock inventory.",
    },
  ];

  for (const pos of positions) {
    await prisma.jobPosition.upsert({
      where: { code: pos.code },
      update: pos,
      create: pos,
    });
  }
  console.log(`✓ Seeded ${positions.length} job positions`);

  // 3. SALARY GRADES & SCALES
  const grades = [
    {
      code: "GRD-01",
      name: "Grade I - Support Staff / General Laborer",
      minBasicSalary: 4500.0,
      midBasicSalary: 6000.0,
      maxBasicSalary: 7500.0,
      transportAllowance: 2200.0,
      responsibilityAllowance: 0.0,
      description: "Unskilled site helpers, trench diggers, compound cleaners, and utility janitors.",
    },
    {
      code: "GRD-04",
      name: "Grade IV - Semi-Skilled Tradesman / Security",
      minBasicSalary: 9000.0,
      midBasicSalary: 12000.0,
      maxBasicSalary: 15000.0,
      transportAllowance: 2200.0,
      responsibilityAllowance: 500.0,
      description: "Assistant carpenters, masons, bar benders, compound security guards, and warehouse helpers.",
    },
    {
      code: "GRD-06",
      name: "Grade VI - Skilled Craftsman / Machine Operator",
      minBasicSalary: 15000.0,
      midBasicSalary: 19500.0,
      maxBasicSalary: 24000.0,
      transportAllowance: 2200.0,
      responsibilityAllowance: 1000.0,
      description: "Certified excavator operators, concrete pump operators, storekeepers, and junior technicians.",
    },
    {
      code: "GRD-07",
      name: "Grade VII - Junior Professional / Site Supervisor",
      minBasicSalary: 18000.0,
      midBasicSalary: 24000.0,
      maxBasicSalary: 30000.0,
      transportAllowance: 2200.0,
      responsibilityAllowance: 2000.0,
      description: "General site foremen, HR officers, safety officers, heavy equipment mechanics, and junior site engineers.",
    },
    {
      code: "GRD-08",
      name: "Grade VIII - Professional / Senior Surveyor",
      minBasicSalary: 24000.0,
      midBasicSalary: 31000.0,
      maxBasicSalary: 38000.0,
      transportAllowance: 2200.0,
      responsibilityAllowance: 3000.0,
      description: "Senior geodetic surveyors, project accountants, materials testing specialists, and procurement officers.",
    },
    {
      code: "GRD-09",
      name: "Grade IX - Senior Professional / Technical Engineer",
      minBasicSalary: 32000.0,
      midBasicSalary: 40000.0,
      maxBasicSalary: 48000.0,
      transportAllowance: 2200.0,
      responsibilityAllowance: 4500.0,
      description: "Quantity surveyors, technical office engineers, structural detailers, and senior contract specialists.",
    },
    {
      code: "GRD-10",
      name: "Grade X - Principal Engineer / Resident Engineer",
      minBasicSalary: 48000.0,
      midBasicSalary: 58000.0,
      maxBasicSalary: 68000.0,
      transportAllowance: 2200.0,
      responsibilityAllowance: 7500.0,
      description: "Resident project engineers, heavy plant managers, and assistant project managers.",
    },
    {
      code: "GRD-11",
      name: "Grade XI - Project Manager / Department Head",
      minBasicSalary: 65000.0,
      midBasicSalary: 80000.0,
      maxBasicSalary: 95000.0,
      transportAllowance: 2200.0,
      responsibilityAllowance: 10000.0,
      description: "Project managers for major civil infrastructure works, finance director, and operations director.",
    },
    {
      code: "GRD-12",
      name: "Grade XII - Executive Leadership / General Manager",
      minBasicSalary: 110000.0,
      midBasicSalary: 135000.0,
      maxBasicSalary: 160000.0,
      transportAllowance: 2200.0,
      responsibilityAllowance: 15000.0,
      description: "General manager, deputy general managers, and technical division directors.",
    },
  ];

  for (const grd of grades) {
    await prisma.salaryGrade.upsert({
      where: { code: grd.code },
      update: grd,
      create: grd,
    });
  }
  console.log(`✓ Seeded ${grades.length} salary grades`);

  // 4. WORK LOCATIONS
  const locations = [
    {
      code: "LOC-HQ",
      name: "TNT Head Office - Addis Ababa",
      nameAmharic: "ቲኤንቲ ዋና መሥሪያ ቤት - አዲስ አበባ",
      region: "Addis Ababa",
      locationType: "HEAD_OFFICE",
      siteAllowancePercent: 0.0,
      address: "Bole Sub-City, Woreda 03, House No. 892, Addis Ababa, Ethiopia",
    },
    {
      code: "LOC-KALITI",
      name: "Kaliti Central Plant & Equipment Depot",
      nameAmharic: "ቃሊቲ ማዕከላዊ የከባድ ማሽነሪ ግቢ",
      region: "Addis Ababa",
      locationType: "CENTRAL_WORKSHOP",
      siteAllowancePercent: 5.0,
      address: "Akaki Kaliti Industrial Zone, Addis Ababa",
    },
    {
      code: "LOC-BOLE",
      name: "Bole Road Expansion Corridor Project Site",
      nameAmharic: "ቦሌ መንገድ ማስፋፊያ ኮሪደር ፕሮጀክት",
      region: "Addis Ababa",
      locationType: "PROJECT_SITE",
      siteAllowancePercent: 10.0,
      address: "Bole Medhanialem to Airport Road, Addis Ababa",
    },
    {
      code: "LOC-AWASH",
      name: "Awash River Basin Bridge Construction Site",
      nameAmharic: "አዋሽ ወንዝ ድልድይ ኮንስትራክሽን ሳይት",
      region: "Afar / Oromia",
      locationType: "PROJECT_SITE",
      siteAllowancePercent: 25.0,
      address: "Metehara - Awash Junction Highway, Station 42+500",
    },
    {
      code: "LOC-AMBO",
      name: "Ambo University Referral Hospital Site",
      nameAmharic: "አምቦ ዩኒቨርሲቲ ሪፈራል ሆስፒታል ፕሮጀክት",
      region: "Oromia",
      locationType: "PROJECT_SITE",
      siteAllowancePercent: 15.0,
      address: "Ambo City West Shewa Zone, Oromia",
    },
    {
      code: "LOC-HAWASSA",
      name: "Hawassa Industrial Park Internal Logistics Hub",
      nameAmharic: "ሀዋሳ ኢንዱስትሪ ፓርክ የውስጥ መሰረተ ልማት",
      region: "Sidama",
      locationType: "PROJECT_SITE",
      siteAllowancePercent: 12.0,
      address: "Hawassa Eco-Industrial Zone Gate 2, Sidama Region",
    },
    {
      code: "LOC-DIRE",
      name: "Dire Dawa Dry Port Rail Spur Project Site",
      nameAmharic: "ድሬዳዋ ደረቅ ወደብ የባቡር መስመር ፕሮጀክት",
      region: "Dire Dawa",
      locationType: "PROJECT_SITE",
      siteAllowancePercent: 20.0,
      address: "Dire Dawa Free Trade Zone Junction, Dire Dawa",
    },
  ];

  for (const loc of locations) {
    await prisma.workLocation.upsert({
      where: { code: loc.code },
      update: loc,
      create: loc,
    });
  }
  console.log(`✓ Seeded ${locations.length} work locations`);

  // 5. EMPLOYEE GROUPS & CLASSES
  const groups = [
    {
      code: "GRP-PERM",
      name: "Permanent Staff (POEPA Pensionable)",
      nameAmharic: "ቋሚ ሠራተኛ (የግል ድርጅቶች ሠራተኞች ጡረታ ተጠቃሚ)",
      pensionApplicable: true,
      overtimeApplicable: true,
      leaveAccrualApplicable: true,
      noticePeriodDays: 30,
    },
    {
      code: "GRP-CONT",
      name: "Project Contract Staff (Fixed-Term Agreement)",
      nameAmharic: "የፕሮጀክት ኮንትራት ሠራተኛ (ለተወሰነ ጊዜ የተቀጠረ)",
      pensionApplicable: true,
      overtimeApplicable: true,
      leaveAccrualApplicable: true,
      noticePeriodDays: 30,
    },
    {
      code: "GRP-CASUAL",
      name: "Daily / Casual Laborer (Task-Based)",
      nameAmharic: "የቀን / ጊዜያዊ የቀን ሠራተኛ",
      pensionApplicable: false,
      overtimeApplicable: true,
      leaveAccrualApplicable: false,
      noticePeriodDays: 7,
    },
    {
      code: "GRP-EXPAT",
      name: "Expatriate Technical Specialist",
      nameAmharic: "የውጭ ሀገር ዜጋ ባለሙያ",
      pensionApplicable: false,
      overtimeApplicable: false,
      leaveAccrualApplicable: true,
      noticePeriodDays: 60,
    },
  ];

  for (const grp of groups) {
    await prisma.employeeGroup.upsert({
      where: { code: grp.code },
      update: grp,
      create: grp,
    });
  }
  console.log(`✓ Seeded ${groups.length} employee groups`);

  // 6. EMPLOYEE DOCUMENT TYPES
  const docTypes = [
    {
      code: "DOC-NATID",
      name: "National ID / Fayda / Kebele Resident ID",
      nameAmharic: "የብሔራዊ መታወቂያ / ፋይዳ / የቀበሌ መታወቂያ",
      category: "IDENTIFICATION",
      isMandatory: true,
      hasExpiry: true,
    },
    {
      code: "DOC-PASSPORT",
      name: "International Passport & Work Permit",
      nameAmharic: "ፓስፖርት እና የሥራ ፈቃድ",
      category: "LEGAL",
      isMandatory: false,
      hasExpiry: true,
    },
    {
      code: "DOC-DEGREE",
      name: "Higher Education Degree / Diploma / TVET Certificate",
      nameAmharic: "የትምህርት ደረጃ ማስረጃ (ዲግሪ / ዲፕሎማ)",
      category: "QUALIFICATION",
      isMandatory: true,
      hasExpiry: false,
    },
    {
      code: "DOC-TIN",
      name: "TIN Taxpayer Registration Card",
      nameAmharic: "የግብር ከፋይ መለያ ቁጥር (TIN)",
      category: "LEGAL",
      isMandatory: true,
      hasExpiry: false,
    },
    {
      code: "DOC-DRV",
      name: "Heavy Construction Machinery / Vehicle Driving License",
      nameAmharic: "የከባድ ማሽነሪ ወይም የተሸከርካሪ መንጃ ፈቃድ",
      category: "QUALIFICATION",
      isMandatory: false,
      hasExpiry: true,
    },
    {
      code: "DOC-MED",
      name: "Pre-Employment Medical & Substance Screening Certificate",
      nameAmharic: "የጤና ምርመራ እና የብቃት ማረጋገጫ ማስረጃ",
      category: "MEDICAL",
      isMandatory: true,
      hasExpiry: true,
    },
    {
      code: "DOC-PENS",
      name: "POEPA Pension Scheme Certificate / Yellow Book",
      nameAmharic: "የግል ድርጅቶች ሠራተኞች የጡረታ መታወቂያ ካርድ",
      category: "LEGAL",
      isMandatory: true,
      hasExpiry: false,
    },
  ];

  for (const dt of docTypes) {
    await prisma.employeeDocType.upsert({
      where: { code: dt.code },
      update: dt,
      create: dt,
    });
  }
  console.log(`✓ Seeded ${docTypes.length} employee document types`);

  // 7. DISCIPLINARY ACTION TYPES
  const discTypes = [
    {
      code: "DISC-VERBAL",
      name: "Verbal Counseling / Informal Warning",
      nameAmharic: "የቃል ማስጠንቀቂያ እና ምክር",
      severity: "LOW",
      labourLawArticle: "Ethiopian Labour Proclamation 1156/2019 Internal HR Policy",
      description: "First minor infraction recorded in supervisor logbook with formal advisory.",
    },
    {
      code: "DISC-WRITTEN1",
      name: "1st Formal Written Warning Letter",
      nameAmharic: "የመጀመሪያ የጽሁፍ ማስጠንቀቂያ ደብዳቤ",
      severity: "MEDIUM",
      labourLawArticle: "Ethiopian Labour Proclamation 1156/2019 Art. 27",
      description: "Formal letter signed by HR Director placed into permanent employee file, valid for 6 months.",
    },
    {
      code: "DISC-WRITTEN2",
      name: "2nd / Final Strict Warning Letter",
      nameAmharic: "የሁለተኛ እና የመጨረሻ የጽሁፍ ማስጠንቀቂያ",
      severity: "HIGH",
      labourLawArticle: "Ethiopian Labour Proclamation 1156/2019 Art. 27",
      description: "Notice of imminent termination upon subsequent safety or operational infraction within 1 year.",
    },
    {
      code: "DISC-FINE",
      name: "Disciplinary Salary Deduction / Fine",
      nameAmharic: "የደመወዝ ቅጣት (እስከ 1/3ኛ ደመወዝ)",
      severity: "HIGH",
      labourLawArticle: "Ethiopian Labour Proclamation 1156/2019 Art. 59",
      description: "Statutory fine not exceeding one-third of the employee's monthly basic salary.",
    },
    {
      code: "DISC-SUSP",
      name: "Suspension from Duty Without Pay",
      nameAmharic: "ከሥራና ከደመወዝ ለተወሰነ ጊዜ ማገድ",
      severity: "HIGH",
      labourLawArticle: "Ethiopian Labour Proclamation 1156/2019 Art. 27",
      description: "Temporary suspension pending formal committee investigation of severe breach.",
    },
    {
      code: "DISC-TERM",
      name: "Summary Termination of Employment Contract",
      nameAmharic: "የሥራ ውልን ያለማስጠንቀቂያ ማቋረጥ (ስንብት)",
      severity: "CRITICAL",
      labourLawArticle: "Ethiopian Labour Proclamation 1156/2019 Art. 27 (Gross Misconduct)",
      description: "Immediate termination for gross safety breach, intoxication, theft, or persistent insubordination.",
    },
  ];

  for (const disc of discTypes) {
    await prisma.disciplinaryType.upsert({
      where: { code: disc.code },
      update: disc,
      create: disc,
    });
  }
  console.log(`✓ Seeded ${discTypes.length} disciplinary types`);

  // 8. MASTER SKILLS & CERTIFICATIONS
  const skills = [
    {
      code: "SKL-AUTOCAD",
      name: "AutoCAD 2D/3D & Civil 3D Road Design",
      category: "SOFTWARE",
      description: "Highway alignment, cross-sections, cut/fill calculation, and shop drawing detailing.",
    },
    {
      code: "SKL-P6",
      name: "Primavera P6 CPM Schedule Management",
      category: "SOFTWARE",
      description: "WBS development, critical path analysis, resource loading, and baseline delay claim forensic.",
    },
    {
      code: "SKL-EXCAV",
      name: "Hydraulic Crawler Excavator Operation (CAT 330/Komatsu PC300)",
      category: "MACHINERY_OPERATOR",
      description: "Deep foundation digging, trenching, rock breaker hammer attachment, and slope grading.",
    },
    {
      code: "SKL-SURV",
      name: "Total Station & RTK Differential GPS Surveying",
      category: "TECHNICAL",
      description: "High-precision topographic mapping, bridge pier setting-out, and digital terrain modeling.",
    },
    {
      code: "SKL-CONC",
      name: "Concrete Batching Plant & Laboratory Testing",
      category: "TECHNICAL",
      description: "C25/C30/C40 mix design, slump test, cube casting, and Schmidt rebound hammer verification.",
    },
    {
      code: "SKL-WELD",
      name: "Certified Structural Arc & MIG Welding (3G/4G)",
      category: "TECHNICAL",
      description: "Structural steel truss fabrication, bridge deck bearing plates, and rebar cage splicing.",
    },
    {
      code: "SKL-OSH",
      name: "Occupational Safety & OSHA 30-Hour Construction Standards",
      category: "SAFETY",
      description: "Scaffolding safety, confined space entry, fall arrest systems, and fire hazard control.",
    },
    {
      code: "SKL-AMH",
      name: "Amharic & English Technical Communication",
      category: "LANGUAGE",
      description: "Fluency in official Ethiopian government communications, correspondence, and technical specifications.",
    },
  ];

  for (const skl of skills) {
    await prisma.masterSkill.upsert({
      where: { code: skl.code },
      update: skl,
      create: skl,
    });
  }
  console.log(`✓ Seeded ${skills.length} master skills`);

  console.log("All HR & Organizational Master Data successfully seeded!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
