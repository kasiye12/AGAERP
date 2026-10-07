import { PrismaClient } from "@prisma/client";
import { generateDocumentSecurityHash } from "../src/lib/documentSecurity";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding FIDIC Clause 14.13 Final Payment Certificates (Model FPC-02 / OF/TNT/CON/072)...");

  // 1. Awash River Bridge Contract
  const awashContract = await prisma.contract.findFirst({
    where: {
      OR: [
        { contractNo: { contains: "AWASH" } },
        { title: { contains: "Awash" } },
      ],
    },
    include: { project: true, performanceCertificates: true },
  });

  if (awashContract) {
    const fpc1 = awashContract.performanceCertificates[0];
    const sec1 = generateDocumentSecurityHash({
      referenceNumber: "FPC-2026-FINAL-0001",
      documentType: "MODEL_FPC_02",
      title: "Final Payment Certificate & Statement • Awash River Bridge",
      department: "CONTRACTS_COMMERCIAL",
      issueDate: new Date("2026-10-06"),
      projectId: awashContract.projectId || undefined,
      totalValuation: 10250000,
    });

    await prisma.finalPaymentCertificate.upsert({
      where: { certificateNo: "FPC-2026-FINAL-0001" },
      update: {
        securityHash: sec1.sha256Hash,
      },
      create: {
        certificateNo: "FPC-2026-FINAL-0001",
        formCode: "MODEL FPC-02",
        docRef: "OF/TNT/CON/072",
        statementRef: "DFS-2026-0001",
        submissionDate: new Date("2026-09-28"),
        certificationDate: new Date("2026-10-06"),
        dateEth: "መስከረም 26, 2019 ዓ.ም",

        takingOverCertNo: "TOC-2026-0001",
        performanceCertNo: fpc1?.certificateNo || "FPC-2026-0001",
        contractScope:
          "Awash River Bridge Main Span Substructure, Superstructure, Cross-Girders, and Dual 1.5km Asphalt Access Arteries",

        originalContractSum: 180000000.0,
        executedWorksValuation: 180000000.0,
        approvedVariationsValuation: 4500000.0,
        priceAdjustmentValuation: 12450000.0,
        approvedClaimsValuation: 2800000.0,
        finalGrossContractSum: 199750000.0,

        totalRetentionWithheld: 9225000.0,
        retentionReleasedAtTOC: 4612500.0,
        retentionReleasedAtFPC: 4612500.0,
        netRetentionDueInFinal: 0.0,

        previousInterimPayments: 189500000.0,
        advancePaymentRecovered: 36000000.0,
        liquidatedDamagesDeduction: 0.0,
        contraChargesDeduction: 0.0,
        withholdingTaxDeduction: 205000.0,
        vatAmount: 1537500.0,
        totalDeductionsCredits: 189500000.0,

        finalBalanceDue: 10250000.0,
        balancePayableTo: "CONTRACTOR",

        dischargeSigned: true,
        dischargeDate: new Date("2026-10-04"),
        dischargeRef: "DIS-TNT-2026-001",

        status: "ENGINEER_CERTIFIED",
        engineerRemarks:
          "Certified in full accordance with FIDIC Clause 14.13. All remedial items satisfactorily verified, DNP expired, Performance Guarantee returned, and Contractor written discharge executed.",
        commercialSummary:
          "Final liquidation reconciliation: Contract original sum 180.0M ETB + Net Escalation 12.45M ETB + Variations 4.5M ETB + Claims 2.8M ETB = 199.75M ETB Gross. Less historical IPCs 189.5M ETB. Net final disbursement due to Contractor: 10,250,000.00 ETB.",

        contractorRepresentative:
          "Eng. Dawit Tadesse (Senior Commercial Director, TNT Construction & Trading)",
        supervisingConsultant:
          "Eng. Fikru Haile (Chief Resident Engineer, Associated Engineering Consultants)",
        employerRepresentative:
          "Ato Getachew Molla (ERA / AACRA Director General)",
        auditorRepresentative:
          "Eng. Mesfin Assefa (Ministry of Infrastructure Technical Auditor)",

        securityHash: sec1.sha256Hash,
        securityLevel: "RESTRICTED",

        contractId: awashContract.id,
        projectId: awashContract.projectId,
        performanceCertificateId: fpc1?.id,
      },
    });

    console.log("✓ Seeded Final Payment Certificate: FPC-2026-FINAL-0001 (Awash Bridge, Net Due: 10.25M ETB)");
  }

  // 2. Bole Road Expansion Contract
  const boleContract = await prisma.contract.findFirst({
    where: {
      OR: [
        { contractNo: { contains: "BOLE" } },
        { title: { contains: "Bole" } },
      ],
    },
    include: { project: true, performanceCertificates: true },
  });

  if (boleContract) {
    const fpc2 = boleContract.performanceCertificates[0];
    const sec2 = generateDocumentSecurityHash({
      referenceNumber: "FPC-2026-FINAL-0002",
      documentType: "MODEL_FPC_02",
      title: "Final Payment Certificate & Statement • Bole Road Expansion",
      department: "CONTRACTS_COMMERCIAL",
      issueDate: new Date("2026-09-15"),
      projectId: boleContract.projectId || undefined,
      totalValuation: 5250000,
    });

    await prisma.finalPaymentCertificate.upsert({
      where: { certificateNo: "FPC-2026-FINAL-0002" },
      update: {
        securityHash: sec2.sha256Hash,
      },
      create: {
        certificateNo: "FPC-2026-FINAL-0002",
        formCode: "MODEL FPC-02",
        docRef: "OF/TNT/CON/072",
        statementRef: "DFS-2026-0002",
        submissionDate: new Date("2026-08-28"),
        certificationDate: new Date("2026-09-15"),
        dateEth: "ጳጉሜን 05, 2018 ዓ.ም",

        takingOverCertNo: "TOC-2026-0002",
        performanceCertNo: fpc2?.certificateNo || "FPC-2026-0002",
        contractScope:
          "Bole Road Corridor Widening, Dual 3-Lane Carriageway, Dedicated BRT Transit Lanes, and Pedestrian Underpass Facilities",

        originalContractSum: 96000000.0,
        executedWorksValuation: 96000000.0,
        approvedVariationsValuation: 2100000.0,
        priceAdjustmentValuation: 5350000.0,
        approvedClaimsValuation: 0.0,
        finalGrossContractSum: 103450000.0,

        totalRetentionWithheld: 4800000.0,
        retentionReleasedAtTOC: 2400000.0,
        retentionReleasedAtFPC: 2400000.0,
        netRetentionDueInFinal: 0.0,

        previousInterimPayments: 98200000.0,
        advancePaymentRecovered: 19200000.0,
        liquidatedDamagesDeduction: 0.0,
        contraChargesDeduction: 0.0,
        withholdingTaxDeduction: 105000.0,
        vatAmount: 787500.0,
        totalDeductionsCredits: 98200000.0,

        finalBalanceDue: 5250000.0,
        balancePayableTo: "CONTRACTOR",

        dischargeSigned: true,
        dischargeDate: new Date("2026-09-12"),
        dischargeRef: "DIS-TNT-2026-002",

        status: "EMPLOYER_APPROVED",
        engineerRemarks:
          "Approved for payment. Written discharge submitted and verified. All defects notification commitments resolved.",
        commercialSummary:
          "Final Statement: 96.0M Base + 2.1M Variations + 5.35M Escalation = 103.45M Gross Contract Sum. Less 98.2M IPCs certified. Net final liquidation balance payable: 5,250,000.00 ETB.",

        contractorRepresentative:
          "Eng. Tariku Belachew (Resident Project Manager)",
        supervisingConsultant:
          "Eng. Bekele Wolde (Consultant Senior Materials & Contracts Engineer)",
        employerRepresentative:
          "W/ro Selamawit Desta (AACRA Contract Administration Directorate)",
        auditorRepresentative:
          "Eng. Daniel Girma (Federal Transport & Infrastructure Bureau)",

        securityHash: sec2.sha256Hash,
        securityLevel: "RESTRICTED",

        contractId: boleContract.id,
        projectId: boleContract.projectId,
        performanceCertificateId: fpc2?.id,
      },
    });

    console.log("✓ Seeded Final Payment Certificate: FPC-2026-FINAL-0002 (Bole Road, Net Due: 5.25M ETB)");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
