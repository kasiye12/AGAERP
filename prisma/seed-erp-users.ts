import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Enriching User accounts with Enterprise ERP attributes...");

  const userUpdates = [
    {
      username: "admin",
      jobTitle: "Chief Information Officer & IT Director",
      department: "Information Technology & Systems",
      phoneNumber: "+251 911 000 001",
      staffId: "TNT/IT/0001",
      approvalLimit: 50000000,
      email: "admin@tntconstruction.com",
      notes: "System Superuser with full kernel and security privileges. Head Office IT Directorate.",
      lastLogin: new Date(Date.now() - 1000 * 60 * 12), // 12 mins ago
    },
    {
      username: "abebe",
      jobTitle: "Senior Project Manager (Terminal Corridor)",
      department: "Project Operations & Engineering",
      phoneNumber: "+251 911 123 456",
      staffId: "TNT/ENG/1042",
      approvalLimit: 5000000,
      email: "abebe.kebede@tntconstruction.com",
      notes: "Lead Site Operations Director for Addis Ababa Corridor Development Projects.",
      lastLogin: new Date(Date.now() - 1000 * 60 * 45), // 45 mins ago
    },
    {
      username: "chala",
      jobTitle: "Chief Financial Officer (CFO)",
      department: "Finance & Treasury Directorate",
      phoneNumber: "+251 911 234 567",
      staffId: "TNT/FIN/1003",
      approvalLimit: 15000000,
      email: "chala.bekele@tntconstruction.com",
      notes: "Principal Signatory for Corporate Treasury, CBE/Awash LC facilities, and Statutory Tax Compliance.",
      lastLogin: new Date(Date.now() - 1000 * 60 * 90), // 1.5 hrs ago
    },
    {
      username: "sara",
      jobTitle: "Senior Project Accountant & Payables Lead",
      department: "Finance & Accounts",
      phoneNumber: "+251 911 345 678",
      staffId: "TNT/FIN/1018",
      approvalLimit: 1500000,
      email: "sara.tadesse@tntconstruction.com",
      notes: "Responsible for Subcontractor IPC Certification reconciliations and Withholding Tax declarations.",
      lastLogin: new Date(Date.now() - 1000 * 60 * 180), // 3 hrs ago
    },
    {
      username: "solomon",
      jobTitle: "Head of Procurement & Supply Chain",
      department: "Procurement & Logistics",
      phoneNumber: "+251 911 456 789",
      staffId: "TNT/PRC/1007",
      approvalLimit: 3000000,
      email: "solomon.worku@tntconstruction.com",
      notes: "Authorized buyer for bulk cement, reinforcement rebars, and heavy spare parts imports.",
      lastLogin: new Date(Date.now() - 1000 * 60 * 240), // 4 hrs ago
    },
    {
      username: "tigist",
      jobTitle: "Central Storekeeper & Inventory Controller",
      department: "Warehousing & Materials",
      phoneNumber: "+251 911 567 890",
      staffId: "TNT/STR/1029",
      approvalLimit: 300000,
      email: "tigist.haile@tntconstruction.com",
      notes: "Custodian of Central Akaki Depot; manages Model 19, 20, 21, and 22 warehouse documents.",
      lastLogin: new Date(Date.now() - 1000 * 60 * 360), // 6 hrs ago
    },
    {
      username: "yared",
      jobTitle: "Plant & Heavy Equipment Director",
      department: "Equipment & Fleet Directorate",
      phoneNumber: "+251 911 678 901",
      staffId: "TNT/EQP/1005",
      approvalLimit: 4000000,
      email: "yared.girma@tntconstruction.com",
      notes: "Oversees CAT, Komatsu, Volvo machinery dispatch, maintenance shop work orders, and fuel bowsers.",
      lastLogin: new Date(Date.now() - 1000 * 60 * 600), // 10 hrs ago
    },
    {
      username: "dawit",
      jobTitle: "Fleet Operations & Dispatch Manager",
      department: "Equipment & Fleet Directorate",
      phoneNumber: "+251 911 789 012",
      staffId: "TNT/FLT/1033",
      approvalLimit: 500000,
      email: "dawit.alemu@tntconstruction.com",
      notes: "Controls Sino dump truck fleet dispatch passes, waybills, and GPS telematics monitoring.",
      lastLogin: new Date(Date.now() - 1000 * 60 * 720), // 12 hrs ago
    },
    {
      username: "tariku",
      jobTitle: "Site Resident QA/QC Engineer",
      department: "Project Operations & Engineering",
      phoneNumber: "+251 911 890 123",
      staffId: "TNT/ENG/1055",
      approvalLimit: 2000000,
      email: "tariku.tesfaye@tntconstruction.com",
      notes: "Lead site inspector for concrete cylinder compressive crushing tests and site diary approvals.",
      lastLogin: new Date(Date.now() - 1000 * 60 * 1440), // 1 day ago
    },
    {
      username: "alazar",
      jobTitle: "Chief Internal Auditor & Compliance Lead",
      department: "Audit & Supervision Directorate",
      phoneNumber: "+251 911 901 234",
      staffId: "TNT/AUD/1002",
      approvalLimit: 0,
      email: "alazar.mengistu@tntconstruction.com",
      notes: "Independent auditor reporting directly to Board Audit Committee; forensic investigation authority.",
      lastLogin: new Date(Date.now() - 1000 * 60 * 2880), // 2 days ago
    },
  ];

  for (const u of userUpdates) {
    await prisma.user.updateMany({
      where: { username: u.username },
      data: {
        jobTitle: u.jobTitle,
        department: u.department,
        phoneNumber: u.phoneNumber,
        staffId: u.staffId,
        approvalLimit: u.approvalLimit,
        email: u.email,
        notes: u.notes,
        lastLogin: u.lastLogin,
      },
    });
  }

  // Ensure Commercial Director role and user exist
  let commRole = await prisma.role.findFirst({
    where: { name: "Commercial & Contracts Director" },
  });
  if (!commRole) {
    commRole = await prisma.role.create({
      data: {
        name: "Commercial & Contracts Director",
        code: "ROLE_COMM_DIR",
        description: "Oversees subcontracts, IPC claims, liquidated damages, and FIDIC dispute avoidance.",
        category: "EXECUTIVE",
        financialLimit: 12000000,
      },
    });
  }

  const existingErmias = await prisma.user.findUnique({
    where: { username: "ermias" },
  });
  if (!existingErmias) {
    const defaultPassword = await bcrypt.hash("password123", 10);
    await prisma.user.create({
      data: {
        username: "ermias",
        email: "ermias.assefa@tntconstruction.com",
        passwordHash: defaultPassword,
        firstName: "Ermias",
        lastName: "Assefa",
        jobTitle: "Commercial & Contracts Director",
        department: "Commercial & Quantity Surveying",
        phoneNumber: "+251 911 999 888",
        staffId: "TNT/CON/1010",
        approvalLimit: 12000000,
        notes: "Lead commercial signatory for Subcontractor contra-charges, advance recoupment, and retention bonds.",
        roleId: commRole.id,
        isActive: true,
        lastLogin: new Date(Date.now() - 1000 * 60 * 30),
      },
    });
  }

  // Ensure HSE Officer role and user exist
  let hseRole = await prisma.role.findFirst({
    where: { name: "HSE & Environmental Manager" },
  });
  if (!hseRole) {
    hseRole = await prisma.role.create({
      data: {
        name: "HSE & Environmental Manager",
        code: "ROLE_HSE_MGR",
        description: "Manages ISO 45001 safety audits, daily toolbox talks, and incident prevention.",
        category: "COMPLIANCE",
        financialLimit: 500000,
      },
    });
  }

  const existingMarta = await prisma.user.findUnique({
    where: { username: "marta" },
  });
  if (!existingMarta) {
    const defaultPassword = await bcrypt.hash("password123", 10);
    await prisma.user.create({
      data: {
        username: "marta",
        email: "marta.workneh@tntconstruction.com",
        passwordHash: defaultPassword,
        firstName: "Marta",
        lastName: "Workneh",
        jobTitle: "Lead HSE & Safety Compliance Manager",
        department: "Health, Safety & Environment (HSE)",
        phoneNumber: "+251 911 777 666",
        staffId: "TNT/HSE/1025",
        approvalLimit: 500000,
        notes: "Oversees site safety culture, PPE audits, toolbox talks (OF-071), and environmental protocols.",
        roleId: hseRole.id,
        isActive: true,
        lastLogin: new Date(Date.now() - 1000 * 60 * 75),
      },
    });
  }

  console.log("Successfully enriched all ERP User accounts!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
