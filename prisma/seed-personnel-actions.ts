import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Phase 161: Personnel Lifecycle & Mobility Operations...");

  // 1. Ensure realistic construction workforce
  const employeesData = [
    {
      employeeCode: "EMP-TNT-101",
      firstName: "Tariku",
      lastName: "Moges",
      nameAmharic: "ታሪኩ ሞገስ",
      gender: "Male",
      department: "Engineering & Construction",
      position: "Resident Site Engineer",
      positionAmharic: "ተቆጣጣሪ መሃንዲስ",
      basicSalary: 38000,
      hireDate: new Date("2022-03-15"),
      employmentType: "PERMANENT",
      location: "Awash Bridge Construction",
      grade: "E-IV",
      bankAccount: "1000293849182",
    },
    {
      employeeCode: "EMP-TNT-102",
      firstName: "Chala",
      lastName: "Bekele",
      nameAmharic: "ጫላ በቀለ",
      gender: "Male",
      department: "Plant & Equipment",
      position: "Senior Heavy Equipment Operator",
      positionAmharic: "ከፍተኛ የከባድ ማሽነሪ ኦፕሬተር",
      basicSalary: 24000,
      hireDate: new Date("2021-06-10"),
      employmentType: "PERMANENT",
      location: "Awash Bridge Construction",
      grade: "T-III",
      bankAccount: "1000492817263",
    },
    {
      employeeCode: "EMP-TNT-103",
      firstName: "Tigist",
      lastName: "Girma",
      nameAmharic: "ትዕግስት ግርማ",
      gender: "Female",
      department: "Human Resources",
      position: "Senior HR Specialist",
      positionAmharic: "ከፍተኛ የሰው ሀብት ባለሙያ",
      basicSalary: 28000,
      hireDate: new Date("2023-01-08"),
      employmentType: "PERMANENT",
      location: "TNT Head Office - Addis Ababa",
      grade: "P-II",
      bankAccount: "1000928374615",
    },
    {
      employeeCode: "EMP-TNT-104",
      firstName: "Yared",
      lastName: "Haile",
      nameAmharic: "ያሬድ ኃይሌ",
      gender: "Male",
      department: "Procurement & Warehouse",
      position: "Central Storekeeper",
      positionAmharic: "ዋና የዕቃ ግምጃ ቤት ኃላፊ",
      basicSalary: 21000,
      hireDate: new Date("2021-11-20"),
      employmentType: "PERMANENT",
      location: "TNT Central Store - Kality Depot",
      grade: "O-II",
      bankAccount: "1000738291048",
    },
    {
      employeeCode: "EMP-TNT-105",
      firstName: "Hans",
      lastName: "Muller",
      nameAmharic: "ሃንስ ሙለር",
      gender: "Male",
      department: "Technical Services",
      position: "Senior Asphalt Plant Specialist",
      positionAmharic: "ከፍተኛ የአስፋልት ፕላንት ስፔሻሊስት",
      basicSalary: 95000,
      hireDate: new Date("2024-02-01"),
      employmentType: "CONTRACTUAL",
      location: "Bole Road Expansion",
      grade: "EXP-I",
      bankAccount: "1000847291039",
    },
  ];

  for (const emp of employeesData) {
    await prisma.employee.upsert({
      where: { employeeCode: emp.employeeCode },
      update: {
        basicSalary: emp.basicSalary,
        position: emp.position,
        location: emp.location,
      },
      create: {
        ...emp,
        dateOfBirth: new Date("1988-05-12"),
      },
    });
  }

  // Fetch employees to attach actions
  const allEmployees = await prisma.employee.findMany();
  const tariku = allEmployees.find((e) => e.employeeCode === "EMP-TNT-101") || allEmployees[0];
  const chala = allEmployees.find((e) => e.employeeCode === "EMP-TNT-102") || allEmployees[1];
  const tigist = allEmployees.find((e) => e.employeeCode === "EMP-TNT-103") || allEmployees[2];
  const yared = allEmployees.find((e) => e.employeeCode === "EMP-TNT-104") || allEmployees[0];
  const hans = allEmployees.find((e) => e.employeeCode === "EMP-TNT-105") || allEmployees[1];

  // 2. Clear old test actions
  await prisma.personnelAction.deleteMany({});
  await prisma.passportRecord.deleteMany({});
  await prisma.reimbursementRequest.deleteMany({});
  await prisma.airlineTicket.deleteMany({});

  // 3. Seed Personnel Actions covering all operations
  console.log("Seeding Personnel Actions...");

  // Action 1: TRANSFER_EMPLOYEE
  await prisma.personnelAction.create({
    data: {
      actionNumber: "TRF-2026-0001",
      actionType: "TRANSFER_EMPLOYEE",
      title: "Inter-Project Site Relocation to Bole Road Expansion",
      status: "APPROVED",
      effectiveDate: new Date("2026-10-15"),
      employeeId: chala.id,
      fromProjectName: "Awash Bridge Construction",
      toProjectName: "Bole Road Expansion",
      fromLocation: "Awash, Afar Region",
      toLocation: "Bole Corridor, Addis Ababa",
      transferAllowance: 6500.0,
      housingType: "PER_DIEM",
      reason: "Urgent need for Caterpillar 336D excavator operator at Bole Road earthworks",
      remarks: "Transfer allowance of 6,500 ETB approved by Project Director",
      requestedBy: "Eng. Abebe Kebede (PM)",
      approvedBy: "Ato Solomon (HR Director)",
      approvedAt: new Date(),
    },
  });

  // Action 2: ABSCONDING_EMPLOYEE
  await prisma.personnelAction.create({
    data: {
      actionNumber: "ABSC-2026-0001",
      actionType: "ABSCONDING_EMPLOYEE",
      title: "AWOL Notification & Payroll Freeze - Site Laborer",
      status: "APPROVED",
      effectiveDate: new Date("2026-09-28"),
      employeeId: yared.id,
      lastDutyDate: new Date("2026-09-25"),
      policeReportRef: "POL-AWA-4491/2026",
      laborOfficeDate: new Date("2026-10-02"),
      payrollFrozen: true,
      unreturnedAssets: "Safety Helmet, High-Vis Vest, Heavy Boots, Store Key #4",
      reason: "Unauthorized absence from Awash Bridge depot exceeding 5 consecutive working days without notice",
      remarks: "Statutory notice sent to Federal Ministry of Labor. Payroll suspended immediately.",
      requestedBy: "Site Supervisor",
      approvedBy: "Ato Solomon (HR Director)",
      approvedAt: new Date(),
    },
  });

  // Action 3: CANCELLATION_REQUEST
  await prisma.personnelAction.create({
    data: {
      actionNumber: "CAN-REQ-2026-0001",
      actionType: "CANCELLATION_REQUEST",
      title: "Resignation Request - 30-Day Notice Clearance Initiated",
      status: "PENDING",
      effectiveDate: new Date("2026-11-01"),
      employeeId: tigist.id,
      cancellationType: "RESIGNATION",
      noticePeriodDays: 30,
      reason: "Pursuing postgraduate studies abroad starting November 2026",
      remarks: "Clearance form dispatched to Department Heads for asset verification.",
      requestedBy: "Tigist Girma",
      approvedBy: null,
    },
  });

  // Action 4: CANCEL_EMPLOYEE
  await prisma.personnelAction.create({
    data: {
      actionNumber: "EXIT-2026-0001",
      actionType: "CANCEL_EMPLOYEE",
      title: "Employment Cancellation & Final Settlement Disbursement",
      status: "COMPLETED",
      effectiveDate: new Date("2026-09-30"),
      employeeId: tariku.id,
      cancellationType: "END_OF_CONTRACT",
      clearanceRef: "CLR-2026-089",
      gratuityAmount: 45000.0,
      leaveEncashment: 18500.0,
      deductionsAmount: 3200.0,
      netSettlement: 60300.0,
      reason: "Scheduled project package completion. All department clearances verified.",
      remarks: "Net settlement of 60,300 ETB approved for disbursement via PV-01.",
      requestedBy: "HR Exit Desk",
      approvedBy: "Ato Solomon (HR Director)",
      approvedAt: new Date("2026-09-30"),
    },
  });

  // Action 5: PROMOTE_EMPLOYEE
  await prisma.personnelAction.create({
    data: {
      actionNumber: "PROM-2026-0001",
      actionType: "PROMOTE_EMPLOYEE",
      title: "Promotion to Senior Project Engineer & Salary Adjustment",
      status: "APPROVED",
      effectiveDate: new Date("2026-10-01"),
      employeeId: tariku.id,
      previousPosition: "Resident Site Engineer",
      newPosition: "Senior Project Engineer",
      previousGrade: "E-IV",
      newGrade: "E-V",
      previousSalary: 38000.0,
      newSalary: 48000.0,
      salaryIncrement: 10000.0,
      reason: "Exceptional performance in managing Awash River foundation piling works ahead of schedule",
      remarks: "Promotion approved by General Manager and Board of Directors",
      requestedBy: "Eng. Abebe Kebede",
      approvedBy: "General Manager",
      approvedAt: new Date(),
    },
  });

  // Action 6: REHIRE_EMPLOYEE
  await prisma.personnelAction.create({
    data: {
      actionNumber: "REH-2026-0001",
      actionType: "REHIRE_EMPLOYEE",
      title: "Re-employment of Former Heavy Grader Specialist",
      status: "APPROVED",
      effectiveDate: new Date("2026-10-10"),
      employeeId: chala.id,
      previousServiceYears: 3.5,
      rehireDesignation: "Chief Heavy Plant Operator",
      rehireSalary: 29000.0,
      contractType: "PERMANENT",
      reason: "Returning specialist previously deployed on Modjo-Hawassa expressway",
      remarks: "Seniority retained; health screening completed satisfactorily.",
      requestedBy: "Equipment Dept Head",
      approvedBy: "Ato Solomon (HR Director)",
      approvedAt: new Date(),
    },
  });

  // Action 7: BULK_TRANSFER
  const bulkRef = "BULK-TRF-2026-01";
  await prisma.personnelAction.create({
    data: {
      actionNumber: "BTRF-2026-0001",
      actionType: "BULK_TRANSFER",
      title: "Bulk Crew Mobilization: Awash Earthworks Gang to Bole Road",
      status: "COMPLETED",
      effectiveDate: new Date("2026-10-12"),
      employeeId: chala.id,
      bulkBatchRef: bulkRef,
      fromProjectName: "Awash Bridge Construction",
      toProjectName: "Bole Road Expansion",
      fromLocation: "Awash Depot",
      toLocation: "Bole Corridor Site Camp",
      transferAllowance: 4000.0,
      housingType: "CAMP",
      reason: "Completion of Awash excavation; immediate redeployment of machinery operators and riggers",
      remarks: "Batch transfer of 4 operators with dedicated crew transport and camp allocation",
      requestedBy: "Logistics Coordinator",
      approvedBy: "Operations Director",
      approvedAt: new Date(),
    },
  });

  // Action 8: CHANGE_REQUEST
  await prisma.personnelAction.create({
    data: {
      actionNumber: "CR-2026-0001",
      actionType: "CHANGE_REQUEST",
      title: "Payroll Bank Account Update (Commercial Bank of Ethiopia)",
      status: "APPROVED",
      effectiveDate: new Date("2026-10-05"),
      employeeId: tigist.id,
      changeField: "BANK_ACCOUNT",
      oldValue: "1000928374615 (CBE Mexico Branch)",
      newValue: "1000998822114 (CBE Bole Medhanialem Branch)",
      reason: "Relocated closer to Bole area; opened convenient local account",
      remarks: "Account confirmation letter verified by HR payroll officer",
      requestedBy: "Tigist Girma",
      approvedBy: "Payroll Manager",
      approvedAt: new Date(),
    },
  });

  // 4. Seed Passport Records (Document Custody & Expiry)
  console.log("Seeding Passport Records...");
  await prisma.passportRecord.create({
    data: {
      recordNumber: "PASS-2026-0001",
      employeeId: hans.id,
      passportNumber: "C78291048",
      nationality: "German",
      issueDate: new Date("2020-04-10"),
      expiryDate: new Date("2026-10-31"), // Expiring in ~25 days!
      issuingAuthority: "Bundesrepublik Deutschland",
      custodyStatus: "IN_COMPANY_CUSTODY",
      safeBoxLocation: "HQ-SAFE-A1",
      visaNumber: "ETH-WV-99120",
      visaType: "WORK_VISA",
      visaExpiryDate: new Date("2026-11-15"),
      workPermitNumber: "MOL-EXP-2024/09",
      workPermitExpiry: new Date("2026-11-15"),
      remarks: "URGENT EXPIRY: Passport and work permit renewal submission required with ICS Ethiopia immediately.",
    },
  });

  await prisma.passportRecord.create({
    data: {
      recordNumber: "PASS-2026-0002",
      employeeId: tariku.id,
      passportNumber: "EP1092837",
      nationality: "Ethiopian",
      issueDate: new Date("2022-01-15"),
      expiryDate: new Date("2027-01-15"),
      issuingAuthority: "Immigration and Citizenship Service (ICS) - Ethiopia",
      custodyStatus: "RELEASED_TO_EMPLOYEE",
      safeBoxLocation: "HQ-SAFE-A2",
      releasedDate: new Date("2026-10-02"),
      releasedTo: "Tariku Moges",
      releaseReason: "OFFICIAL_TRAVEL",
      expectedReturnDate: new Date("2026-10-20"),
      remarks: "Temporary release for attending FIDIC Contract Administration seminar in Nairobi.",
    },
  });

  await prisma.passportRecord.create({
    data: {
      recordNumber: "PASS-2026-0003",
      employeeId: chala.id,
      passportNumber: "EP2839102",
      nationality: "Ethiopian",
      issueDate: new Date("2023-05-18"),
      expiryDate: new Date("2028-05-18"),
      issuingAuthority: "ICS - Ethiopia",
      custodyStatus: "IN_COMPANY_CUSTODY",
      safeBoxLocation: "HQ-SAFE-B3",
      remarks: "Key machinery operator passport secured in safety deposit box B3.",
    },
  });

  // 5. Seed Reimbursement Requests
  console.log("Seeding Reimbursement Requests...");
  await prisma.reimbursementRequest.create({
    data: {
      claimNumber: "REIMB-2026-0001",
      employeeId: tariku.id,
      category: "SITE_EMERGENCY_PURCHASE",
      title: "Emergency Hydraulic Hose & Seal Replacement for Awash Crane",
      description: "Immediate cash purchase of high-pressure hydraulic hose fittings from local supplier in Adama to prevent crane downtime",
      expenseDate: new Date("2026-10-02"),
      amount: 14850.0,
      currency: "ETB",
      receiptInvoiceNo: "INV-ADM-9920",
      merchantName: "Adama Hydraulics & Spare Parts PLC",
      projectName: "Awash Bridge Construction",
      status: "FINANCE_PAID",
      approvedAmount: 14850.0,
      paymentVoucherNo: "PV-01/2026/088",
      paymentDate: new Date("2026-10-04"),
      approvedBy: "Ato Chala (Finance)",
      approvalNotes: "Verified with storekeeper Model 22 GRV receipt",
    },
  });

  await prisma.reimbursementRequest.create({
    data: {
      claimNumber: "REIMB-2026-0002",
      employeeId: chala.id,
      category: "TRAVEL_PER_DIEM",
      title: "Site Transit & Relocation Per Diem (Awash to Addis Ababa)",
      description: "Official per diem and transit allowances for heavy machinery convoy escort",
      expenseDate: new Date("2026-10-04"),
      amount: 4200.0,
      currency: "ETB",
      receiptInvoiceNo: "TRIP-TKT-441",
      merchantName: "Convoy Escort Log",
      projectName: "Bole Road Expansion",
      status: "PENDING",
      approvedAmount: null,
      approvedBy: null,
    },
  });

  // 6. Seed Airline Ticket Requests & Issuance
  console.log("Seeding Airline Ticket Requests...");
  await prisma.airlineTicket.create({
    data: {
      requestNumber: "TKT-2026-0001",
      employeeId: hans.id,
      tripType: "ROUND_TRIP",
      purpose: "ANNUAL_LEAVE",
      urgency: "ROUTINE",
      departureCity: "Addis Ababa (ADD)",
      destinationCity: "Frankfurt (FRA)",
      departureDate: new Date("2026-11-01"),
      returnDate: new Date("2026-11-25"),
      travelClass: "ECONOMY",
      status: "ISSUED",
      airlineName: "Ethiopian Airlines",
      flightNumber: "ET 706",
      pnrNumber: "ET7K9P",
      eTicketNumber: "071-8891029381",
      ticketFare: 74500.0,
      baggageAllowance: "2 x 23kg",
      issuedAt: new Date("2026-10-05"),
      issuedBy: "TNT Travel Desk",
      ticketNotes: "Contractual annual leave ticket entitlement booked as per employment contract.",
    },
  });

  await prisma.airlineTicket.create({
    data: {
      requestNumber: "TKT-2026-0002",
      employeeId: tariku.id,
      tripType: "ROUND_TRIP",
      purpose: "OFFICIAL_MISSION",
      urgency: "URGENT",
      departureCity: "Addis Ababa (ADD)",
      destinationCity: "Nairobi (NBO)",
      departureDate: new Date("2026-10-18"),
      returnDate: new Date("2026-10-23"),
      travelClass: "ECONOMY",
      status: "REQUESTED",
      airlineName: null,
      flightNumber: null,
      ticketFare: null,
      ticketNotes: "Attendance at East Africa Infrastructure & Bridge Engineering Summit.",
    },
  });

  console.log("✅ Seed completed successfully for Phase 161!");
}

main()
  .catch((e) => {
    console.error("Error seeding personnel actions:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
