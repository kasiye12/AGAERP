import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Joint Site Measurement Sheets (Model MS-01)...");

  const projects = await prisma.project.findMany();
  if (projects.length === 0) {
    console.log("No projects found to link measurement sheets.");
    return;
  }

  const proj1 = projects[0];
  const proj2 = projects.length > 1 ? projects[1] : projects[0];

  const subContractors = await prisma.subContractor.findMany();
  const sub1 = subContractors.length > 0 ? subContractors[0] : null;
  const sub2 = subContractors.length > 1 ? subContractors[1] : null;

  // Clear existing measurement sheets if any
  await prisma.measurementTakeOffItem.deleteMany({});
  await prisma.siteMeasurementSheet.deleteMany({});

  // 1. Earthworks Cut to Spoil (Item 2.01(b))
  await prisma.siteMeasurementSheet.create({
    data: {
      sheetNo: "MS-2026-0001",
      formCode: "MODEL MS-01",
      docRef: "OF/TNT/CON/035",
      issueNo: "02 • 2026",
      projectId: proj1.id,
      subcontractorId: sub1 ? sub1.id : null,
      date: new Date("2026-09-18"),
      dateEth: "መስከረም 8, 2018",
      chainageStation: "Km 14+250 - Km 14+750",
      structureElement: "Roadbed Bulk Cut & Excavation to Spoil within 5km freehaul",
      boqItemRef: "Item 2.01(b)",
      itemDescription: "Roadway excavation in common material including loading, hauling within 5km freehaul, dumping and trimming slopes as per specification section 2100.",
      unitOfMeasure: "m³",
      contractRate: 245.0,
      totalMeasuredQuantity: 3420.5,
      totalValuationEtb: 838022.5,
      status: "CONSULTANT_APPROVED",
      ipcRef: "IPC-008",
      contractorQuantitySurveyor: "Eng. Dawit Tadesse (Lead Site QS)",
      consultantEngineerName: "Eng. Fikru Haile",
      consultantFirm: "Associated Engineering Consultants (AEC)",
      subcontractorRepresentative: sub1 ? `${sub1.name} Site Rep` : "Direct TNT Force Account",
      projectManager: "Eng. Girma Mengistu (TNT PM)",
      remarks: "Jointly measured with consultant resident QS; cross-sections verified against total station survey coordinates.",
      items: {
        create: [
          {
            locationStation: "Station Km 14+250 - Km 14+350",
            description: "Deep cut through hillside section (Average area 38.4 m² x 100m)",
            numberOfUnits: 1.0,
            lengthM: 100.0,
            widthM: 16.0,
            heightDepthM: 2.4,
            deductionQuantity: 0.0,
            computedQuantity: 960.0,
            unit: "m³",
            remarks: "Profile cut to designed slope 1:1.5",
          },
          {
            locationStation: "Station Km 14+350 - Km 14+500",
            description: "Intermediate cut through undulating terrain",
            numberOfUnits: 1.0,
            lengthM: 150.0,
            widthM: 15.5,
            heightDepthM: 1.8,
            deductionQuantity: 0.0,
            computedQuantity: 1255.5,
            unit: "m³",
            remarks: "Verified with electronic levelling rod",
          },
          {
            locationStation: "Station Km 14+500 - Km 14+750",
            description: "Roadbed transition widening and ditch bench excavation",
            numberOfUnits: 1.0,
            lengthM: 250.0,
            widthM: 14.0,
            heightDepthM: 0.95,
            deductionQuantity: 125.0,
            computedQuantity: 1205.0,
            unit: "m³",
            remarks: "Less 125 m³ rocky outcropping paid under hard rock item",
          },
        ],
      },
    },
  });

  // 2. Crushed Aggregate Sub-base Course (Item 3.03)
  await prisma.siteMeasurementSheet.create({
    data: {
      sheetNo: "MS-2026-0002",
      formCode: "MODEL MS-01",
      docRef: "OF/TNT/CON/035",
      issueNo: "02 • 2026",
      projectId: proj1.id,
      subcontractorId: sub1 ? sub1.id : null,
      date: new Date("2026-09-24"),
      dateEth: "መስከረም 14, 2018",
      chainageStation: "Km 21+400 - Km 21+900 (Dual Carriageway NB)",
      structureElement: "Granular Sub-base Class 1 Spreading & Mechanical Compaction",
      boqItemRef: "Item 3.03",
      itemDescription: "Providing, spreading, watering and compacting approved crushed natural gravel sub-base material to 95% Modified AASHTO T-180 density.",
      unitOfMeasure: "m³",
      contractRate: 680.0,
      totalMeasuredQuantity: 840.0,
      totalValuationEtb: 571200.0,
      status: "CONSULTANT_APPROVED",
      ipcRef: null,
      contractorQuantitySurveyor: "Eng. Alula Solomon",
      consultantEngineerName: "Eng. Zenebe Mekonnen",
      consultantFirm: "Ethiopian Roads Authority (ERA) Supervising Unit",
      subcontractorRepresentative: sub1 ? `${sub1.name} Technical Rep` : null,
      projectManager: "Eng. Girma Mengistu (TNT PM)",
      remarks: "Field density test passed 98.9% MDD under QC-2026-0002 before joint measurement sign-off.",
      items: {
        create: [
          {
            locationStation: "Km 21+400 - Km 21+650 (Left Lane)",
            description: "Sub-base spreading 150mm nominal compacted thickness",
            numberOfUnits: 1.0,
            lengthM: 250.0,
            widthM: 5.6,
            heightDepthM: 0.15,
            deductionQuantity: 0.0,
            computedQuantity: 210.0,
            unit: "m³",
          },
          {
            locationStation: "Km 21+400 - Km 21+650 (Right Lane)",
            description: "Sub-base spreading 150mm nominal compacted thickness",
            numberOfUnits: 1.0,
            lengthM: 250.0,
            widthM: 5.6,
            heightDepthM: 0.15,
            deductionQuantity: 0.0,
            computedQuantity: 210.0,
            unit: "m³",
          },
          {
            locationStation: "Km 21+650 - Km 21+900 (Left Lane)",
            description: "Sub-base spreading 150mm nominal compacted thickness",
            numberOfUnits: 1.0,
            lengthM: 250.0,
            widthM: 5.6,
            heightDepthM: 0.15,
            deductionQuantity: 0.0,
            computedQuantity: 210.0,
            unit: "m³",
          },
          {
            locationStation: "Km 21+650 - Km 21+900 (Right Lane)",
            description: "Sub-base spreading 150mm nominal compacted thickness",
            numberOfUnits: 1.0,
            lengthM: 250.0,
            widthM: 5.6,
            heightDepthM: 0.15,
            deductionQuantity: 0.0,
            computedQuantity: 210.0,
            unit: "m³",
          },
        ],
      },
    },
  });

  // 3. Structural Concrete Casting C-30 for Bridge Pier Stem (Item 5.02)
  await prisma.siteMeasurementSheet.create({
    data: {
      sheetNo: "MS-2026-0003",
      formCode: "MODEL MS-01",
      docRef: "OF/TNT/CON/035",
      issueNo: "02 • 2026",
      projectId: proj2.id,
      subcontractorId: sub2 ? sub2.id : null,
      date: new Date("2026-10-02"),
      dateEth: "መስከረም 22, 2018",
      chainageStation: "Bridge #3 over Awash Tributary (Pier P-2 & Abutment A-1)",
      structureElement: "Reinforced Concrete Grade C-30/20 in Substructure & Pier Shafts",
      boqItemRef: "Item 5.02(a)",
      itemDescription: "Cast-in-situ concrete class C-30 (characteristic strength 30 MPa at 28 days) in bridge pier stems, column bents, and wingwalls.",
      unitOfMeasure: "m³",
      contractRate: 14850.0,
      totalMeasuredQuantity: 186.4,
      totalValuationEtb: 2768040.0,
      status: "JOINT_VERIFICATION",
      ipcRef: null,
      contractorQuantitySurveyor: "Eng. Dawit Tadesse",
      consultantEngineerName: "Eng. Berhanu Wolde",
      consultantFirm: "CORE Consulting Engineers",
      subcontractorRepresentative: sub2 ? `${sub2.name} Site PM` : "Direct Force Account",
      projectManager: "Eng. Girma Mengistu (TNT PM)",
      remarks: "28-day cube strength tests currently in water curing tank; joint dimensions signed pending 28d crushing certificate.",
      items: {
        create: [
          {
            locationStation: "Pier Column Shaft P-2 (Twin Circular)",
            description: "Circular concrete columns 1.20m diameter x 8.5m height",
            numberOfUnits: 2.0,
            lengthM: 1.13, // Area = pi * r^2 = 1.13 m2
            widthM: 1.0,
            heightDepthM: 8.5,
            deductionQuantity: 0.0,
            computedQuantity: 19.21,
            unit: "m³",
            remarks: "Volume calculated per circular column cross-section",
          },
          {
            locationStation: "Pier Cap Beam P-2",
            description: "Cantilever pier crosshead beam 14.5m x 1.8m x 1.6m",
            numberOfUnits: 1.0,
            lengthM: 14.5,
            widthM: 1.8,
            heightDepthM: 1.6,
            deductionQuantity: 0.0,
            computedQuantity: 41.76,
            unit: "m³",
          },
          {
            locationStation: "Abutment A-1 Stem Wall",
            description: "Main breast wall 16.0m length x 1.2m thickness x 5.8m height",
            numberOfUnits: 1.0,
            lengthM: 16.0,
            widthM: 1.2,
            heightDepthM: 5.8,
            deductionQuantity: 0.0,
            computedQuantity: 111.36,
            unit: "m³",
          },
          {
            locationStation: "Wingwalls W-1 & W-2",
            description: "Trapezoidal wingwall return retaining walls",
            numberOfUnits: 2.0,
            lengthM: 4.5,
            widthM: 0.7,
            heightDepthM: 2.5,
            deductionQuantity: 1.67,
            computedQuantity: 14.07,
            unit: "m³",
            remarks: "Less 1.67 m³ weep hole and expansion joint blockouts",
          },
        ],
      },
    },
  });

  // 4. Asphalt Concrete Wearing Course AC-19 (Item 4.05)
  await prisma.siteMeasurementSheet.create({
    data: {
      sheetNo: "MS-2026-0004",
      formCode: "MODEL MS-01",
      docRef: "OF/TNT/CON/035",
      issueNo: "02 • 2026",
      projectId: proj1.id,
      subcontractorId: sub1 ? sub1.id : null,
      date: new Date("2026-10-05"),
      dateEth: "መስከረም 25, 2018",
      chainageStation: "Km 0+850 - Km 1+450 (Main Boulevard Right Wing)",
      structureElement: "Asphaltic Concrete Surfacing AC-19 (50mm compacted thickness)",
      boqItemRef: "Item 4.05",
      itemDescription: "Manufacturing, haulage, mechanical spreading and compaction of dense bituminous concrete wearing course with 60/70 penetration grade bitumen.",
      unitOfMeasure: "ton",
      contractRate: 3950.0,
      totalMeasuredQuantity: 535.5,
      totalValuationEtb: 2115225.0,
      status: "INCORPORATED_IN_IPC",
      ipcRef: "IPC-009",
      contractorQuantitySurveyor: "Eng. Alula Solomon",
      consultantEngineerName: "Eng. Samuel Getachew",
      consultantFirm: "Addis Ababa City Roads Authority (AACRA) Supervising Unit",
      subcontractorRepresentative: sub1 ? `${sub1.name} Operations Rep` : null,
      projectManager: "Eng. Girma Mengistu (TNT PM)",
      remarks: "Weighbridge delivery tickets verified with core thickness samples (average 52mm > 50mm specified). Incorporated in certified IPC-009.",
      items: {
        create: [
          {
            locationStation: "Station Km 0+850 - Km 1+150",
            description: "Wearing course spreading (300m x 7.5m @ 50mm, density 2.38 t/m3)",
            numberOfUnits: 1.0,
            lengthM: 300.0,
            widthM: 7.5,
            heightDepthM: 0.05,
            deductionQuantity: 0.0,
            computedQuantity: 267.75,
            unit: "ton",
            remarks: "112.5 m3 x 2.38 Marshall density = 267.75 tons",
          },
          {
            locationStation: "Station Km 1+150 - Km 1+450",
            description: "Wearing course spreading (300m x 7.5m @ 50mm, density 2.38 t/m3)",
            numberOfUnits: 1.0,
            lengthM: 300.0,
            widthM: 7.5,
            heightDepthM: 0.05,
            deductionQuantity: 0.0,
            computedQuantity: 267.75,
            unit: "ton",
            remarks: "Weighbridge trip slips #1104 to #1128 reconciled",
          },
        ],
      },
    },
  });

  console.log("Successfully seeded 4 canonical Joint Site Measurement Sheets!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
