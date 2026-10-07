import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Contractor Claims & Extension of Time (FIDIC Cl. 20.1)...");

  const contractA = await prisma.contract.findFirst({
    where: { contractNo: "CONT/2024/001" },
  });

  const contractB = await prisma.contract.findFirst({
    where: { contractNo: "AACRA-TNT-2025-08" },
  });

  const anyContract = contractA || (await prisma.contract.findFirst())!;
  const anyProject = await prisma.project.findFirst({
    where: { id: anyContract.projectId || undefined },
  }) || (await prisma.project.findFirst())!;

  // 1. Claim 1: Right of Way Clearance Delay
  const claim1 = await prisma.contractClaim.upsert({
    where: { claimNo: "CLM-2026-0001" },
    update: {},
    create: {
      claimNo: "CLM-2026-0001",
      formCode: "MODEL CL-01",
      docRef: "OF/TNT/CONT/025",
      issueNo: "01 • 2026",
      contractId: anyContract.id,
      projectId: anyProject.id,
      claimTitle: "EOT Claim No. 01 & Prolongation Costs - Delayed Right of Way (RoW) Clearance at Km 14+200 to 22+500",
      clauseReference: "FIDIC Red Book 1999 Sub-Clause 20.1 & 8.4(b) / ERA Standard Specifications",
      claimCategory: "RIGHT_OF_WAY_DELAY",
      eventStartDate: new Date("2026-02-25T00:00:00Z"),
      eventEndDate: new Date("2026-05-10T00:00:00Z"),
      noticeDate: new Date("2026-03-12T00:00:00Z"),
      noticeRef: "TNT/ERA/LET/2026/0142",
      detailedSubmissionDate: new Date("2026-04-20T00:00:00Z"),
      eotDaysClaimed: 74,
      financialAmountClaimed: 18450000.00,
      eotDaysApproved: 0,
      financialAmountApproved: 0.00,
      status: "UNDER_ENGINEER_REVIEW",
      justification: "Failure by the Employer / Local Woreda Administration to clear 8.3 kilometers of farmland and compensation settlements prevented earthwork cut-and-fill operations from commencing as per the Approved Baseline Work Programme (Rev. 02). Heavy excavation equipment remained demobilized on standby.",
      contemporaryRecords: "Site Daily Diary OF-028 Entries #104 to #178; Joint RoW inspection minutes dated 12/03/2026 signed by Resident Engineer and Woreda Administrator; Equipment Shift Logs #EL-990 to #EL-1045.",
      leadClaimEngineer: "Eng. Dawit Kebede (Senior Claims & Contracts Specialist)",
      approvedBy: "Ato Solomon Tadesse (CEO & Project Director)",
      costs: {
        create: [
          {
            costCategory: "IDLING_EQUIPMENT",
            description: "Cat 330D Hydraulic Excavators (2 units) standby idling during critical path earthworks",
            quantity: 90,
            unit: "Days",
            unitRate: 22400.00,
            claimedTotal: 2016000.00,
            approvedTotal: 0.00,
            remarks: "Standard 8-hour standby rate certified via site diary.",
          },
          {
            costCategory: "IDLING_EQUIPMENT",
            description: "Cat D8R Bulldozer (1 unit) parked awaiting access road clearance",
            quantity: 50,
            unit: "Days",
            unitRate: 28000.00,
            claimedTotal: 1400000.00,
            approvedTotal: 0.00,
            remarks: "D8R bulldozer idling records confirmed by Supervising Consultant.",
          },
          {
            costCategory: "EXTENDED_PRELIMINARIES",
            description: "Extended site indirect overheads, supervision staff salaries, camp utility operations for 74 calendar days",
            quantity: 2.5,
            unit: "Months",
            unitRate: 2740000.00,
            claimedTotal: 6850000.00,
            approvedTotal: 0.00,
            remarks: "Calculated via Hudson / Emden Formula based on monthly site fixed overheads.",
          },
          {
            costCategory: "MATERIAL_PRICE_INCREASE",
            description: "Additional rebar and cement market price escalation during delayed construction window",
            quantity: 1,
            unit: "Lump Sum",
            unitRate: 8184000.00,
            claimedTotal: 8184000.00,
            approvedTotal: 0.00,
            remarks: "Certified based on Central Statistical Agency (CSA) construction material indices.",
          },
        ],
      },
    },
  });

  // 2. Claim 2: Exceptionally Adverse Climatic Conditions
  const claim2 = await prisma.contractClaim.upsert({
    where: { claimNo: "CLM-2026-0002" },
    update: {},
    create: {
      claimNo: "CLM-2026-0002",
      formCode: "MODEL CL-01",
      docRef: "OF/TNT/CONT/025",
      issueNo: "01 • 2026",
      contractId: contractB ? contractB.id : anyContract.id,
      projectId: anyProject.id,
      claimTitle: "Compensation & EOT Claim No. 02 - Unprecedented Heavy Rainfall Exceeding 10-Year Return Period",
      clauseReference: "FIDIC Red Book 1999 Sub-Clause 8.4(c) & Sub-Clause 20.1",
      claimCategory: "ADVERSE_WEATHER",
      eventStartDate: new Date("2026-07-01T00:00:00Z"),
      eventEndDate: new Date("2026-07-28T00:00:00Z"),
      noticeDate: new Date("2026-07-10T00:00:00Z"),
      noticeRef: "TNT/AACRA/CLM/2026/044",
      detailedSubmissionDate: new Date("2026-08-15T00:00:00Z"),
      eotDaysClaimed: 28,
      financialAmountClaimed: 4200000.00,
      eotDaysApproved: 21,
      financialAmountApproved: 3150000.00,
      status: "DETERMINED_PARTIAL",
      justification: "Torrential unseasonal storms caused flood damage to unpaved sub-base layers and rendered asphalt paving completely impossible during July 2026. National Meteorology Agency records substantiate 320mm rainfall compared to 10-year historical mean of 145mm.",
      contemporaryRecords: "Ethiopian Meteorology Agency Weather Certified Bulletins; Site Daily Diary OF-028 rainfall gauge measurements; Soil laboratory moisture content test failures.",
      engineerDeterminationRef: "ENG/AACRA/EVAL/2026/091",
      engineerDeterminationNotes: "Engineer determined 21 days justifiable EOT with 3.15M ETB extended site overheads under FIDIC 8.4(c). Payment recommended for Inclusion in IPC No. 05.",
      leadClaimEngineer: "Eng. Dawit Kebede (Senior Claims & Contracts Specialist)",
      approvedBy: "Ato Solomon Tadesse (CEO & Project Director)",
      costs: {
        create: [
          {
            costCategory: "SITE_OVERHEAD",
            description: "Site overhead prolongation and dewatering pump operations",
            quantity: 28,
            unit: "Days",
            unitRate: 150000.00,
            claimedTotal: 4200000.00,
            approvedTotal: 3150000.00,
            remarks: "Engineer certified 21 days @ 150k ETB/day.",
          },
        ],
      },
    },
  });

  console.log("Seeded Claims:", claim1.claimNo, claim2.claimNo);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
