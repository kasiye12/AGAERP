import { PrismaClient, Prisma } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Subcontractor Milestone Delays & Liquidated Damages (Form OF-058)...");

  const sur = await prisma.subContractor.findFirst({
    where: { name: { contains: "Sur Construction" } },
  });
  const alsam = await prisma.subContractor.findFirst({
    where: { name: { contains: "Alsam Earthworks" } },
  });
  const tekle = await prisma.subContractor.findFirst({
    where: { name: { contains: "Tekleberhan Ambaye" } },
  });

  const project = await prisma.project.findFirst({
    orderBy: { name: "asc" },
  });

  if (!project || !sur) {
    console.error("Required project or subcontractor not found for seeding.");
    return;
  }

  const penalties = [
    {
      penaltyRef: "LD/2026/0001",
      formCode: "OF/TNT/CON/058",
      subContractorId: sur.id,
      projectId: project.id,
      milestoneTitle: "Substructure Basement-2 Retaining Walls & Raft Slab Concrete Casting",
      milestoneCode: "MS-MEG-002",
      scheduledDate: new Date("2026-01-15T00:00:00Z"),
      actualDate: new Date("2026-02-05T00:00:00Z"),
      extensionOfTimeDays: 7,
      netDelayDays: 14,
      dailyRatePercent: new Prisma.Decimal(0.1),
      subcontractSum: new Prisma.Decimal(24000000.0),
      calculatedLdAmount: new Prisma.Decimal(336000.0),
      maxLdCapPercent: new Prisma.Decimal(10.0),
      maxLdCapAmount: new Prisma.Decimal(2400000.0),
      assessedLdAmount: new Prisma.Decimal(336000.0),
      currency: "ETB",
      status: "DEDUCTED_FROM_IPC",
      deductedIpcRef: "IPC-004",
      deductionDate: new Date("2026-02-12T00:00:00Z"),
      delayJustification:
        "Subcontractor failed to mobilize secondary rebar fixing crew following municipal utility clearance. 14 calendar days unexcused delay certified under Site Daily Diary logs #045-059.",
      waivedReason: null,
      disputeNotes: null,
      preparedBy: "Kidus Mengesha (Lead Claims QS)",
      siteManagerApprovedBy: "Abebe Kebede (Project Manager)",
      commercialDirectorBy: "Ermias Assefa (Commercial Director)",
      subcontractorRepresentative: "Eng. Hailemariam Dessie (Sur Construction Site Agent)",
    },
    {
      penaltyRef: "LD/2026/0002",
      formCode: "OF/TNT/CON/058",
      subContractorId: alsam ? alsam.id : sur.id,
      projectId: project.id,
      milestoneTitle: "Platform Sub-base Earthwork & Heavy Vehicle Circulation Paving",
      milestoneCode: "MS-MEG-004",
      scheduledDate: new Date("2026-02-10T00:00:00Z"),
      actualDate: new Date("2026-02-28T00:00:00Z"),
      extensionOfTimeDays: 4,
      netDelayDays: 14,
      dailyRatePercent: new Prisma.Decimal(0.1),
      subcontractSum: new Prisma.Decimal(12500000.0),
      calculatedLdAmount: new Prisma.Decimal(175000.0),
      maxLdCapPercent: new Prisma.Decimal(10.0),
      maxLdCapAmount: new Prisma.Decimal(1250000.0),
      assessedLdAmount: new Prisma.Decimal(175000.0),
      currency: "ETB",
      status: "ASSESSED",
      deductedIpcRef: null,
      deductionDate: null,
      delayJustification:
        "Grading equipment broke down and replacement CAT 140K grader was not deployed for 14 calendar days, blocking downstream asphalt prime coat contractor.",
      waivedReason: null,
      disputeNotes: null,
      preparedBy: "Kidus Mengesha (Lead Claims QS)",
      siteManagerApprovedBy: "Abebe Kebede (Project Manager)",
      commercialDirectorBy: "Ermias Assefa (Commercial Director)",
      subcontractorRepresentative: "Eng. Binyam Kassaye (Alsam Earthworks Project Manager)",
    },
    {
      penaltyRef: "LD/2026/0003",
      formCode: "OF/TNT/CON/058",
      subContractorId: tekle ? tekle.id : sur.id,
      projectId: project.id,
      milestoneTitle: "Overpass Pier Foundations Bored Piling (Piles #01 to #24)",
      milestoneCode: "MS-GOT-001",
      scheduledDate: new Date("2026-01-30T00:00:00Z"),
      actualDate: new Date("2026-02-20T00:00:00Z"),
      extensionOfTimeDays: 0,
      netDelayDays: 21,
      dailyRatePercent: new Prisma.Decimal(0.1),
      subcontractSum: new Prisma.Decimal(18000000.0),
      calculatedLdAmount: new Prisma.Decimal(378000.0),
      maxLdCapPercent: new Prisma.Decimal(10.0),
      maxLdCapAmount: new Prisma.Decimal(1800000.0),
      assessedLdAmount: new Prisma.Decimal(378000.0),
      currency: "ETB",
      status: "DISPUTED",
      deductedIpcRef: null,
      deductionDate: null,
      delayJustification:
        "Rotary drilling rig hydraulic breakdown caused 21 days idle standby on critical bridge foundation path.",
      waivedReason: null,
      disputeNotes:
        "Subcontractor claims underground basalt boulder obstructions not shown in tender borehole geotechnical reports constituted unforeseen physical conditions under FIDIC Cl. 4.12.",
      preparedBy: "Kidus Mengesha (Lead Claims QS)",
      siteManagerApprovedBy: "Abebe Kebede (Project Manager)",
      commercialDirectorBy: "Ermias Assefa (Commercial Director)",
      subcontractorRepresentative: "Eng. Samuel Tesfaye (Tekleberhan Ambaye PM)",
    },
    {
      penaltyRef: "LD/2026/0004",
      formCode: "OF/TNT/CON/058",
      subContractorId: sur.id,
      projectId: project.id,
      milestoneTitle: "Pre-stressed Girder Lifting & Bearing Pad Alignment",
      milestoneCode: "MS-MEG-006",
      scheduledDate: new Date("2026-03-01T00:00:00Z"),
      actualDate: new Date("2026-03-12T00:00:00Z"),
      extensionOfTimeDays: 11,
      netDelayDays: 0,
      dailyRatePercent: new Prisma.Decimal(0.1),
      subcontractSum: new Prisma.Decimal(24000000.0),
      calculatedLdAmount: new Prisma.Decimal(0.0),
      maxLdCapPercent: new Prisma.Decimal(10.0),
      maxLdCapAmount: new Prisma.Decimal(2400000.0),
      assessedLdAmount: new Prisma.Decimal(0.0),
      currency: "ETB",
      status: "WAIVED_WITH_EOT",
      deductedIpcRef: null,
      deductionDate: null,
      delayJustification:
        "Crane supply logistics were rescheduled; subcontractor executed double shifts recovering all lost milestones.",
      waivedReason:
        "Subcontractor worked 24/7 double shifts upon recovery schedule endorsement. All milestone loss mitigated and overall corridor commissioning date preserved.",
      disputeNotes: null,
      preparedBy: "Kidus Mengesha (Lead Claims QS)",
      siteManagerApprovedBy: "Abebe Kebede (Project Manager)",
      commercialDirectorBy: "Ermias Assefa (Commercial Director)",
      subcontractorRepresentative: "Eng. Hailemariam Dessie (Sur Construction Site Agent)",
    },
  ];

  for (const p of penalties) {
    await prisma.subcontractorDelayPenalty.upsert({
      where: { penaltyRef: p.penaltyRef },
      update: p,
      create: p,
    });
  }

  console.log("Successfully seeded Subcontractor Delay Penalties & Liquidated Damages!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
