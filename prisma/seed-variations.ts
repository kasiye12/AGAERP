import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Subcontractor Variation Orders (Form OF-059)...");

  // Fetch target subcontractors
  const surSub = await prisma.subContractor.findFirst({
    where: { name: { contains: "Sur Construction" } },
    include: { project: true },
  });

  const alsamSub = await prisma.subContractor.findFirst({
    where: { name: { contains: "Alsam Earthworks" } },
    include: { project: true },
  });

  const tekleSub = await prisma.subContractor.findFirst({
    where: { name: { contains: "Tekleberhan Ambaye" } },
    include: { project: true },
  });

  if (!surSub || !alsamSub || !tekleSub) {
    console.error("Target subcontractors not found for seeding variation orders.");
    return;
  }

  const variations = [
    {
      voNumber: "SVO/2026/0001",
      formCode: "FORM OF-059",
      docRef: "OF/TNT/CON/059",
      issueNo: "02 • 2026",
      subContractorId: surSub.id,
      projectId: surSub.projectId,
      title: "Deep Caisson Foundation Extension for River Pier 2 & 3",
      variationType: "ADDITION",
      description: "Additional 4.2m depth excavation and reinforced mass concrete C-25 caisson foundation plug required due to unexpectedly deep alluvial silt layers encountered beneath the riverbed, in accordance with Resident Engineer Site Instruction SI-AW-019.",
      boqItemRef: "Item 2.14 / BOQ-FND-02",
      unit: "M3",
      quantity: 370.0,
      unitRate: 5000.0,
      amount: 1850000.0,
      eotDays: 14,
      baseContractSum: Number(surSub.contractSum || 24000000),
      previousVoSum: 0.0,
      revisedSubcontractSum: Number(surSub.contractSum || 24000000) + 1850000.0,
      justification: "Unforeseen subsurface soil degradation under riverbed (FIDIC Subcontract Cl. 4.12 & Cl. 13.1). Confirmed by geotech core drill logging.",
      siteInstructionRef: "SI-AW-019",
      consultantApprovalRef: "ERA/AW/CON/2026/041",
      status: "APPROVED",
      effectiveDate: new Date("2026-08-15"),
      preparedBy: "ኢንጂነር ዳንኤል ታደሰ (Site QS)",
      reviewedBy: "ኢንጂነር ሚካኤል ተስፋዬ (Resident Engineer)",
      certifiedBy: "አቶ ዮናስ አለሙ (Commercial Director)",
      approvedBy: "ኢንጂነር ተስፋዬ ወልዴ (General Manager)",
    },
    {
      voNumber: "SVO/2026/0002",
      formCode: "FORM OF-059",
      docRef: "OF/TNT/CON/059",
      issueNo: "02 • 2026",
      subContractorId: alsamSub.id,
      projectId: alsamSub.projectId,
      title: "Hard Rock Blasting & Controlled Subgrade Rock Excavation",
      variationType: "ADDITION",
      description: "Controlled rock excavation and pneumatic hammer breaking between Station 4+200 and 5+100 where basalt bedrock exceeded the assumed rippable classification in tender documents.",
      boqItemRef: "Item 1.08 / BOQ-EW-07",
      unit: "M3",
      quantity: 1175.0,
      unitRate: 800.0,
      amount: 940000.0,
      eotDays: 7,
      baseContractSum: Number(alsamSub.contractSum || 12500000),
      previousVoSum: 0.0,
      revisedSubcontractSum: Number(alsamSub.contractSum || 12500000) + 940000.0,
      justification: "Massive unweathered basalt bedrock encounter outside exploratory borehole profiles. Rates established via FPPA Daywork & Equipment standard schedule.",
      siteInstructionRef: "SI-AW-024",
      consultantApprovalRef: "ERA/AW/CON/2026/058",
      status: "APPROVED",
      effectiveDate: new Date("2026-09-02"),
      preparedBy: "ኢንጂነር ዳንኤል ታደሰ (Site QS)",
      reviewedBy: "ኢንጂነር ሚካኤል ተስፋዬ (Resident Engineer)",
      certifiedBy: "አቶ ዮናስ አለሙ (Commercial Director)",
      approvedBy: "ኢንጂነር ተስፋዬ ወልዴ (General Manager)",
    },
    {
      voNumber: "SVO/2026/0003",
      formCode: "FORM OF-059",
      docRef: "OF/TNT/CON/059",
      issueNo: "02 • 2026",
      subContractorId: tekleSub.id,
      projectId: tekleSub.projectId,
      title: "Omission of Cast-in-situ Bored Piles at North Abutment",
      variationType: "OMISSION",
      description: "Structural redesign by lead bridge consultant replaced 4 bored piles (1000mm dia x 22m) with shallow raft footings founded on solid ignimbrite strata at North Abutment.",
      boqItemRef: "Item 3.02 / BOQ-PL-04",
      unit: "LM",
      quantity: 88.0,
      unitRate: 7045.45,
      amount: -620000.0,
      eotDays: 0,
      baseContractSum: Number(tekleSub.contractSum || 18000000),
      previousVoSum: 0.0,
      revisedSubcontractSum: Number(tekleSub.contractSum || 18000000) - 620000.0,
      justification: "Client and consultant value engineering optimization to eliminate unnecessary deep piling at North Abutment ignimbrite outcrop (FIDIC Cl. 13.2 Value Engineering).",
      siteInstructionRef: "SI-BOL-008",
      consultantApprovalRef: "AACRA/BOL/VE/2026/012",
      status: "APPROVED",
      effectiveDate: new Date("2026-09-18"),
      preparedBy: "ኢንጂነር ሰለሞን ጌታቸው (Site QS)",
      reviewedBy: "ኢንጂነር ያሬድ በቀለ (Resident Engineer)",
      certifiedBy: "አቶ ዮናስ አለሙ (Commercial Director)",
      approvedBy: "ኢንጂነር ተስፋዬ ወልዴ (General Manager)",
    },
    {
      voNumber: "SVO/2026/0004",
      formCode: "FORM OF-059",
      docRef: "OF/TNT/CON/059",
      issueNo: "02 • 2026",
      subContractorId: surSub.id,
      projectId: surSub.projectId,
      title: "Silica Fume Modified High Performance C-35 Concrete",
      variationType: "PRICE_ESCALATION",
      description: "Specification upgrade for river pier caps and splash zones from standard C-30 to silica fume modified C-35 concrete for high water resistance and sulfate attack prevention.",
      boqItemRef: "Item 2.22 / BOQ-ST-12",
      unit: "M3",
      quantity: 320.0,
      unitRate: 1500.0,
      amount: 480000.0,
      eotDays: 5,
      baseContractSum: Number(surSub.contractSum || 24000000),
      previousVoSum: 1850000.0,
      revisedSubcontractSum: Number(surSub.contractSum || 24000000) + 1850000.0 + 480000.0,
      justification: "Severe seasonal river chemical analysis indicated aggressive sulfate presence requiring durability upgrade (ASTM C1240 compliant specification).",
      siteInstructionRef: "SI-AW-033",
      consultantApprovalRef: "ERA/AW/CON/2026/089",
      status: "APPROVED",
      effectiveDate: new Date("2026-09-28"),
      preparedBy: "ኢንጂነር ዳንኤል ታደሰ (Site QS)",
      reviewedBy: "ኢንጂነር ሚካኤል ተስፋዬ (Resident Engineer)",
      certifiedBy: "አቶ ዮናስ አለሙ (Commercial Director)",
      approvedBy: "ኢንጂነር ተስፋዬ ወልዴ (General Manager)",
    },
  ];

  for (const vo of variations) {
    await prisma.subcontractorVariationOrder.upsert({
      where: { voNumber: vo.voNumber },
      update: vo,
      create: vo,
    });
    console.log(`Seeded Variation Order: ${vo.voNumber} - ${vo.title}`);
  }

  console.log("Successfully seeded Subcontractor Variation Orders.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
