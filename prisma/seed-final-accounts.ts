import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Seeding canonical Subcontractor Final Account & FPC records (Form OF-061)...");

  const alsamSubId = "sub-awash-alsam-002";
  const surSubId = "sub-awash-sur-001";
  const awashProjectId = "8fb45ae0-bd97-4538-a403-38528cc4859c";

  // Check if subs exist
  const alsam = await prisma.subContractor.findUnique({ where: { id: alsamSubId } });
  const sur = await prisma.subContractor.findUnique({ where: { id: surSubId } });

  if (alsam) {
    await prisma.subcontractorFinalAccount.upsert({
      where: { fpcNumber: "FPC/2026/0001" },
      update: {},
      create: {
        fpcNumber: "FPC/2026/0001",
        formCode: "FORM OF-061",
        docRef: "OF/TNT/CON/061",
        issueNo: "02 • 2026",
        subContractorId: alsamSubId,
        projectId: awashProjectId,
        title: "Final Account & Defect Liability Clearance - Earthworks, Site Formation & Base Coarse Paving Package",
        scopeSummary: "Full and final commercial settlement following completion of all earthworks, subbase grading, and expiration of the 12-month Defect Liability Period (DLP). Includes complete release of the remaining 5% retention guarantee reserve and final contra-charge reconciliation.",
        originalContractSum: 12500000.0,
        approvedVariationsSum: 1450000.0,
        claimsDayworksSum: 120000.0,
        finalContractValue: 14070000.0,
        previousIpcGrossPaid: 13200000.0,
        advancePaid: 2500000.0,
        advanceRecovered: 2500000.0,
        advanceUnrecovered: 0.0,
        retentionWithheldTotal: 703500.0,
        retentionReleasedFinal: 703500.0, // 100% released at end of DLP
        contraChargesTotal: 185000.0,
        liquidatedDamagesTotal: 0.0,
        otherAdjustments: 0.0,
        vatRate: 15.0,
        vatAmountFinal: 130500.0,
        whtRate: 2.0,
        whtAmountFinal: 17400.0,
        netFinalPayable: 1501600.0,
        settlementDirection: "PAYABLE_TO_SUBCONTRACTOR",
        takingOverDate: new Date("2025-10-15"),
        defectLiabilityEndDate: new Date("2026-09-30"),
        defectsRectified: true,
        asBuiltSubmitted: true,
        siteCleared: true,
        dischargeSigned: true,
        dischargeDeedRef: "DCD/TNT/2026/0042",
        status: "APPROVED",
        settlementDate: new Date("2026-10-02"),
        preparedBy: "Senior Site Quantity Surveyor (Alemayehu T.)",
        verifiedBy: "Resident Project Manager (Eng. Dawit G.)",
        certifiedBy: "Commercial & Contracts Director (Kassahun M.)",
        approvedBy: "General Manager (Tamirat N.)",
        subcontractorRep: "Ato Alsam Belayneh (Managing Director)",
      },
    });
    console.log("Seeded FPC/2026/0001 for Alsam Earthworks & Paving PLC");
  }

  if (sur) {
    await prisma.subcontractorFinalAccount.upsert({
      where: { fpcNumber: "FPC/2026/0002" },
      update: {},
      create: {
        fpcNumber: "FPC/2026/0002",
        formCode: "FORM OF-061",
        docRef: "OF/TNT/CON/061",
        issueNo: "02 • 2026",
        subContractorId: surSubId,
        projectId: awashProjectId,
        title: "Final Valuation & Settlement - Pier Foundation & Prestressed Girder Subcontract Package",
        scopeSummary: "Comprehensive final valuation statement for substructure pier foundations and prestressed bridge girders. First 50% of retention released upon Taking-Over Certificate issuance; balance held for DLP.",
        originalContractSum: 24000000.0,
        approvedVariationsSum: 2850000.0,
        claimsDayworksSum: 0.0,
        finalContractValue: 26850000.0,
        previousIpcGrossPaid: 25500000.0,
        advancePaid: 4800000.0,
        advanceRecovered: 4800000.0,
        advanceUnrecovered: 0.0,
        retentionWithheldTotal: 1342500.0,
        retentionReleasedFinal: 671250.0, // 50% release at Taking-Over
        contraChargesTotal: 245000.0,
        liquidatedDamagesTotal: 120000.0,
        otherAdjustments: 0.0,
        vatRate: 15.0,
        vatAmountFinal: 248437.5,
        whtRate: 2.0,
        whtAmountFinal: 33125.0,
        netFinalPayable: 1621562.5,
        settlementDirection: "PAYABLE_TO_SUBCONTRACTOR",
        takingOverDate: new Date("2026-06-30"),
        defectLiabilityEndDate: new Date("2027-06-30"),
        defectsRectified: true,
        asBuiltSubmitted: true,
        siteCleared: true,
        dischargeSigned: true,
        dischargeDeedRef: "DCD/TNT/2026/0088",
        status: "TECHNICAL_AUDIT",
        settlementDate: new Date("2026-09-18"),
        preparedBy: "Senior Site Quantity Surveyor (Alemayehu T.)",
        verifiedBy: "Resident Project Manager (Eng. Dawit G.)",
        certifiedBy: "Commercial & Contracts Director (Kassahun M.)",
        approvedBy: "General Manager (Tamirat N.)",
        subcontractorRep: "Eng. Surafel Kassa (Managing Director)",
      },
    });
    console.log("Seeded FPC/2026/0002 for Sur Construction Bridge Specialist PLC");
  }

  console.log("Subcontractor Final Account seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
