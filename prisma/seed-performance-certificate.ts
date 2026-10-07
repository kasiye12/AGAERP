import { PrismaClient } from "@prisma/client";
import { generateDocumentSecurityHash } from "../src/lib/documentSecurity";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Performance Certificates (Form Model FPC-01 / FIDIC Cl. 11.9)...");

  const contracts = await prisma.contract.findMany({
    include: { project: true, takingOverCertificates: true },
  });

  const awashContract = contracts.find((c) => c.contractNo === "CON-2023-001");
  const boleContract = contracts.find((c) => c.contractNo === "CON-2024-002");

  if (!awashContract) {
    console.error("❌ CON-2023-001 not found.");
    return;
  }

  // 1. Performance Certificate FPC-2026-0001 (Awash Bridge)
  const awashTOC = awashContract.takingOverCertificates[0];
  const sec1 = generateDocumentSecurityHash({
    referenceNumber: "FPC-2026-0001",
    documentType: "MODEL_FPC_01",
    title: "Performance Certificate • FIDIC Cl. 11.9 Final Handover",
    department: "CONTRACTS_COMMERCIAL",
    issueDate: new Date("2026-10-02"),
    projectId: awashContract.projectId || undefined,
    totalValuation: 4612500, // 2nd 50% retention released
  });

  const fpc1 = await prisma.performanceCertificate.upsert({
    where: { certificateNo: "FPC-2026-0001" },
    update: {},
    create: {
      certificateNo: "FPC-2026-0001",
      formCode: "MODEL FPC-01",
      docRef: "OF/TNT/CON/071",
      scopeOfWorks:
        "Awash River Bridge Main Span Substructure, Superstructure, Cross-Girders, and Dual 1.5km Asphalt Access Arteries",
      takingOverCertNo: awashTOC?.certificateNo || "TOC-2026-0001",
      takingOverDate: new Date("2025-09-25"),
      dnpExpiryDate: new Date("2026-09-25"),
      performanceCertDate: new Date("2026-10-02"),
      performanceCertDateEth: "መስከረም 22, 2019 ዓ.ም",
      dnpCompletionCertified: true,
      outstandingWorksCompleted: true,

      finalContractSum: 184500000.0,
      retention2nd50ReleaseSum: 4612500.0,
      cumulativeRetentionReleased: 9225000.0,
      performanceSecuritySum: 18450000.0,
      performanceSecurityBank: "Commercial Bank of Ethiopia (CBE)",
      performanceSecurityRef: "PB-CBE-2023-88912",
      performanceSecurityReleased: true,
      claimsDischargeConfirmed: true,

      status: "SECURITIES_RETURNED",
      engineerStatement:
        "Pursuant to FIDIC Conditions of Contract for Construction (1999 Red Book) Clause 11.9, the Supervising Consultant hereby certifies that the Contractor, TNT Construction & Trading, has satisfactorily completed all construction, remedial works, and maintenance obligations under the Contract across the 365-day Defects Notification Period. The remaining 50% Retention Money is hereby approved for final disbursement, and the Performance Security is authorized for unconditional release.",
      remedialWorksSummary:
        "All 4 cross-girder bearing seal replacements, expansion joint drainage flushing, and approach embankment stone pitching repairs identified during the DNP have been executed to standard and verified by the Engineer.",

      contractorRepresentative: "Eng. Dawit Tadesse (Project Manager, TNT Construction & Trading)",
      supervisingConsultant: "Eng. Fikru Haile (Chief Resident Engineer, Associated Engineering Consultants)",
      employerRepresentative: "Ato Getachew Molla (ERA / AACRA Director General)",
      authorityRepresentative: "Eng. Mesfin Assefa (Regional Infrastructure Auditor)",

      securityHash: sec1.sha256Hash,
      securityLevel: "RESTRICTED",

      contractId: awashContract.id,
      projectId: awashContract.projectId,
      takingOverCertificateId: awashTOC?.id,
    },
  });

  console.log(`✅ Seeded ${fpc1.certificateNo} for ${awashContract.title}`);

  // 2. Performance Certificate FPC-2026-0002 (Bole Road Corridor)
  if (boleContract) {
    const boleTOC = boleContract.takingOverCertificates[0];
    const sec2 = generateDocumentSecurityHash({
      referenceNumber: "FPC-2026-0002",
      documentType: "MODEL_FPC_01",
      title: "Performance Certificate • FIDIC Cl. 11.9 Final Handover",
      department: "CONTRACTS_COMMERCIAL",
      issueDate: new Date("2026-08-25"),
      projectId: boleContract.projectId || undefined,
      totalValuation: 2400000,
    });

    const fpc2 = await prisma.performanceCertificate.upsert({
      where: { certificateNo: "FPC-2026-0002" },
      update: {},
      create: {
        certificateNo: "FPC-2026-0002",
        formCode: "MODEL FPC-01",
        docRef: "OF/TNT/CON/071",
        scopeOfWorks:
          "Bole Road Corridor Widening, Dual 3-Lane Carriageway, Dedicated BRT Transit Lanes, and Pedestrian Underpass Facilities",
        takingOverCertNo: boleTOC?.certificateNo || "TOC-2026-0002",
        takingOverDate: new Date("2025-08-10"),
        dnpExpiryDate: new Date("2026-08-10"),
        performanceCertDate: new Date("2026-08-25"),
        performanceCertDateEth: "ነሐሴ 19, 2018 ዓ.ም",
        dnpCompletionCertified: true,
        outstandingWorksCompleted: true,

        finalContractSum: 96000000.0,
        retention2nd50ReleaseSum: 2400000.0,
        cumulativeRetentionReleased: 4800000.0,
        performanceSecuritySum: 9600000.0,
        performanceSecurityBank: "Awash Bank S.C.",
        performanceSecurityRef: "PB-AWASH-2024-3419",
        performanceSecurityReleased: true,
        claimsDischargeConfirmed: true,

        status: "CLIENT_ENDORSED",
        engineerStatement:
          "Pursuant to FIDIC Conditions of Contract (1999 Red Book) Clause 11.9, the Supervising Consultant confirms that the Contractor has fulfilled all outstanding punch list and remedial obligations to the Engineer's satisfaction. Authorization is hereby given for the release of the final 50% Retention Money and return of the Performance Security Bond.",
        remedialWorksSummary:
          "Thermo-plastic road marking refresh, median curb drainage grate re-alignment, and tactile paving adjustments verified 100% compliant.",

        contractorRepresentative: "Eng. Tariku Belachew (Site Resident Engineer)",
        supervisingConsultant: "Eng. Bekele Wolde (Consultant Senior Materials Engineer)",
        employerRepresentative: "W/ro Selamawit Desta (AACRA Contract Admin Directorate)",
        authorityRepresentative: "Eng. Daniel Girma (Federal Transport & Infrastructure Bureau)",

        securityHash: sec2.sha256Hash,
        securityLevel: "RESTRICTED",

        contractId: boleContract.id,
        projectId: boleContract.projectId,
        takingOverCertificateId: boleTOC?.id,
      },
    });

    console.log(`✅ Seeded ${fpc2.certificateNo} for ${boleContract.title}`);
  }

  console.log("🎉 Performance Certificates seeding completed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
