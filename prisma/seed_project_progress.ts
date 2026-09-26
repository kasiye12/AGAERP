import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Project Progress & QA/QC Inspections...");

  const bole = await prisma.project.findFirst({ where: { code: "PRJ-ADDIS-15" } });
  const awash = await prisma.project.findFirst({ where: { code: "PRJ-AWASH-01" } });
  const corridor = await prisma.project.findFirst({ where: { code: "PRJ-CORRIDOR-09" } });

  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

  // 1. Bole Road Expansion Progress & QA
  if (bole) {
    const existingBoleReports = await prisma.progressReport.count({ where: { projectId: bole.id } });
    if (existingBoleReports === 0) {
      await prisma.progressReport.createMany({
        data: [
          {
            projectId: bole.id,
            reportType: "MONTHLY",
            reportDate: daysAgo(30),
            completionLevel: 38.5,
            activitiesDone: "Completed sub-base course stone placement from Chainage 0+000 to 2+100 (2.1 km). Curb stone installation in progress on both eastern and western medians. Asphalt plant test runs at Kality Yard successful.",
          },
          {
            projectId: bole.id,
            reportType: "WEEKLY",
            reportDate: daysAgo(14),
            completionLevel: 44.0,
            activitiesDone: "Commenced asphalt binder course casting (AC-20) from Chainage 0+400 to 1+200. Rebar fixing and concrete pouring for pedestrian box culvert cross-drains (Culvert C-2) complete.",
          },
          {
            projectId: bole.id,
            reportType: "DAILY",
            reportDate: daysAgo(2),
            completionLevel: 46.5,
            activitiesDone: "Paved 450 meters of bituminous wearing course with CAT AP1055 asphalt paver. Compacted with BOMAG tandem steel roller and pneumatic tire roller. Average laydown temperature 148°C. Core samples extracted for Marshall stability test.",
          },
        ],
      });
    }

    const existingBoleQA = await prisma.qualityInspection.count({ where: { projectId: bole.id } });
    if (existingBoleQA === 0) {
      await prisma.qualityInspection.createMany({
        data: [
          {
            projectId: bole.id,
            inspectionType: "ASPHALT_CORE",
            date: daysAgo(3),
            inspector: "Eng. Girma Tesfaye (ERA Consultant)",
            result: "PASS",
            remarks: "Cored 6 sample discs from Chainage 0+800. Binder course thickness 62mm (spec 60mm). Compaction density 98.4% of Marshall density. Air voids within 3.5-5.0% spec.",
          },
          {
            projectId: bole.id,
            inspectionType: "SOIL_COMPACTION",
            date: daysAgo(15),
            inspector: "W/ro Marta Hailu (Central Lab)",
            result: "PASS",
            remarks: "Subgrade layer nuclear density gauge test. In-situ dry density 2.12 g/cm³, achieving 96.5% MDD (Modified AASHTO T-180). Passed required 95% threshold.",
          },
          {
            projectId: bole.id,
            inspectionType: "CONCRETE_CUBE",
            date: daysAgo(10),
            inspector: "Eng. Tadesse Kebede (TNT QA Lead)",
            result: "PASS",
            remarks: "7-day compressive test for median barrier concrete (Class C-25). Average strength 21.4 MPa (exceeds 70% 7-day threshold). Slump tested at 85mm.",
          },
          {
            projectId: bole.id,
            inspectionType: "PRE_CONCRETE",
            date: daysAgo(18),
            inspector: "Eng. Girma Tesfaye (ERA Consultant)",
            result: "PASS",
            remarks: "Pre-pour inspection of Box Culvert BC-02 deck slab reinforcement. Verified 30mm cover blocks, chair ties, and formwork bracing.",
          },
        ],
      });
    }
  }

  // 2. Awash Bridge Construction QA
  if (awash) {
    const existingAwashQA = await prisma.qualityInspection.count({ where: { projectId: awash.id } });
    if (existingAwashQA <= 1) {
      await prisma.qualityInspection.createMany({
        data: [
          {
            projectId: awash.id,
            inspectionType: "CONCRETE_CUBE",
            date: daysAgo(5),
            inspector: "Eng. Tibebe B. (Consultant EEC)",
            result: "PASS",
            remarks: "Pier P-1 concrete cap beam 28-day cylinder tests. Compressive strength achieved 38.6 MPa against Class C-35/45 structural specification.",
          },
          {
            projectId: awash.id,
            inspectionType: "SOIL_COMPACTION",
            date: daysAgo(12),
            inspector: "Ato Kassa Mulugeta (Materials Tech)",
            result: "PASS",
            remarks: "South abutment approach embankment layer 4 compaction test. MDD 97.2% achieved with sheepsfoot roller compaction.",
          },
          {
            projectId: awash.id,
            inspectionType: "PRE_CONCRETE",
            date: daysAgo(8),
            inspector: "Eng. Tibebe B. (Consultant EEC)",
            result: "PASS",
            remarks: "Span 1 girder diaphragm reinforcement and post-tensioning duct alignment signed off by Resident Engineer.",
          },
          {
            projectId: awash.id,
            inspectionType: "MATERIAL_INSPECTION",
            date: daysAgo(20),
            inspector: "Ato Kassa Mulugeta (Materials Tech)",
            result: "PASS",
            remarks: "River gravel and basalt aggregate gradation analysis. Sieve curve fits within ASTM C33 envelope. Silt content below 1.2%.",
          },
        ],
      });
    }
  }

  // 3. Corridor QA
  if (corridor) {
    const existingCorridorQA = await prisma.qualityInspection.count({ where: { projectId: corridor.id } });
    if (existingCorridorQA === 0) {
      await prisma.qualityInspection.createMany({
        data: [
          {
            projectId: corridor.id,
            inspectionType: "CONCRETE_CUBE",
            date: daysAgo(7),
            inspector: "Eng. Dawit Alemayehu (City Infrastructure)",
            result: "PASS",
            remarks: "28-day break for bus depot rigid pavement slab. Compressive strength 34.2 MPa against C-30 requirement.",
          },
          {
            projectId: corridor.id,
            inspectionType: "PRE_CONCRETE",
            date: daysAgo(14),
            inspector: "Eng. Dawit Alemayehu (City Infrastructure)",
            result: "PASS",
            remarks: "Formwork alignment and dowel bar sleeve verification for expansion joints in terminal apron.",
          },
        ],
      });
    }
  }

  console.log("Seeding of Project Progress & QA/QC Inspections complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
