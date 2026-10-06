import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Phase 167: Subcontractor Advance Payment Recovery & Amortization Engine...");

  const projects = await prisma.project.findMany();
  const awash = projects.find((p) => p.code === "PRJ-AWASH-01") || projects[0];
  const bole = projects.find((p) => p.code === "PRJ-ADDIS-15") || projects[1] || projects[0];

  // Clean existing advance records
  await prisma.advanceAmortizationRecovery.deleteMany({});
  await prisma.advanceBankGuarantee.deleteMany({});
  await prisma.subcontractorAdvanceAccount.deleteMany({});

  // Ensure subcontractors exist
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
        advancePayment: 4800000.0,
        advanceRecoveryRate: 20.0,
        recoveredAdvance: 3100000.0,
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
        advancePayment: 2500000.0,
        advanceRecoveryRate: 20.0,
        recoveredAdvance: 2500000.0,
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
        advancePayment: 3600000.0,
        advanceRecoveryRate: 20.0,
        recoveredAdvance: 0.0,
        projectId: bole.id,
      },
    }));

  // 1. Sur Construction: Active Amortization in Progress (64.58% Amortized)
  // Contract: 24,000,000 ETB, 20% Advance = 4,800,000 ETB
  // Recovered: 3,100,000 ETB across 3 IPCs; Unamortized: 1,700,000 ETB
  const surAccount = await prisma.subcontractorAdvanceAccount.create({
    data: {
      advanceAccountNo: "ADV-AWASH-SUR-001",
      subContractorId: surSub.id,
      projectId: awash.id,
      contractAgreementRef: "SCA-2025-AWASH-001",
      subcontractSum: 24000000.0,
      advanceRate: 20.0,
      totalAdvanceDisbursed: 4800000.0,
      disbursementDate: new Date("2025-07-01"),
      paymentVoucherRef: "PV-2025-0312",
      amortizationRate: 20.0,
      cumulativeAmortized: 3100000.0,
      unamortizedBalance: 1700000.0,
      status: "AMORTIZING",
      notes:
        "20% mobilization advance granted against CBE unconditional Advance Payment Guarantee #APG-CBE-2025-9912. Progressively recovered via 20% gross deductions from certified IPCs.",
    },
  });

  await prisma.advanceBankGuarantee.create({
    data: {
      guaranteeNo: "APG-CBE-2025-9912",
      advanceAccountId: surAccount.id,
      issuingBank: "Commercial Bank of Ethiopia (CBE)",
      branchName: "Finfinne Commercial Branch",
      guaranteeType: "ADVANCE_PAYMENT_GUARANTEE",
      initialGuaranteeAmount: 4800000.0,
      currentGuaranteeAmount: 1700000.0,
      cumulativeReduction: 3100000.0,
      issueDate: new Date("2025-06-25"),
      expiryDate: new Date("2026-12-31"),
      reductionCertRef: "APG-RED/2026/003",
      physicalCopyLocation: "HQ Central Finance Vault Safe #01 (Document #TNT-APG-9912)",
      status: "REDUCED",
      verifiedBy: "W/ro Aster Worku (Legal & Corporate Affairs)",
      notes:
        "Bank guarantee face value progressively reduced in accordance with FIDIC Clause 14.2 and CBE Bank reduction endorsements matching certified IPC deductions.",
    },
  });

  await prisma.advanceAmortizationRecovery.create({
    data: {
      recoveryRef: "ADV-REC/2025/001",
      docRef: "OF/TNT/CON/055",
      advanceAccountId: surAccount.id,
      ipcReference: "IPC-001",
      ipcGrossCertified: 4000000.0,
      amortizationRateApplied: 20.0,
      recoveryAmount: 800000.0,
      balanceBefore: 4800000.0,
      balanceAfter: 4000000.0,
      recoveryDate: new Date("2025-09-30"),
      guaranteeReductionRef: "APG-RED/2025/001",
      preparedBy: "Eng. Tariku Moges (Lead QS & RE)",
      verifiedBy: "Eng. Abebe Kebede (PM)",
      approvedBy: "Ato Daniel Haile (Finance Director)",
      status: "CERTIFIED",
      remarks: "20% recoupment deducted from IPC-001 gross certified value.",
    },
  });

  await prisma.advanceAmortizationRecovery.create({
    data: {
      recoveryRef: "ADV-REC/2025/002",
      docRef: "OF/TNT/CON/055",
      advanceAccountId: surAccount.id,
      ipcReference: "IPC-002",
      ipcGrossCertified: 5500000.0,
      amortizationRateApplied: 20.0,
      recoveryAmount: 1100000.0,
      balanceBefore: 4000000.0,
      balanceAfter: 2900000.0,
      recoveryDate: new Date("2025-12-15"),
      guaranteeReductionRef: "APG-RED/2025/002",
      preparedBy: "Eng. Tariku Moges (Lead QS & RE)",
      verifiedBy: "Eng. Abebe Kebede (PM)",
      approvedBy: "Ato Daniel Haile (Finance Director)",
      status: "CERTIFIED",
      remarks: "20% recoupment deducted from IPC-002 gross certified value.",
    },
  });

  await prisma.advanceAmortizationRecovery.create({
    data: {
      recoveryRef: "ADV-REC/2026/003",
      docRef: "OF/TNT/CON/055",
      advanceAccountId: surAccount.id,
      ipcReference: "IPC-003",
      ipcGrossCertified: 6000000.0,
      amortizationRateApplied: 20.0,
      recoveryAmount: 1200000.0,
      balanceBefore: 2900000.0,
      balanceAfter: 1700000.0,
      recoveryDate: new Date("2026-03-20"),
      guaranteeReductionRef: "APG-RED/2026/003",
      preparedBy: "Eng. Tariku Moges (Lead QS & RE)",
      verifiedBy: "Eng. Abebe Kebede (PM)",
      approvedBy: "Ato Daniel Haile (Finance Director)",
      status: "CERTIFIED",
      remarks:
        "20% recoupment deducted from IPC-003. Bank reduction certificate issued reducing CBE APG to 1,700,000.00 ETB.",
    },
  });

  // 2. Alsam Earthworks: 100% Fully Recovered & APG Discharged
  // Contract: 12,500,000 ETB, 20% Advance = 2,500,000 ETB
  // Recovered: 2,500,000 ETB (100%); Unamortized: 0.00 ETB
  const alsamAccount = await prisma.subcontractorAdvanceAccount.create({
    data: {
      advanceAccountNo: "ADV-AWASH-ALS-002",
      subContractorId: alsamSub.id,
      projectId: awash.id,
      contractAgreementRef: "SCA-2025-AWASH-002",
      subcontractSum: 12500000.0,
      advanceRate: 20.0,
      totalAdvanceDisbursed: 2500000.0,
      disbursementDate: new Date("2025-08-01"),
      paymentVoucherRef: "PV-2025-0450",
      amortizationRate: 20.0,
      cumulativeAmortized: 2500000.0,
      unamortizedBalance: 0.0,
      status: "FULLY_RECOVERED",
      notes:
        "Mobilization advance fully liquidated via IPC-001 (1,200,000 ETB) and IPC-002 (1,300,000 ETB). Awash Bank APG has been officially discharged and returned.",
    },
  });

  await prisma.advanceBankGuarantee.create({
    data: {
      guaranteeNo: "APG-AWASH-2025-0041",
      advanceAccountId: alsamAccount.id,
      issuingBank: "Awash Bank S.C.",
      branchName: "Bole Medhanialem Branch",
      guaranteeType: "ADVANCE_PAYMENT_GUARANTEE",
      initialGuaranteeAmount: 2500000.0,
      currentGuaranteeAmount: 0.0,
      cumulativeReduction: 2500000.0,
      issueDate: new Date("2025-07-25"),
      expiryDate: new Date("2026-07-25"),
      reductionCertRef: "APG-DISCHARGE/2026/001",
      physicalCopyLocation: "Returned to Subcontractor / Awash Bank Release Letter on File",
      status: "DISCHARGED",
      verifiedBy: "W/ro Aster Worku (Legal & Corporate Affairs)",
      notes:
        "100% advance recovery verified by Lead Quantity Surveyor and Project Manager. Guarantee bond fully released and discharged.",
    },
  });

  await prisma.advanceAmortizationRecovery.create({
    data: {
      recoveryRef: "ADV-REC/2025/004",
      docRef: "OF/TNT/CON/055",
      advanceAccountId: alsamAccount.id,
      ipcReference: "IPC-001",
      ipcGrossCertified: 6000000.0,
      amortizationRateApplied: 20.0,
      recoveryAmount: 1200000.0,
      balanceBefore: 2500000.0,
      balanceAfter: 1300000.0,
      recoveryDate: new Date("2025-10-15"),
      guaranteeReductionRef: "APG-RED/2025/004",
      preparedBy: "Eng. Tariku Moges (Lead QS & RE)",
      verifiedBy: "Eng. Abebe Kebede (PM)",
      approvedBy: "Ato Daniel Haile (Finance Director)",
      status: "CERTIFIED",
      remarks: "20% recoupment deducted from IPC-001 gross certified value.",
    },
  });

  await prisma.advanceAmortizationRecovery.create({
    data: {
      recoveryRef: "ADV-REC/2026/005",
      docRef: "OF/TNT/CON/055",
      advanceAccountId: alsamAccount.id,
      ipcReference: "IPC-002",
      ipcGrossCertified: 6500000.0,
      amortizationRateApplied: 20.0,
      recoveryAmount: 1300000.0,
      balanceBefore: 1300000.0,
      balanceAfter: 0.0,
      recoveryDate: new Date("2026-02-15"),
      guaranteeReductionRef: "APG-DISCHARGE/2026/001",
      preparedBy: "Eng. Tariku Moges (Lead QS & RE)",
      verifiedBy: "Eng. Abebe Kebede (PM)",
      approvedBy: "Ato Daniel Haile (Finance Director)",
      status: "CERTIFIED",
      remarks:
        "Final deduction of remaining 1,300,000.00 ETB unamortized advance. 100% amortization completed and APG discharged.",
    },
  });

  // 3. Tekleberhan Ambaye: Active Mobilization Disbursed, 0% Amortized (Fresh Account)
  // Contract: 18,000,000 ETB, 20% Advance = 3,600,000 ETB
  // Dashen Bank APG Active for 3,600,000 ETB
  const tekAccount = await prisma.subcontractorAdvanceAccount.create({
    data: {
      advanceAccountNo: "ADV-BOLE-TEK-003",
      subContractorId: tekSub.id,
      projectId: bole.id,
      contractAgreementRef: "SCA-2026-BOLE-001",
      subcontractSum: 18000000.0,
      advanceRate: 20.0,
      totalAdvanceDisbursed: 3600000.0,
      disbursementDate: new Date("2026-02-20"),
      paymentVoucherRef: "PV-2026-0182",
      amortizationRate: 20.0,
      cumulativeAmortized: 0.0,
      unamortizedBalance: 3600000.0,
      status: "ACTIVE_DISBURSED",
      notes:
        "Mobilization advance for deep foundation works disbursed under Dashen Bank Guarantee #APG-DASHEN-2026-318. Mobilization completed, IPC-01 pending review.",
    },
  });

  await prisma.advanceBankGuarantee.create({
    data: {
      guaranteeNo: "APG-DASHEN-2026-318",
      advanceAccountId: tekAccount.id,
      issuingBank: "Dashen Bank S.C.",
      branchName: "Stadium Main Branch",
      guaranteeType: "ADVANCE_PAYMENT_GUARANTEE",
      initialGuaranteeAmount: 3600000.0,
      currentGuaranteeAmount: 3600000.0,
      cumulativeReduction: 0.0,
      issueDate: new Date("2026-02-15"),
      expiryDate: new Date("2027-02-15"),
      physicalCopyLocation: "HQ Central Finance Vault Safe #01 (Document #TNT-APG-318)",
      status: "ACTIVE",
      verifiedBy: "W/ro Aster Worku (Legal & Corporate Affairs)",
      notes:
        "Full 20% unconditional advance payment guarantee bond in custody. 100% active face value.",
    },
  });

  console.log("✅ Seed completed for Phase 167: Subcontractor Advance Payment Recovery & Amortization Engine!");
}

main()
  .catch((e) => {
    console.error("Error seeding advance payment data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
