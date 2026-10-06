import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Phase 162: Site Daily Diary (Form OF-028)...");

  const projects = await prisma.project.findMany();
  const awash = projects.find((p) => p.code === "PRJ-AWASH-01") || projects[0];
  const bole = projects.find((p) => p.code === "PRJ-ADDIS-15") || projects[1] || projects[0];

  await prisma.siteDailyDiary.deleteMany({});

  // 1. Awash Bridge Construction - Day 1 (Normal Progress with QA Testing)
  await prisma.siteDailyDiary.create({
    data: {
      diaryNumber: "OF-028/TNT/2026/001",
      docRef: "OF/TNT/ENG/028",
      logDate: new Date("2026-10-04"),
      projectId: awash.id,
      weather: "CLEAR_SUNNY",
      siteCondition: "DRY",
      workHaltedRain: false,
      rainHoursLost: 0.0,
      temperatureCelsius: 31,
      shiftType: "DAY_SHIFT",
      workingHours: 8.5,
      totalManpower: 42,
      engineersCount: 3,
      foremenCount: 4,
      operatorsCount: 6,
      driversCount: 8,
      skilledTradesCount: 12,
      unskilledLaborCount: 9,
      manpowerLog: JSON.stringify([
        { trade: "Civil Project Engineers", count: 3, shift: "07:30 - 17:00" },
        { trade: "Site Foremen & Surveyors", count: 4, shift: "07:30 - 17:00" },
        { trade: "Heavy Machinery Operators", count: 6, shift: "07:30 - 17:00" },
        { trade: "Tipper & Mixer Drivers", count: 8, shift: "07:30 - 17:00" },
        { trade: "Carpenters & Steel Fixers", count: 12, shift: "07:30 - 17:00" },
        { trade: "Concrete & Earthwork Laborers", count: 9, shift: "07:30 - 17:00" },
      ]),
      totalEquipments: 9,
      activeEquipments: 7,
      standbyEquipments: 2,
      breakdownEquipments: 0,
      equipmentLog: JSON.stringify([
        { name: "Caterpillar 336D Excavator", plate: "3-A-10294", hoursWorked: 7.5, hoursStandby: 1.0, status: "ACTIVE" },
        { name: "Komatsu D85 Bulldozer", plate: "3-A-29184", hoursWorked: 8.0, hoursStandby: 0.5, status: "ACTIVE" },
        { name: "Sany 25T Rough Terrain Crane", plate: "3-A-99214", hoursWorked: 6.0, hoursStandby: 2.5, status: "ACTIVE" },
        { name: "Mercedes Actros Tipper 16m³ #1", plate: "3-ET-44910", hoursWorked: 7.0, hoursStandby: 1.5, status: "ACTIVE" },
        { name: "Mercedes Actros Tipper 16m³ #2", plate: "3-ET-44911", hoursWorked: 6.5, hoursStandby: 2.0, status: "ACTIVE" },
        { name: "Self-Loading Concrete Mixer 4m³", plate: "3-ET-88310", hoursWorked: 7.5, hoursStandby: 1.0, status: "ACTIVE" },
        { name: "Hamm 3411 Vibratory Roller", plate: "3-ET-19283", hoursWorked: 6.0, hoursStandby: 2.5, status: "ACTIVE" },
        { name: "Atlas Copco Compressor 400CFM", plate: "GEN-01", hoursWorked: 0.0, hoursStandby: 8.5, status: "STANDBY" },
        { name: "Caterpillar 140K Grader", plate: "3-ET-77192", hoursWorked: 0.0, hoursStandby: 8.5, status: "STANDBY" },
      ]),
      materialsLog: JSON.stringify([
        { name: "OPC 42.5N Bulk Cement", unit: "Tons", qtyUsed: 28.5, voucherRef: "SIV-2026-0812" },
        { name: "High-Yield Deformed Rebar Ø20mm", unit: "Tons", qtyUsed: 8.4, voucherRef: "SIV-2026-0815" },
        { name: "Crushed Aggregate 02 (10-20mm)", unit: "m³", qtyUsed: 44.0, voucherRef: "OF-033/0912" },
        { name: "River Sand (Fine Aggregate)", unit: "m³", qtyUsed: 22.0, voucherRef: "OF-033/0913" },
        { name: "Diesel Fuel (Total)", unit: "Liters", qtyUsed: 420.0, voucherRef: "FLT-F-1102" },
      ]),
      chainageLocation: "Abutment A & Pier P-01 (Awash River Left Bank)",
      activitiesDone:
        "Completed blinding concrete (C-15, 100mm thickness) for Pier P-01 foundation pit. Continued fabrication and tying of bottom rebar cage for Abutment A footings with Ø20mm and Ø16mm high-tensile steel. Completed 120m³ earthwork backfilling behind retaining wall wing.",
      boqOutputLog: JSON.stringify([
        { boqItem: "3.02", description: "Lean Blinding Concrete C-15", outputQty: 18.5, unit: "m³" },
        { boqItem: "3.05", description: "High-Tensile Reinforcement Ø20mm", outputQty: 8.4, unit: "Tons" },
        { boqItem: "2.04", description: "Selected Material Trench Backfill", outputQty: 120.0, unit: "m³" },
      ]),
      safetyIncidents: "Morning Toolbox Talk conducted on working near deep excavation pits. Zero HSE incidents.",
      qaTestsConducted:
        "Slump test taken at 11:15 AM (Slump = 95mm within ±25mm tolerance). Six (6) 150x150mm concrete cubes cast for 7-day and 28-day compressive crushing tests.",
      instructionsReceived:
        "Consultant Resident Engineer inspected rebar lap splices on Pier P-01 and authorized formwork closing for tomorrow's structural pour.",
      siteVisitors: "ERA Regional Directorate Inspection Team & Materials Senior Engineer (14:00 - 15:30)",
      preparedBy: "Eng. Tariku Moges (Site Resident Engineer)",
      preparedDate: new Date("2026-10-04T17:30:00"),
      consultantRepresentative: "Eng. Woldeab Tesfaye (ERA Consultant RE)",
      consultantApprovalStatus: "VERIFIED",
      consultantComments: "Workmanship verified in compliance with ERA Standard Technical Specifications Div 5000.",
      consultantSignedDate: new Date("2026-10-04T18:00:00"),
      digitalSealHash: "SHA256:7B8F91A23D4E5C6B7A890F1E2D3C4B5A6F7E8D9C0B1A2",
      status: "APPROVED",
    },
  });

  // 2. Awash Bridge Construction - Day 2 (Inclement Weather / Rain Delay Claim Document)
  await prisma.siteDailyDiary.create({
    data: {
      diaryNumber: "OF-028/TNT/2026/002",
      docRef: "OF/TNT/ENG/028",
      logDate: new Date("2026-10-05"),
      projectId: awash.id,
      weather: "HEAVY_DOWNPOUR",
      siteCondition: "MUDDY_SLIPPERY",
      workHaltedRain: true,
      rainHoursLost: 3.5,
      temperatureCelsius: 22,
      shiftType: "DAY_SHIFT",
      workingHours: 5.0,
      totalManpower: 38,
      engineersCount: 3,
      foremenCount: 3,
      operatorsCount: 5,
      driversCount: 6,
      skilledTradesCount: 11,
      unskilledLaborCount: 10,
      totalEquipments: 9,
      activeEquipments: 4,
      standbyEquipments: 5,
      breakdownEquipments: 0,
      equipmentLog: JSON.stringify([
        { name: "Caterpillar 336D Excavator", plate: "3-A-10294", hoursWorked: 3.5, hoursStandby: 4.5, status: "STANDBY" },
        { name: "Komatsu D85 Bulldozer", plate: "3-A-29184", hoursWorked: 3.0, hoursStandby: 5.0, status: "STANDBY" },
        { name: "Sany 25T Rough Terrain Crane", plate: "3-A-99214", hoursWorked: 4.0, hoursStandby: 4.0, status: "STANDBY" },
        { name: "Mercedes Actros Tipper 16m³ #1", plate: "3-ET-44910", hoursWorked: 3.5, hoursStandby: 4.5, status: "STANDBY" },
      ]),
      materialsLog: JSON.stringify([
        { name: "High-Yield Deformed Rebar Ø16mm", unit: "Tons", qtyUsed: 3.2, voucherRef: "SIV-2026-0819" },
        { name: "Diesel Fuel", unit: "Liters", qtyUsed: 180.0, voucherRef: "FLT-F-1105" },
      ]),
      chainageLocation: "Pier P-01 Footing & Workshop Fabrication Yard",
      activitiesDone:
        "Morning steel fixing and formwork shuttering on Pier P-01 foundation until 12:30 PM. At 13:00 PM, sudden heavy tropical rainstorm flooded access ramp to riverbed and rendered soil slippery. Earthmoving and heavy hauling halted by Joint Decision for safety.",
      boqOutputLog: JSON.stringify([
        { boqItem: "3.05", description: "Formwork & Shuttering Fabrication", outputQty: 42.0, unit: "m²" },
        { boqItem: "3.04", description: "Rebar Steel Fixing Ø16mm", outputQty: 3.2, unit: "Tons" },
      ]),
      safetyIncidents: "Heavy rainfall alert; pump sump activated to evacuate water from Pier P-01 foundation pit. No accidents.",
      qaTestsConducted: "Pre-pour inspection completed for morning section.",
      instructionsReceived:
        "Consultant issued Joint Weather Interruption Record confirming 3.5 hours site stoppage eligible under FIDIC Clause 8.4 Extension of Time records.",
      siteVisitors: "Local Water Resource Bureau liaison officer",
      preparedBy: "Eng. Tariku Moges (Site Resident Engineer)",
      preparedDate: new Date("2026-10-05T17:15:00"),
      consultantRepresentative: "Eng. Woldeab Tesfaye (ERA Consultant RE)",
      consultantApprovalStatus: "VERIFIED",
      consultantComments: "Rain interruption of 3.5 working hours verified. Sump pumps functioning properly.",
      consultantSignedDate: new Date("2026-10-05T17:45:00"),
      digitalSealHash: "SHA256:4C9E10B34F5A6D7E8F9A0B1C2D3E4F5A6B7C8D9E0F1A2",
      status: "APPROVED",
    },
  });

  // 3. Bole Road Expansion - Day 1 (Asphalt Paving Operations)
  await prisma.siteDailyDiary.create({
    data: {
      diaryNumber: "OF-028/TNT/2026/003",
      docRef: "OF/TNT/ENG/028",
      logDate: new Date("2026-10-05"),
      projectId: bole.id,
      weather: "CLEAR_SUNNY",
      siteCondition: "DRY",
      workHaltedRain: false,
      rainHoursLost: 0.0,
      temperatureCelsius: 24,
      shiftType: "DAY_SHIFT",
      workingHours: 9.0,
      totalManpower: 56,
      engineersCount: 4,
      foremenCount: 5,
      operatorsCount: 8,
      driversCount: 14,
      skilledTradesCount: 15,
      unskilledLaborCount: 10,
      totalEquipments: 12,
      activeEquipments: 11,
      standbyEquipments: 1,
      breakdownEquipments: 0,
      equipmentLog: JSON.stringify([
        { name: "Vögele Super 1800-3 Asphalt Paver", plate: "3-A-88192", hoursWorked: 8.5, hoursStandby: 0.5, status: "ACTIVE" },
        { name: "Hamm HD 90 Tandem Steel Roller", plate: "3-A-77182", hoursWorked: 8.5, hoursStandby: 0.5, status: "ACTIVE" },
        { name: "Hamm GRW 280 Pneumatic Tyre Roller (PTR)", plate: "3-A-33291", hoursWorked: 8.0, hoursStandby: 1.0, status: "ACTIVE" },
        { name: "Bitumen Distributor Truck 6000L", plate: "3-ET-91823", hoursWorked: 5.0, hoursStandby: 4.0, status: "ACTIVE" },
        { name: "Volvo FMX 400 Tipper Fleet (6 Units)", plate: "CONVOY-01", hoursWorked: 8.5, hoursStandby: 0.5, status: "ACTIVE" },
        { name: "Caterpillar 140K Motor Grader", plate: "3-ET-19827", hoursWorked: 7.0, hoursStandby: 2.0, status: "ACTIVE" },
      ]),
      materialsLog: JSON.stringify([
        { name: "Hot Mix Asphalt (AC-20 Wearing Course)", unit: "Tons", qtyUsed: 540.0, voucherRef: "OF-033/BOLE-104" },
        { name: "MC-30 Cutback Bitumen (Prime Coat)", unit: "Liters", qtyUsed: 1800.0, voucherRef: "SIV-2026-0820" },
        { name: "Diesel Fuel (Equipment Fleet)", unit: "Liters", qtyUsed: 680.0, voucherRef: "FLT-F-1108" },
      ]),
      chainageLocation: "Sta. 0+450 to Sta. 1+100 (Right Carriageway)",
      activitiesDone:
        "Tack coat application with rapid-curing emulsion followed by laying and compacting 50mm Asphalt Concrete Wearing Course (AC-20) from Sta. 0+450 to Sta. 1+100 (650 linear meters, 7.5m width). Breakdown rolling by HD90 steel roller and finish rolling by PTR.",
      boqOutputLog: JSON.stringify([
        { boqItem: "4.08", description: "Asphalt Concrete Wearing Course 50mm", outputQty: 4875.0, unit: "m²" },
        { boqItem: "4.05", description: "Bituminous Prime Coat MC-30", outputQty: 4875.0, unit: "m²" },
      ]),
      safetyIncidents: "Traffic management plan executed; road detour signage and flagmen positioned at both ends. Zero incidents.",
      qaTestsConducted:
        "Asphalt mix temperature measured at paver hopper (155°C - 162°C, compliant). Core cutting and nuclear density gauge testing conducted at 5 stations; field compaction achieved 98.4% of Marshall density.",
      instructionsReceived:
        "Addis Ababa City Roads Authority (AACRA) Supervising Engineer verified straightedge surface smoothness and riding quality index.",
      siteVisitors: "AACRA Corridor Project Management Unit Lead & Traffic Police Inspector",
      preparedBy: "Eng. Abebe Kebede (Lead Project Manager)",
      preparedDate: new Date("2026-10-05T18:00:00"),
      consultantRepresentative: "Eng. Daniel Mesfin (AACRA Resident Engineer)",
      consultantApprovalStatus: "VERIFIED",
      consultantComments: "Asphalt paving accepted. Surface tolerance compliant with AACRA standards.",
      consultantSignedDate: new Date("2026-10-05T18:30:00"),
      digitalSealHash: "SHA256:9A0B1C2D3E4F5A6B7C8D9E0F1A2B3C4D5E6F7A8B9C0D1",
      status: "APPROVED",
    },
  });

  console.log("✅ Seed completed for Phase 162: Site Daily Diary!");
}

main()
  .catch((e) => {
    console.error("Error seeding site daily diary:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
