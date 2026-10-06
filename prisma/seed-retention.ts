import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Phase 164: Subcontractor Retention Money & Bank Guarantee Management...");

  const projects = await prisma.project.findMany();
  const awash = projects.find((p) => p.code === "PRJ-AWASH-01") || projects[0];
  const bole = projects.find((p) => p.code === "PRJ-ADDIS-15") || projects[1] || projects[0];

  // Clean existing retention records
  await prisma.retentionReleaseCertificate.deleteMany({});
  await prisma.retentionBankGuarantee.deleteMany({});
  await prisma.subcontractorRetentionAccount.deleteMany({});

  // Ensure subcontractors have contractSum and agreementNo
  const surSub =
    (await prisma.subContractor.findFirst({
      where: { name: { contains: "Sur Construction" } },
    })) ||
    (await prisma.subContractor.create({
      data: {
        name: "Sur Construction Bridge Specialist PLC",
        trade: "Structural Concrete & Piling",
        agreementNo: "SCA-2025-AWASH-001",
        agreementDate: new Date("2025-06-15"),
        contractSum: 24000000.0,
        tinNumber: "0019283741",
        vatNumber: "9182374610",
        retentionRate: 5.0,
        cumulativeRetention: 1200000.0,
        projectId: awash.id,
      },
    }));

  const alsamSub =
    (await prisma.subContractor.findFirst({
      where: { name: { contains: "Alsam Earthworks" } },
    })) ||
    (await prisma.subContractor.create({
      data: {
        name: "Alsam Earthworks & Paving PLC",
        trade: "Road Subbase & Earthworks",
        agreementNo: "SCA-2025-AWASH-002",
        agreementDate: new Date("2025-07-20"),
        contractSum: 12500000.0,
        tinNumber: "0028471923",
        vatNumber: "9283741029",
        retentionRate: 5.0,
        cumulativeRetention: 625000.0,
        projectId: awash.id,
      },
    }));

  const tekSub =
    (await prisma.subContractor.findFirst({
      where: { name: { contains: "Tekleberhan" } },
    })) ||
    (await prisma.subContractor.create({
      data: {
        name: "Tekleberhan Ambaye Piling PLC",
        trade: "Deep Foundation & Diaphragm Wall",
        agreementNo: "SCA-2026-BOLE-001",
        agreementDate: new Date("2026-02-10"),
        contractSum: 18000000.0,
        tinNumber: "0039481726",
        vatNumber: "9374829104",
        retentionRate: 5.0,
        cumulativeRetention: 540000.0,
        projectId: bole.id,
      },
    }));

  // 1. Sur Construction: Tranche 1 (50% TOC) Released, Tranche 2 (DLP Escrow) Holding
  // Contract: 24M ETB, Retention Ceiling: 1.2M ETB (5%)
  // Tranche 1 released: 600,000 ETB on Taking-Over Certificate TOC-2026-04
  // Tranche 2 in escrow: 600,000 ETB (DLP expiry 2027-04-15)
  const surAccount = await prisma.subcontractorRetentionAccount.create({
    data: {
      accountNo: "RET-AWASH-SUR-001",
      subContractorId: surSub.id,
      projectId: awash.id,
      subcontractSum: 24000000.0,
      retentionRate: 5.0,
      retentionCeiling: 1200000.0,
      totalWithheld: 1200000.0,
      totalReleased: 600000.0,
      currentBalance: 600000.0,
      bankGuaranteeSecured: 0.0,
      dlpDurationMonths: 12,
      dlpStartDate: new Date("2026-04-15"),
      dlpEndDate: new Date("2027-04-15"),
      dlpStatus: "DLP_IN_PROGRESS",
      status: "TRANCHE_1_RELEASED",
    },
  });

  await prisma.retentionReleaseCertificate.create({
    data: {
      releaseCertNo: "RET-REL/2026/001",
      docRef: "OF/TNT/CON/054",
      retentionAccountId: surAccount.id,
      releaseType: "TRANCHE_1_TOC",
      releaseDate: new Date("2026-04-20"),
      amountReleased: 600000.0,
      completionCertRef: "TOC-AWASH-2026-004",
      linkedPaymentVoucherNo: "PV-2026-0489",
      disbursementMethod: "BANK_TRANSFER",
      preparedBy: "Eng. Tariku Moges (Lead QS & RE)",
      verifiedBy: "Eng. Abebe Kebede (PM)",
      approvedBy: "Ato Daniel Haile (Finance Director)",
      status: "DISBURSED",
      disbursedDate: new Date("2026-04-25"),
      remarks:
        "50% initial retention release pursuant to FIDIC Red Book Clause 14.9 upon issuance of Substantial Completion Taking-Over Certificate (TOC). Remaining 50% retained during 12-month DLP.",
    },
  });

  // 2. Alsam Earthworks: Full Early Release against Bank Guarantee (CBE Retention Bond)
  // Contract: 12.5M ETB, Retention Ceiling: 625,000 ETB
  // 100% released early against unconditional CBE Bank Guarantee
  const alsamAccount = await prisma.subcontractorRetentionAccount.create({
    data: {
      accountNo: "RET-AWASH-ALS-002",
      subContractorId: alsamSub.id,
      projectId: awash.id,
      subcontractSum: 12500000.0,
      retentionRate: 5.0,
      retentionCeiling: 625000.0,
      totalWithheld: 625000.0,
      totalReleased: 625000.0,
      currentBalance: 0.0,
      bankGuaranteeSecured: 625000.0,
      dlpDurationMonths: 12,
      dlpStartDate: new Date("2026-08-01"),
      dlpEndDate: new Date("2027-08-01"),
      dlpStatus: "DLP_IN_PROGRESS",
      status: "BG_SUBSTITUTED",
    },
  });

  await prisma.retentionBankGuarantee.create({
    data: {
      guaranteeNo: "BG-CBE-2026-89102",
      retentionAccountId: alsamAccount.id,
      issuingBank: "Commercial Bank of Ethiopia (CBE)",
      branchName: "Finfinne Commercial Branch",
      guaranteeType: "RETENTION_BOND",
      guaranteeAmount: 625000.0,
      issueDate: new Date("2026-08-05"),
      expiryDate: new Date("2027-09-05"), // 13 months validity
      claimPeriodDays: 30,
      physicalCopyLocation: "HQ Central Finance Safe #02 (Original Bond Certificate)",
      status: "ACTIVE",
      verifiedBy: "W/ro Aster Worku (Legal & Compliance)",
      notes:
        "Unconditional irrevocable Retention Money Replacement Bank Guarantee covering 100% of retention liability in favor of TNT Construction & Trading.",
    },
  });

  await prisma.retentionReleaseCertificate.create({
    data: {
      releaseCertNo: "RET-REL/2026/002",
      docRef: "OF/TNT/CON/054",
      retentionAccountId: alsamAccount.id,
      releaseType: "BG_SUBSTITUTION",
      releaseDate: new Date("2026-08-10"),
      amountReleased: 625000.0,
      completionCertRef: "BG-CBE-2026-89102",
      linkedPaymentVoucherNo: "PV-2026-0612",
      disbursementMethod: "BANK_TRANSFER",
      preparedBy: "Eng. Tariku Moges (Lead QS & RE)",
      verifiedBy: "Eng. Abebe Kebede (PM)",
      approvedBy: "Ato Daniel Haile (Finance Director)",
      status: "DISBURSED",
      disbursedDate: new Date("2026-08-15"),
      remarks:
        "Full 100% retention release authorized following deposit and bank confirmation of CBE Retention Guarantee Bond #BG-CBE-2026-89102.",
    },
  });

  // 3. Tekleberhan Ambaye: Active Ongoing Work (Progressive 5% Withholding)
  // Contract: 18M ETB, Ceiling: 900,000 ETB
  // Total withheld so far: 540,000 ETB from IPC-01, IPC-02, IPC-03
  // Current Balance: 540,000 ETB in holding escrow
  await prisma.subcontractorRetentionAccount.create({
    data: {
      accountNo: "RET-BOLE-TEK-003",
      subContractorId: tekSub.id,
      projectId: bole.id,
      subcontractSum: 18000000.0,
      retentionRate: 5.0,
      retentionCeiling: 900000.0,
      totalWithheld: 540000.0,
      totalReleased: 0.0,
      currentBalance: 540000.0,
      bankGuaranteeSecured: 0.0,
      dlpDurationMonths: 12,
      dlpStatus: "ACTIVE_WORKS",
      status: "HOLDING",
    },
  });

  console.log("✅ Seed completed for Phase 164: Subcontractor Retention Money & Bank Guarantee Management!");
}

main()
  .catch((e) => {
    console.error("Error seeding retention data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
