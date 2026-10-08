import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Canonical Site Instructions (Form Model SI-01 / FIDIC Cl. 3.3 / OF/TNT/CON/048)...");

  const awashProject = await prisma.project.findUnique({
    where: { code: "PRJ-AWASH-01" },
  });
  const awashContract = await prisma.contract.findUnique({
    where: { contractNo: "CON-2023-001" },
  });

  const boleProject = await prisma.project.findUnique({
    where: { code: "PRJ-ADDIS-15" },
  });
  const boleContract = await prisma.contract.findUnique({
    where: { contractNo: "CON-2024-002" },
  });

  if (!awashProject || !boleProject) {
    console.error("Required projects not found for seeding site instructions.");
    return;
  }

  // SI #1: Awash Bridge Pier P2 Scour Protection Gabion Substitution
  const si1Hash = crypto
    .createHash("sha256")
    .update("SI-2026-INST-0001:Awash:TECHNICAL_MODIFICATION:1450000:OF/TNT/CON/048")
    .digest("hex");

  const si1 = await prisma.siteInstruction.upsert({
    where: { instructionNo: "SI-2026-INST-0001" },
    update: {},
    create: {
      instructionNo: "SI-2026-INST-0001",
      formCode: "MODEL SI-01",
      docRef: "OF/TNT/CON/048",
      issueNo: "01 • 2026",
      title: "Modification of Pier P2 Scour Protection Apron & Replacement of Rip-rap Stone with Gabion Mattress",
      instructionType: "TECHNICAL_MODIFICATION",
      priority: "HIGH",
      issuanceDate: new Date("2026-09-12T09:30:00Z"),
      issuanceDateEth: "ጳጉሜን 07, 2018",
      complianceDeadline: new Date("2026-10-15T17:00:00Z"),
      statutoryConfirmation2Day: new Date("2026-09-14T17:00:00Z"),
      isOralConfirmation: false,
      locationChainage: "Km 14+320 - Km 14+380 / Pier P2 Riverbed Apron",
      structureElement: "Hydraulic Scour Protection Apron & Pier Protection",
      drawingReferences: "Standard Detail DWG-HYD-012 Rev C, Specification Cl. 2603",
      instructionDetails:
        "Due to turbulent hydro-dynamic scour velocities recorded during the seasonal flood event at Pier P2, the Engineer hereby instructs the Contractor under FIDIC Clause 3.3 to substitute the specified 300mm dry hand-packed rip-rap stone with wire-mesh gabion mattresses (thickness 500mm, double-twisted galvanized wire mesh 8x10cm filled with hard basalt rock). The Contractor is to proceed immediately and submit as-built cross sections within 5 working days.",
      costImpactType: "POTENTIAL_ADDITIONAL_COST",
      estimatedCostImpact: 1450000.0,
      timeImpactType: "NO_TIME_IMPACT",
      estimatedDelayDays: 0,
      status: "ACKNOWLEDGED",
      linkedVariationOrderRef: "VO-2026-003",
      issuingEngineer: "Eng. Fikru Haile (Resident Engineer / Consultant)",
      supervisingFirm: "Associated Engineering Consultants (AEC)",
      contractorRepresentative: "Eng. Dawit Tadesse (TNT Project Manager)",
      qaQcInspector: "Eng. Yared Tesfaye (TNT Lead QA/QC Engineer)",
      commercialQsReviewer: "Ato Solomon Kebede (TNT Senior Commercial QS)",
      acknowledgedAt: new Date("2026-09-13T14:15:00Z"),
      acknowledgmentRemarks:
        "Instruction formally received and acknowledged. Technical execution methodology submitted to Consultant. Cost valuation submitted for incorporation into VO-2026-003.",
      securityHash: si1Hash,
      securityLevel: "RESTRICTED",
      projectId: awashProject.id,
      contractId: awashContract?.id,
    },
  });

  // SI #2: Bole Road Corridor Emergency Work Suspension
  const si2Hash = crypto
    .createHash("sha256")
    .update("SI-2026-INST-0002:Bole:WORK_SUSPENSION:480000:OF/TNT/CON/048")
    .digest("hex");

  const si2 = await prisma.siteInstruction.upsert({
    where: { instructionNo: "SI-2026-INST-0002" },
    update: {},
    create: {
      instructionNo: "SI-2026-INST-0002",
      formCode: "MODEL SI-01",
      docRef: "OF/TNT/CON/048",
      issueNo: "01 • 2026",
      title: "Urgent Suspension of Trenching at Station Km 2+450 due to Uncharted 15kV EEU Underground Power Cable",
      instructionType: "WORK_SUSPENSION",
      priority: "URGENT_IMMEDIATE",
      issuanceDate: new Date("2026-09-24T11:00:00Z"),
      issuanceDateEth: "መስከረም 14, 2019",
      complianceDeadline: new Date("2026-10-02T18:00:00Z"),
      statutoryConfirmation2Day: new Date("2026-09-26T17:00:00Z"),
      isOralConfirmation: true,
      locationChainage: "Km 2+430 - Km 2+470 Median Island Corridor",
      structureElement: "Stormwater Drainage Pipe Trenching & EEU Utility Corridor",
      drawingReferences: "Utility Relocation Master Plan UTL-EEU-04",
      instructionDetails:
        "All motorized excavation and backhoe operations between Station Km 2+430 and Km 2+470 are strictly suspended with immediate effect pursuant to FIDIC Clauses 3.3 and 8.8. Uncharted live 15kV Ethiopian Electric Utility (EEU) power conduit identified during manual trial trenching. Manual exploratory potholing with non-conductive hand tools only permitted under direct supervision of EEU safety officer and Contractor Safety Manager.",
      costImpactType: "POTENTIAL_ADDITIONAL_COST",
      estimatedCostImpact: 480000.0,
      timeImpactType: "CRITICAL_PATH_DELAY",
      estimatedDelayDays: 7,
      status: "IN_PROGRESS",
      linkedClaimRef: "CLM-2026-001",
      issuingEngineer: "Eng. Mulugeta Abebe (Consultant Resident Engineer)",
      supervisingFirm: "Transport Construction Design Enterprise (TCDE)",
      contractorRepresentative: "Eng. Tsegaye Berhe (TNT Site Agent)",
      qaQcInspector: "Eng. Mesfin Assefa (TNT Safety & QA Manager)",
      commercialQsReviewer: "W/ro Selamawit Desta (TNT Commercial QS)",
      acknowledgedAt: new Date("2026-09-24T12:30:00Z"),
      acknowledgmentRemarks:
        "Oral instruction confirmed in writing under Cl. 3.3. Idle equipment logs registered. Cl. 20.1 28-day notice of claim submitted.",
      securityHash: si2Hash,
      securityLevel: "RESTRICTED",
      projectId: boleProject.id,
      contractId: boleContract?.id,
    },
  });

  // SI #3: Defect Rectification at Km 14+100
  const si3Hash = crypto
    .createHash("sha256")
    .update("SI-2026-INST-0003:Awash:DEFECT_RECTIFICATION:0:OF/TNT/CON/048")
    .digest("hex");

  const si3 = await prisma.siteInstruction.upsert({
    where: { instructionNo: "SI-2026-INST-0003" },
    update: {},
    create: {
      instructionNo: "SI-2026-INST-0003",
      formCode: "MODEL SI-01",
      docRef: "OF/TNT/CON/048",
      issueNo: "01 • 2026",
      title: "Rectification of Concrete Honeycombing and Cold Joint Surface Blemish at Wingwall WW-1",
      instructionType: "DEFECT_RECTIFICATION",
      priority: "NORMAL",
      issuanceDate: new Date("2026-10-02T14:00:00Z"),
      issuanceDateEth: "መስከረም 22, 2019",
      complianceDeadline: new Date("2026-10-10T17:00:00Z"),
      statutoryConfirmation2Day: null,
      isOralConfirmation: false,
      locationChainage: "Km 14+120 / Bridge Abutment A Wingwall WW-1",
      structureElement: "C-30 Reinforced Concrete Retaining Wingwall",
      drawingReferences: "Structural Drawing STR-AB-02, EBCS-2 Concrete Standards",
      instructionDetails:
        "Following joint inspection of stripped formwork at Wingwall WW-1, localized honeycombing and minor cold joint honeycombing observed between Lift 1 and Lift 2. Contractor is instructed under FIDIC Clause 7.6 to: 1) Chisel out all loose, uncompacted aggregate down to sound concrete; 2) Saturate surface and apply approved non-shrink polymer-modified structural repair mortar (Sika MonoTop 612 or approved equivalent); 3) Perform moist curing for minimum 7 days prior to backfill.",
      costImpactType: "NO_COST_IMPACT",
      estimatedCostImpact: 0.0,
      timeImpactType: "NO_TIME_IMPACT",
      estimatedDelayDays: 0,
      status: "COMPLETED_INSPECTED",
      issuingEngineer: "Eng. Fikru Haile (Resident Engineer / Consultant)",
      supervisingFirm: "Associated Engineering Consultants (AEC)",
      contractorRepresentative: "Eng. Dawit Tadesse (TNT Project Manager)",
      qaQcInspector: "Eng. Yared Tesfaye (TNT Lead QA/QC Engineer)",
      commercialQsReviewer: "Ato Solomon Kebede (TNT Senior Commercial QS)",
      acknowledgedAt: new Date("2026-10-03T08:30:00Z"),
      acknowledgmentRemarks: "Contractor QA team initiated surface chipping. Sika repair mortar approved by Consultant.",
      completionNotes: "Chipping, slurry bonding coat, and non-shrink mortar applied. 7-day cube compressive test achieved 38.5 MPa. Joint re-inspection signed off by Consultant on Oct 07, 2026.",
      inspectedAt: new Date("2026-10-07T16:00:00Z"),
      inspectedBy: "Eng. Fikru Haile (Resident Engineer)",
      securityHash: si3Hash,
      securityLevel: "RESTRICTED",
      projectId: awashProject.id,
      contractId: awashContract?.id,
    },
  });

  console.log(`Seeded Site Instructions: ${si1.instructionNo}, ${si2.instructionNo}, ${si3.instructionNo}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
