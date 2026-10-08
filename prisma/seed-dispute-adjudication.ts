import { PrismaClient } from "@prisma/client";
import { generateDocumentSecurityHash } from "../src/lib/documentSecurity";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding canonical Dispute Adjudication Board records (Model DAB-01 / FIDIC Cl. 20.2-20.8)...");

  // Find contracts
  const contracts = await prisma.contract.findMany({
    include: { project: true, contractClaims: true },
    orderBy: { contractNo: "asc" },
  });

  if (contracts.length === 0) {
    console.log("No contracts found to attach Dispute Adjudication records.");
    return;
  }

  const contract1 = contracts[0]; // e.g. Awash River Bridge
  const contract2 = contracts.length > 1 ? contracts[1] : contracts[0]; // e.g. Bole Road Widening

  // Check existing claim for contract 1
  const claim1 = contract1.contractClaims?.[0] || null;
  const claim2 = contract2.contractClaims?.[0] || null;

  // Clean existing seeded disputes if any
  await prisma.disputeAdjudication.deleteMany({
    where: {
      disputeNo: {
        in: ["DAB-2026-DISP-0001", "DAB-2026-DISP-0002"],
      },
    },
  });

  // Dispute 1: Awash Bridge
  const disp1Ref = "DAB-2026-DISP-0001";
  const disp1Date = new Date("2026-06-10T00:00:00.000Z");
  const disp1Deadline84 = new Date("2026-09-02T00:00:00.000Z");
  const disp1Hearing = new Date("2026-07-25T00:00:00.000Z");
  const disp1Decision = new Date("2026-08-20T00:00:00.000Z");
  const disp1NodDeadline = new Date("2026-09-17T00:00:00.000Z");

  const sec1 = generateDocumentSecurityHash({
    referenceNumber: disp1Ref,
    documentType: "MODEL_DAB_01",
    title: "DAB Referral • Subsurface Fissure Basalt Formation & Inundation",
    department: "CONTRACTS_COMMERCIAL",
    issueDate: disp1Decision,
    projectId: contract1.projectId || undefined,
    totalValuation: 14200000,
  });

  await prisma.disputeAdjudication.create({
    data: {
      disputeNo: disp1Ref,
      formCode: "MODEL DAB-01",
      docRef: "OF/TNT/CON/073",
      issueNo: "01 • 2026",
      title: "Dispute over Unforeseen Subsurface Fissure Basalt Formations & Sudden Flash Flood Inundation at Pier P2/P3",
      disputeType: "ADVERSE_PHYSICAL_CONDITIONS",
      referralParty: "CONTRACTOR",
      referralDate: disp1Date,
      referralDateEth: "ሰኔ 03, 2018 ዓ.ም",
      statutoryDeadline84: disp1Deadline84,

      dabBoardType: "THREE_PERSON_BOARD",
      chairmanName: "Eng. Zewdu Mekonnen (Chartered Arbitrator / CIArb Fellow)",
      contractorMember: "Eng. Hailemariam Kebede (Senior Geotechnical Expert)",
      employerMember: "Eng. Solomon Tadesse (Senior Hydraulic Specialist)",
      adjudicatorFeePerDay: 25000,

      claimedAmount: 18500000,
      claimedEotDays: 65,
      engineerDeterminationAmount: 4200000,
      engineerDeterminationEot: 14,

      hearingDate: disp1Hearing,
      hearingLocation: "Addis Ababa (AACCSA Commercial Arbitration Hall)",
      dabDecisionDate: disp1Decision,
      awardedAmount: 14200000,
      awardedEotDays: 48,
      dabDecisionSummary: "The Dispute Adjudication Board unanimously finds that the severe subsurface fissure basalt encountered below elevation 842m MSL constituted an Unforeseeable Physical Condition under FIDIC Clause 4.12. The Contractor is entitled to 14,200,000.00 ETB in direct costs and idling plant, plus 48 calendar days extension of time with full relief of liquidated damages.",
      interestRate: 8.5,

      nodSubmitted: false,
      statutoryNodDeadline28: disp1NodDeadline,

      status: "DECISION_ISSUED_BINDING",
      contractorRepresentative: "Eng. Dawit Tadesse (Senior Commercial Director, TNT Construction & Trading)",
      supervisingConsultant: "Eng. Fikru Haile (Chief Resident Engineer, Associated Engineering Consultants)",
      employerRepresentative: "Ato Getachew Molla (ERA / AACRA Director General)",
      adjudicatorSignatory: "Eng. Zewdu Mekonnen (DAB Chairman / Presiding Arbitrator)",

      securityHash: sec1.sha256Hash,
      securityLevel: "RESTRICTED",

      contractId: contract1.id,
      projectId: contract1.projectId || null,
      claimId: claim1?.id || null,
    },
  });

  console.log(`Created Canonical Dispute 1: ${disp1Ref}`);

  // Dispute 2: Bole Road
  const disp2Ref = "DAB-2026-DISP-0002";
  const disp2Date = new Date("2026-07-05T00:00:00.000Z");
  const disp2Deadline84 = new Date("2026-09-27T00:00:00.000Z");
  const disp2Hearing = new Date("2026-08-15T00:00:00.000Z");
  const disp2Decision = new Date("2026-09-10T00:00:00.000Z");
  const disp2NodDate = new Date("2026-09-28T00:00:00.000Z");
  const disp2NodDeadline = new Date("2026-10-08T00:00:00.000Z");
  const disp2AmicableExpiry = new Date("2026-11-23T00:00:00.000Z");

  const sec2 = generateDocumentSecurityHash({
    referenceNumber: disp2Ref,
    documentType: "MODEL_DAB_01",
    title: "DAB Referral • Right-of-Way Obstruction and Utility Relocation Delay",
    department: "CONTRACTS_COMMERCIAL",
    issueDate: disp2Decision,
    projectId: contract2.projectId || undefined,
    totalValuation: 7500000,
  });

  await prisma.disputeAdjudication.create({
    data: {
      disputeNo: disp2Ref,
      formCode: "MODEL DAB-01",
      docRef: "OF/TNT/CON/073",
      issueNo: "01 • 2026",
      title: "Dispute regarding Right-of-Way Obstruction and Delayed High-Voltage Cable & Water Main Utility Relocation",
      disputeType: "TIME_EXTENSION_EOT",
      referralParty: "CONTRACTOR",
      referralDate: disp2Date,
      referralDateEth: "ሰኔ 28, 2018 ዓ.ም",
      statutoryDeadline84: disp2Deadline84,

      dabBoardType: "SOLE_ADJUDICATOR",
      chairmanName: "Ato Daniel Teshome (Independent Legal & Technical Adjudicator)",
      adjudicatorFeePerDay: 20000,

      claimedAmount: 9800000,
      claimedEotDays: 40,
      engineerDeterminationAmount: 0,
      engineerDeterminationEot: 0,

      hearingDate: disp2Hearing,
      hearingLocation: "Addis Ababa (Project Site Office Conference Hall)",
      dabDecisionDate: disp2Decision,
      awardedAmount: 7500000,
      awardedEotDays: 30,
      dabDecisionSummary: "The Sole Adjudicator concludes that the Employer failed to provide possession of site free of utility encumbrances under FIDIC Clause 2.1. The Contractor established critical path delay through verified CPM schedules. Awarded 7,500,000.00 ETB compensation and 30 calendar days EOT.",
      interestRate: 0,

      nodSubmitted: true,
      nodDate: disp2NodDate,
      nodParty: "EMPLOYER",
      nodRef: "AACRA/LEGAL/2026/894",
      statutoryNodDeadline28: disp2NodDeadline,
      amicableSettlementExpiry: disp2AmicableExpiry,

      status: "AMICABLE_SETTLEMENT",
      contractorRepresentative: "Eng. Tariku Belachew (Resident Project Manager)",
      supervisingConsultant: "Eng. Bekele Wolde (Consultant Senior Materials & Contracts Engineer)",
      employerRepresentative: "W/ro Selamawit Desta (AACRA Contract Administration Directorate)",
      adjudicatorSignatory: "Ato Daniel Teshome (Sole Adjudicator / Legal Counsel)",

      securityHash: sec2.sha256Hash,
      securityLevel: "RESTRICTED",

      contractId: contract2.id,
      projectId: contract2.projectId || null,
      claimId: claim2?.id || null,
    },
  });

  console.log(`Created Canonical Dispute 2: ${disp2Ref}`);
  console.log("Seeding Dispute Adjudication Board records completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
