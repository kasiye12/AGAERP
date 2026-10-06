import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Phase 163: Site Imprest & Petty Cash Float Management...");

  const projects = await prisma.project.findMany();
  const awash = projects.find((p) => p.code === "PRJ-AWASH-01") || projects[0];
  const bole = projects.find((p) => p.code === "PRJ-ADDIS-15") || projects[1] || projects[0];

  // Clean up existing records
  await prisma.pettyCashVoucher.deleteMany({});
  await prisma.imprestReplenishment.deleteMany({});
  await prisma.siteImprestFloat.deleteMany({});

  // 1. Create Awash Float (Low Float state: 42,350 ETB < 50,000 threshold)
  const awashFloat = await prisma.siteImprestFloat.create({
    data: {
      floatCode: "IMP-AWASH-01",
      projectId: awash.id,
      custodianName: "W/ro Selamawit Bekele",
      custodianPhone: "+251 91 144 8820",
      location: "Awash Bridge Main Camp Vault #01",
      authorizedCeiling: 150000.00,
      currentCashBalance: 42350.00,
      unreplenishedVouchersTotal: 107650.00,
      lowFloatThreshold: 50000.00,
      bankAccountRef: "CBE Awash Branch - 1000293847291",
      status: "ACTIVE",
      lastReplenishedDate: new Date("2026-09-20"),
      lastAuditDate: new Date("2026-10-04"),
    },
  });

  // 2. Create Bole Float (Healthy state)
  const boleFloat = await prisma.siteImprestFloat.create({
    data: {
      floatCode: "IMP-BOLE-01",
      projectId: bole.id,
      custodianName: "Ato Yared Kassahun",
      custodianPhone: "+251 92 334 1199",
      location: "Bole Site Camp Finance Vault #02",
      authorizedCeiling: 200000.00,
      currentCashBalance: 168400.00,
      unreplenishedVouchersTotal: 31600.00,
      lowFloatThreshold: 60000.00,
      bankAccountRef: "Awash Bank Bole Medhanialem - 01320491823900",
      status: "ACTIVE",
      lastReplenishedDate: new Date("2026-09-28"),
      lastAuditDate: new Date("2026-10-05"),
    },
  });

  // 3. Create Replenishment Request for Awash
  const repAwash = await prisma.imprestReplenishment.create({
    data: {
      replenishmentNo: "IMP-REP/2026/001",
      docRef: "OF/TNT/FIN/043",
      imprestFloatId: awashFloat.id,
      requestDate: new Date("2026-10-04"),
      amountRequested: 92650.00,
      vouchersCount: 4,
      status: "HO_VERIFIED",
      linkedPaymentVoucherNo: "PV-2026-0812",
      disbursementMethod: "BANK_TRANSFER",
      requestedBy: "Selamawit Bekele (Site Cashier)",
      approvedBy: "Ato Daniel Haile (HO Finance Director)",
      remarks: "Audit batch verified against commercial vendor receipts. PV-01 payment voucher prepared for bank disbursement.",
    },
  });

  // 4. Create Vouchers for Awash (4 included in replenishment, 2 newly settled)
  await prisma.pettyCashVoucher.create({
    data: {
      voucherNo: "PCV/AWASH/2026/001",
      docRef: "OF/TNT/FIN/042",
      imprestFloatId: awashFloat.id,
      voucherDate: new Date("2026-10-01"),
      payeeName: "Alazar Spare Parts (Awash Sebat)",
      category: "EMERGENCY_PARTS",
      description: 'Emergency hydraulic hose 3/4" 4SP and SAE fittings replacement for CAT 336D Excavator',
      amount: 18450.00,
      receiptRef: "RCP-ALZ-8819",
      paidBy: "Selamawit Bekele",
      verifiedBy: "Eng. Tariku Moges (Site RE)",
      approvedBy: "Eng. Abebe Kebede (PM)",
      status: "INCLUDED_IN_REPLENISHMENT",
      replenishmentId: repAwash.id,
    },
  });

  await prisma.pettyCashVoucher.create({
    data: {
      voucherNo: "PCV/AWASH/2026/002",
      docRef: "OF/TNT/FIN/042",
      imprestFloatId: awashFloat.id,
      voucherDate: new Date("2026-10-02"),
      payeeName: "Awash Camp Mess Committee / Gashaw Grocery",
      category: "SITE_RATIONS",
      description: "Camp provisions: 5 quintals teff, edible oil, and fresh food rations for 42 resident site workers",
      amount: 36500.00,
      receiptRef: "INV-ME-30192",
      paidBy: "Selamawit Bekele",
      verifiedBy: "Eng. Tariku Moges",
      approvedBy: "Eng. Abebe Kebede",
      status: "INCLUDED_IN_REPLENISHMENT",
      replenishmentId: repAwash.id,
    },
  });

  await prisma.pettyCashVoucher.create({
    data: {
      voucherNo: "PCV/AWASH/2026/003",
      docRef: "OF/TNT/FIN/042",
      imprestFloatId: awashFloat.id,
      voucherDate: new Date("2026-10-03"),
      payeeName: "TotalEnergies Awash Filling Station",
      category: "LOCAL_TRANSPORT_FUEL",
      description: "Emergency 200L diesel fuel for Atlas Copco air compressor and site utility pickup",
      amount: 21700.00,
      receiptRef: "TOT-AW-99120",
      paidBy: "Selamawit Bekele",
      verifiedBy: "Eng. Tariku Moges",
      approvedBy: "Eng. Abebe Kebede",
      status: "INCLUDED_IN_REPLENISHMENT",
      replenishmentId: repAwash.id,
    },
  });

  await prisma.pettyCashVoucher.create({
    data: {
      voucherNo: "PCV/AWASH/2026/004",
      docRef: "OF/TNT/FIN/042",
      imprestFloatId: awashFloat.id,
      voucherDate: new Date("2026-10-04"),
      payeeName: "Casual Earthwork Labor Gang (Mulugeta & 8 others)",
      category: "CASUAL_LABOR",
      description: "Daily casual labor for clearing riverbed boulders and sandbag barrier flood reinforcement",
      amount: 16000.00,
      receiptRef: "PAY-LIST-AW-04",
      paidBy: "Selamawit Bekele",
      verifiedBy: "Eng. Tariku Moges",
      approvedBy: "Eng. Abebe Kebede",
      status: "INCLUDED_IN_REPLENISHMENT",
      replenishmentId: repAwash.id,
    },
  });

  await prisma.pettyCashVoucher.create({
    data: {
      voucherNo: "PCV/AWASH/2026/005",
      docRef: "OF/TNT/FIN/042",
      imprestFloatId: awashFloat.id,
      voucherDate: new Date("2026-10-05"),
      payeeName: "Ethio Telecom Awash Branch",
      category: "COMMUNICATIONS_AIRTIME",
      description: "Monthly mobile internet packages and airtime top-ups for Resident Engineer and site foremen",
      amount: 4800.00,
      receiptRef: "ET-REC-11029",
      paidBy: "Selamawit Bekele",
      verifiedBy: "Eng. Tariku Moges",
      approvedBy: "Eng. Abebe Kebede",
      status: "SETTLED",
    },
  });

  await prisma.pettyCashVoucher.create({
    data: {
      voucherNo: "PCV/AWASH/2026/006",
      docRef: "OF/TNT/FIN/042",
      imprestFloatId: awashFloat.id,
      voucherDate: new Date("2026-10-05"),
      payeeName: "Awash Kebele 02 Administration",
      category: "MUNICIPALITY_KEBELE_FEES",
      description: "Local quarry access road transit fee and kebele environmental clearance stamp",
      amount: 10200.00,
      receiptRef: "KEB-02-RECEIPT-401",
      paidBy: "Selamawit Bekele",
      verifiedBy: "Eng. Tariku Moges",
      approvedBy: "Eng. Abebe Kebede",
      status: "SETTLED",
    },
  });

  // 5. Create Vouchers for Bole Road
  await prisma.pettyCashVoucher.create({
    data: {
      voucherNo: "PCV/BOLE/2026/001",
      docRef: "OF/TNT/FIN/042",
      imprestFloatId: boleFloat.id,
      voucherDate: new Date("2026-10-02"),
      payeeName: "Bole Medhanialem First Aid Pharmacy",
      category: "MEDICAL_FIRST_AID",
      description: "Emergency first aid replenishment kits, burn ointments, sterile gauze, and eye wash",
      amount: 6400.00,
      receiptRef: "PHA-BM-4091",
      paidBy: "Yared Kassahun",
      verifiedBy: "Eng. Daniel Mesfin (AACRA RE)",
      approvedBy: "Eng. Abebe Kebede (PM)",
      status: "SETTLED",
    },
  });

  await prisma.pettyCashVoucher.create({
    data: {
      voucherNo: "PCV/BOLE/2026/002",
      docRef: "OF/TNT/FIN/042",
      imprestFloatId: boleFloat.id,
      voucherDate: new Date("2026-10-03"),
      payeeName: "Addis Tyre & Vulcanizing Workshop",
      category: "EMERGENCY_PARTS",
      description: "Emergency puncture repairs and tube replacements for Volvo FMX asphalt tippers",
      amount: 14200.00,
      receiptRef: "TYR-ADD-9011",
      paidBy: "Yared Kassahun",
      verifiedBy: "Eng. Daniel Mesfin",
      approvedBy: "Eng. Abebe Kebede",
      status: "SETTLED",
    },
  });

  await prisma.pettyCashVoucher.create({
    data: {
      voucherNo: "PCV/BOLE/2026/003",
      docRef: "OF/TNT/FIN/042",
      imprestFloatId: boleFloat.id,
      voucherDate: new Date("2026-10-04"),
      payeeName: "AACRA Site Traffic Signal & Barrier Supplies",
      category: "MUNICIPALITY_KEBELE_FEES",
      description: "Temporary traffic detour permits, reflective cones, and night hazard warning flashers",
      amount: 11000.00,
      receiptRef: "AACRA-DETOUR-771",
      paidBy: "Yared Kassahun",
      verifiedBy: "Eng. Daniel Mesfin",
      approvedBy: "Eng. Abebe Kebede",
      status: "SETTLED",
    },
  });

  console.log("✅ Seed completed for Phase 163: Site Imprest & Petty Cash Float Management!");
}

main()
  .catch((e) => {
    console.error("Error seeding petty cash:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
