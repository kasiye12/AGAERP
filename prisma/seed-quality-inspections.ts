import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Site Quality Control & Material Laboratory Inspections (Model QC-01)...");

  const projectA = await prisma.project.findFirst({
    where: { code: "MODJO-HW" },
  }) || (await prisma.project.findFirst())!;

  // 1. Concrete 28-day Cube Crushing Test (Bridge Pier)
  const qc1 = await prisma.qualityInspection.upsert({
    where: { inspectionNo: "QC-2026-0001" },
    update: {},
    create: {
      inspectionNo: "QC-2026-0001",
      formCode: "MODEL QC-01",
      docRef: "OF/TNT/QC/071",
      issueNo: "02 • 2026",
      inspectionType: "CONCRETE_CUBE",
      date: new Date("2026-09-28T00:00:00Z"),
      dateEth: "18/01/2017 ዓ.ም",
      inspector: "Tibebe Bekele (Senior QA/QC Materials Engineer)",
      result: "PASS",
      remarks: "28-day concrete cube compressive strength test exceeded target design standard. 3 sample cubes crushed at 33.2, 34.1, and 34.0 MPa (Mean = 33.8 MPa). Structural loading approved.",
      rfiNumber: "RFI-MODJO-0112",
      chainageLocation: "Km 18+240 (Awash River Bridge Crossing)",
      structureElement: "Pier P-03 Superstructure Cross Beam Concrete Casting",
      targetSpecification: "C-30 Concrete (fck >= 30.0 MPa @ 28d)",
      measuredValue: 33.8,
      slumpMm: 85,
      sampleAgeDays: 28,
      supervisingConsultant: "Core Consulting Engineers Plc",
      consultantEngineerName: "Eng. Petros Hailu (Resident Materials Engineer)",
      consultantApprovalDate: new Date("2026-09-28T14:30:00Z"),
      ncrIssued: false,
      qaQcManager: "Eng. Sisay G. (Chief Quality Assurance Directorate)",
      siteEngineer: "Eng. Michael T. (Structural Site Engineer)",
      projectId: projectA.id,
    },
  });

  // 2. Compaction Field Density Test (FDT) Sub-base Layer
  const qc2 = await prisma.qualityInspection.upsert({
    where: { inspectionNo: "QC-2026-0002" },
    update: {},
    create: {
      inspectionNo: "QC-2026-0002",
      formCode: "MODEL QC-02",
      docRef: "OF/TNT/QC/072",
      issueNo: "02 • 2026",
      inspectionType: "COMPACTION_TEST",
      date: new Date("2026-09-29T00:00:00Z"),
      dateEth: "19/01/2017 ዓ.ም",
      inspector: "Yosef Mengistu (Senior Soil Mechanics Technician)",
      result: "PASS",
      remarks: "Field dry density verified via Sand Cone replacement method (ASTM D1556). Mean relative compaction achieved 98.9% MDD exceeding 98% ERA specification. Approved for prime coat application.",
      rfiNumber: "RFI-MODJO-0115",
      chainageLocation: "Km 12+100 to Km 12+600 RHS",
      structureElement: "Sub-base Course Layer 2 (Crushed Aggregate Base)",
      targetSpecification: "Compaction >= 98.0% Maximum Dry Density (MDD)",
      measuredValue: 98.9,
      sampleAgeDays: 1,
      supervisingConsultant: "Core Consulting Engineers Plc",
      consultantEngineerName: "Eng. Getachew T. (Senior Highway Materials Inspector)",
      consultantApprovalDate: new Date("2026-09-29T16:00:00Z"),
      ncrIssued: false,
      qaQcManager: "Eng. Sisay G. (Chief Quality Assurance Directorate)",
      siteEngineer: "Eng. Biruk K. (Highway Section Engineer)",
      projectId: projectA.id,
    },
  });

  // 3. Asphalt Concrete Marshall Stability Test
  const qc3 = await prisma.qualityInspection.upsert({
    where: { inspectionNo: "QC-2026-0003" },
    update: {},
    create: {
      inspectionNo: "QC-2026-0003",
      formCode: "MODEL QC-03",
      docRef: "OF/TNT/QC/073",
      issueNo: "02 • 2026",
      inspectionType: "ASPHALT_MARSHALL",
      date: new Date("2026-09-30T00:00:00Z"),
      dateEth: "20/01/2017 ዓ.ም",
      inspector: "Yosef Mengistu (Senior Soil Mechanics Technician)",
      result: "PASS",
      remarks: "Marshall test specimens prepared at 155°C. Stability test achieved 11.4 kN (Spec: >= 9.0 kN), Flow value 3.2 mm (Spec: 2-4 mm), Voids in Mineral Aggregate (VMA) 14.8%. Complies with ERA Asphalt specifications.",
      rfiNumber: "RFI-MODJO-0118",
      chainageLocation: "Km 08+400 to Km 09+200 Full Width",
      structureElement: "Asphalt Concrete Wearing Course (AC 19 Binder & Surface)",
      targetSpecification: "Marshall Stability >= 9.0 kN, Flow 2.0 - 4.0 mm",
      measuredValue: 11.4,
      supervisingConsultant: "Core Consulting Engineers Plc",
      consultantEngineerName: "Eng. Petros Hailu (Resident Materials Engineer)",
      consultantApprovalDate: new Date("2026-09-30T17:15:00Z"),
      ncrIssued: false,
      qaQcManager: "Eng. Sisay G. (Chief Quality Assurance Directorate)",
      siteEngineer: "Eng. Biruk K. (Highway Section Engineer)",
      projectId: projectA.id,
    },
  });

  // 4. Failed Concrete Cube with Non-Conformance Report (NCR)
  const qc4 = await prisma.qualityInspection.upsert({
    where: { inspectionNo: "QC-2026-0004" },
    update: {},
    create: {
      inspectionNo: "QC-2026-0004",
      formCode: "MODEL QC-01",
      docRef: "OF/TNT/QC/071",
      issueNo: "02 • 2026",
      inspectionType: "CONCRETE_CUBE",
      date: new Date("2026-09-24T00:00:00Z"),
      dateEth: "14/01/2017 ዓ.ም",
      inspector: "Tibebe Bekele (Senior QA/QC Materials Engineer)",
      result: "FAIL",
      remarks: "28-day crushing test failed target design strength (Mean 21.2 MPa vs 25.0 MPa required). High slump of 140 mm indicates unauthorized site water addition to batching truck. Non-Conformance Report issued.",
      rfiNumber: "RFI-MODJO-0108",
      chainageLocation: "Km 15+850 LHS Drainage Structure",
      structureElement: "Pre-Cast Box Culvert Base Slab Concrete (2.0m x 2.0m)",
      targetSpecification: "C-25 Concrete (fck >= 25.0 MPa @ 28d)",
      measuredValue: 21.2,
      slumpMm: 140,
      sampleAgeDays: 28,
      supervisingConsultant: "Core Consulting Engineers Plc",
      consultantEngineerName: "Eng. Petros Hailu (Resident Materials Engineer)",
      ncrIssued: true,
      ncrNumber: "NCR-MODJO-004",
      ncrResolution: "Consultant instructed non-destructive rebound hammer & core extraction tests. Structure cleared with external reinforced concrete encasement collar at contractor expense.",
      qaQcManager: "Eng. Sisay G. (Chief Quality Assurance Directorate)",
      siteEngineer: "Eng. Michael T. (Structural Site Engineer)",
      projectId: projectA.id,
    },
  });

  console.log("Seeded Quality Inspections:", [qc1.inspectionNo, qc2.inspectionNo, qc3.inspectionNo, qc4.inspectionNo]);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
