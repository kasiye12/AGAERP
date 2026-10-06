import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Phase 166: Site Safety Audit, Hazard Observations & Toolbox Talks...");

  const projects = await prisma.project.findMany();
  const awash = projects.find((p) => p.code === "PRJ-AWASH-01") || projects[0];
  const bole = projects.find((p) => p.code === "PRJ-ADDIS-15") || projects[1] || projects[0];

  // Clean existing Phase 166 records
  await prisma.hazardObservationCard.deleteMany({});
  await prisma.toolboxTalkRecord.deleteMany({});
  await prisma.dailyPpeAudit.deleteMany({});

  // 1. Seed Toolbox Talks (Form OF-071)
  const tbt1 = await prisma.toolboxTalkRecord.create({
    data: {
      tbtNumber: "TBT/AWASH/2026/0141",
      projectId: awash.id,
      talkDate: new Date("2026-10-05T07:00:00Z"),
      timeOfDay: "07:00 AM",
      siteLocation: "Awash Bridge Sector A - Pier 3 Elevation +18m",
      tradeCrew: "Sur Construction Piling & Rebar Crew",
      topicCategory: "WORKING_AT_HEIGHTS",
      topicTitle: "Working at Heights, Scaffolding Inspection & 100% Tie-Off Commitment",
      keyHazardsIdentified:
        "High wind gusts at +18m elevation, unpinned scaffold toe boards, slippery rebar cage footing, tool drop hazard onto workers below.",
      controlMeasuresAgreed:
        "Full body safety harness mandatory with 100% tie-off using dual shock-absorbing lanyards; scaffold red/green tag verified before climbing; tool tethering lanyards enforced; exclusion zone barricaded at ground level.",
      attendeesCount: 28,
      attendeeNames:
        "Tewodros Girma, Abebe Bekele, Yared Haile, Mulugeta Desta, Alula Tesfaye, Sisay Zeleke, Binyam Tessema, Henok Kassa, +20 site operatives",
      leaderName: "Kassahun Tadesse (Site HSE Officer)",
      supervisorName: "Abebe Belay (Structural Foreman)",
      verifiedBy: "Eng. Samuel Getachew (Resident Engineer)",
      safetyPledgeSigned: true,
      status: "COMPLETED",
    },
  });

  const tbt2 = await prisma.toolboxTalkRecord.create({
    data: {
      tbtNumber: "TBT/AWASH/2026/0142",
      projectId: awash.id,
      talkDate: new Date("2026-10-06T07:15:00Z"),
      timeOfDay: "07:15 AM",
      siteLocation: "Abutment 1 Drainage Culvert Channel Ch. 12+800",
      tradeCrew: "Earthworks & Dozer Heavy Equipment Team",
      topicCategory: "EXCAVATION_TRENCHING",
      topicTitle: "Deep Trenching, Excavation Collapse & Underground Utility Clearance",
      keyHazardsIdentified:
        "Trench depth 3.5m in unconsolidated alluvial clay; potential soil bench collapse after overnight rain; CAT 330D excavator swing radius blind spots.",
      controlMeasuresAgreed:
        "45-degree soil stepping/benching enforced; trench ingress ladder placed every 15m; 2m spoil pile standoff from trench edge; designated banksman with high-vis baton assigned to excavator.",
      attendeesCount: 18,
      attendeeNames:
        "Hailemariam Tekle, Getachew Tadesse, Daniel Kebede, Mesfin Wolde, Eyob Fikru, Worku Alemu, +12 earthwork operators",
      leaderName: "Dawit Kebede (Civil Safety Specialist)",
      supervisorName: "Hailemariam Tekle (Earthworks Foreman)",
      verifiedBy: "Eng. Samuel Getachew (Resident Engineer)",
      safetyPledgeSigned: true,
      status: "COMPLETED",
    },
  });

  const tbt3 = await prisma.toolboxTalkRecord.create({
    data: {
      tbtNumber: "TBT/BOLE/2026/0088",
      projectId: bole.id,
      talkDate: new Date("2026-10-06T07:30:00Z"),
      timeOfDay: "07:30 AM",
      siteLocation: "Bole Ring Road Precast Girder Yard",
      tradeCrew: "Precast Concrete Lifting & Rigging Team",
      topicCategory: "CRANE_LIFTING_RIGGING",
      topicTitle: "Mobile Crane Tandem Lifting, Rigging Inspection & Exclusion Zones",
      keyHazardsIdentified:
        "50-ton precast girder tandem lift over live access corridor; sling wear and broken strands; overhead electrical utility cables.",
      controlMeasuresAgreed:
        "Certified lifting supervisor present; wind speed check < 9 m/s with digital anemometer; third-party test certificates verified for all webbing slings; dual taglines mandatory to control rotation.",
      attendeesCount: 22,
      attendeeNames:
        "Getachew Bekele, Samson Desta, Robel Girma, Biruk Assefa, Michael Tilahun, +17 rigging crew",
      leaderName: "Tigist Assefa (HSE Lead Bole)",
      supervisorName: "Getachew Bekele (Rigging Foreman)",
      verifiedBy: "Eng. Meron Tadesse (Project Manager)",
      safetyPledgeSigned: true,
      status: "COMPLETED",
    },
  });

  // 2. Seed Hazard Observation Cards (HOC)
  await prisma.hazardObservationCard.create({
    data: {
      cardReference: "HOC/2026/0203",
      projectId: awash.id,
      tbtId: tbt1.id,
      observationDate: new Date("2026-10-05T09:30:00Z"),
      siteLocation: "Awash Pier 3 South Access Scaffolding",
      observationType: "UNSAFE_CONDITION",
      riskSeverity: "HIGH",
      description:
        "Scaffolding ladder was missing top securing clamp and the side grab rail did not extend 1.0 meter above the upper landing platform, creating a fall risk during worker transition.",
      immediateActionTaken:
        "Scaffolding red-tagged immediately (DO NOT USE). Access blocked with yellow warning danger barrier tape.",
      preventiveActionRequired:
        "Scaffold erector crew dispatched to install certified swivel clamp and 1.1m ladder handrail extension before re-inspection.",
      actionAssignedTo: "Abebe Belay (Structural Foreman)",
      targetClosureDate: new Date("2026-10-05T14:00:00Z"),
      stopWorkIssued: false,
      status: "ACTION_TAKEN",
      reportedBy: "Kassahun Tadesse (HSE Officer)",
      closedBy: "Eng. Samuel Getachew",
    },
  });

  await prisma.hazardObservationCard.create({
    data: {
      cardReference: "HOC/2026/0204",
      projectId: awash.id,
      tbtId: null,
      observationDate: new Date("2026-10-05T11:45:00Z"),
      siteLocation: "Awash Quarry Sector C Crusher Feed Hopper",
      observationType: "UNSAFE_ACT",
      riskSeverity: "CRITICAL_STOP_WORK",
      description:
        "Subcontractor mechanic observed clearing rock blockage above the primary jaw crusher without locking out the electrical master switch (LOTO violation) and without wearing a safety harness.",
      immediateActionTaken:
        "IMMEDIATE STOP-WORK ORDER ISSUED! Crusher power supply physically padlocked and red-tagged. Worker ordered down immediately.",
      preventiveActionRequired:
        "Mandatory 2-hour LOTO (Lockout/Tagout) refresher training required for all quarry and plant maintenance personnel before crushing operations may resume.",
      actionAssignedTo: "Eng. Daniel Worku (Plant Inspector)",
      targetClosureDate: new Date("2026-10-06T12:00:00Z"),
      stopWorkIssued: true,
      status: "OPEN",
      reportedBy: "Dawit Kebede (Safety Specialist)",
      closedBy: null,
    },
  });

  await prisma.hazardObservationCard.create({
    data: {
      cardReference: "HOC/2026/0205",
      projectId: bole.id,
      tbtId: tbt3.id,
      observationDate: new Date("2026-10-06T08:15:00Z"),
      siteLocation: "Bole Precast Girder Yard - Casting Bed #3",
      observationType: "POSITIVE_PRACTICE",
      riskSeverity: "LOW",
      description:
        "Rigging team conducted proactive 10-minute trial lift and checked sling angles with zero prompting. 100% safety helmet and chin-strap adherence demonstrated by all crew members.",
      immediateActionTaken:
        "Commended publicly during morning safety review. Recognition recorded in contractor HSE log.",
      preventiveActionRequired: "Share good practice photo across other project trade crews.",
      actionAssignedTo: "Tigist Assefa (HSE Lead Bole)",
      targetClosureDate: new Date("2026-10-06T17:00:00Z"),
      stopWorkIssued: false,
      status: "VERIFIED_CLOSED",
      reportedBy: "Tigist Assefa",
      closedBy: "Eng. Meron Tadesse",
    },
  });

  await prisma.hazardObservationCard.create({
    data: {
      cardReference: "HOC/2026/0206",
      projectId: awash.id,
      tbtId: tbt2.id,
      observationDate: new Date("2026-10-06T09:00:00Z"),
      siteLocation: "Abutment 1 Drainage Trench Station 12+820",
      observationType: "NEAR_MISS",
      riskSeverity: "HIGH",
      description:
        "A 300kg clay boulder dislodged from the un-benched top rim of the trench and rolled down, landing 1.5 meters from a pipelaying worker.",
      immediateActionTaken:
        "Trench evacuated immediately. Banksman assigned to monitor top lip stability.",
      preventiveActionRequired:
        "Excavator deployed to bench back the trench wall to a safe 1:1 slope angle and clear loose top boulders.",
      actionAssignedTo: "Hailemariam Tekle (Earthworks Foreman)",
      targetClosureDate: new Date("2026-10-06T13:00:00Z"),
      stopWorkIssued: false,
      status: "ACTION_TAKEN",
      reportedBy: "Kassahun Tadesse",
      closedBy: null,
    },
  });

  // 3. Seed Daily PPE Audits
  await prisma.dailyPpeAudit.create({
    data: {
      auditCode: "PPE-2026-0090",
      projectId: awash.id,
      auditDate: new Date("2026-10-05T10:00:00Z"),
      siteSector: "Awash Bridge Sector A - Pier 3 Superstructure",
      totalWorkersInspected: 45,
      helmetCompliant: 45,
      vestCompliant: 45,
      bootsCompliant: 45,
      glovesCompliant: 43,
      eyeProtectionCompliant: 41,
      harnessCompliant: 14,
      overallScore: 97.8,
      warningsIssued: 2,
      auditorName: "Kassahun Tadesse (HSE Officer)",
      foremanName: "Abebe Belay",
      remarks:
        "Excellent helmet, vest, and safety boots compliance across structural team. Two verbal warnings issued for worn-out rebar tying gloves; replacements issued immediately from store.",
    },
  });

  await prisma.dailyPpeAudit.create({
    data: {
      auditCode: "PPE-2026-0091",
      projectId: bole.id,
      auditDate: new Date("2026-10-06T10:30:00Z"),
      siteSector: "Bole Road Interchange Sub-base Corridor",
      totalWorkersInspected: 38,
      helmetCompliant: 38,
      vestCompliant: 35,
      bootsCompliant: 38,
      glovesCompliant: 36,
      eyeProtectionCompliant: 34,
      harnessCompliant: 8,
      overallScore: 95.2,
      warningsIssued: 3,
      auditorName: "Tigist Assefa (HSE Lead)",
      foremanName: "Getachew Bekele",
      remarks:
        "Three workers instructed to replace excessively soiled reflective vests to maintain traffic visibility on the active carriageway.",
    },
  });

  console.log("Phase 166 seed executed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
