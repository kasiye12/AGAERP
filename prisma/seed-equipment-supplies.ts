import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Stores, Equipment Spare Parts (MR-EQ), Fuels, Lubricants & Balances...");

  // 1. Central Stores
  const storeKality = await prisma.store.upsert({
    where: { name: "Kality Central Logistics Depot Store" },
    update: { location: "Kality Yard - Addis Ababa" },
    create: {
      name: "Kality Central Logistics Depot Store",
      location: "Kality Yard - Addis Ababa",
    },
  });

  const storeAkaki = await prisma.store.upsert({
    where: { name: "Akaki Heavy Plant Spare Parts Warehouse" },
    update: { location: "Akaki Heavy Equipment Workshop" },
    create: {
      name: "Akaki Heavy Plant Spare Parts Warehouse",
      location: "Akaki Heavy Equipment Workshop",
    },
  });

  const storeAwash = await prisma.store.upsert({
    where: { name: "Awash Bridge Project Site Store" },
    update: { location: "Awash River Gorge Construction Site" },
    create: {
      name: "Awash Bridge Project Site Store",
      location: "Awash River Gorge Construction Site",
    },
  });

  console.log("Created/Updated Stores:", [storeKality.name, storeAkaki.name, storeAwash.name]);

  // 2. Material Items (including same-name items for different vehicles, MR-EQ, Fuel, Tires, Radiator Caps)
  const itemsData = [
    // Civil Materials
    {
      code: "MAT-CEM-01",
      name: "Dangote Portland Cement",
      category: "Construction",
      uom: "Quintal",
      unitCost: 950.0,
      partNumber: null,
      compatibleModels: "General Civil Structural Works",
      stockQty: 850,
      reorder: 150,
    },
    {
      code: "MAT-REB-12",
      name: "12mm Ribbed Rebar",
      category: "Construction",
      uom: "Piece",
      unitCost: 1250.0,
      partNumber: null,
      compatibleModels: "Reinforced Concrete Structures",
      stockQty: 420,
      reorder: 80,
    },

    // Fuel & Lubricants (Gas Oil balance!)
    {
      code: "MAT-FUEL-DIESEL",
      name: "Gas Oil / Diesel Fuel (0.05% S)",
      category: "Fuel & Lubricants",
      uom: "Liters",
      unitCost: 76.8,
      partNumber: "G-OIL-EPSE-01",
      compatibleModels: "All Heavy Machinery, Dump Trucks & Field Generators",
      stockQty: 24500,
      reorder: 5000,
    },
    {
      code: "MAT-LUB-15W40",
      name: "15W-40 Heavy Duty Diesel Engine Oil",
      category: "Fuel & Lubricants",
      uom: "Liters",
      unitCost: 420.0,
      partNumber: "LUB-15W40-PREM",
      compatibleModels: "Caterpillar, Komatsu & Sinotruk Diesel Engines",
      stockQty: 1800,
      reorder: 400,
    },
    {
      code: "MAT-LUB-HYD46",
      name: "ISO VG 46 Anti-Wear Hydraulic Oil",
      category: "Fuel & Lubricants",
      uom: "Liters",
      unitCost: 390.0,
      partNumber: "LUB-HYD46-PREM",
      compatibleModels: "Hydraulic Excavators, Wheel Loaders & Dozers",
      stockQty: 2400,
      reorder: 500,
    },
    {
      code: "MAT-LUB-85W140",
      name: "85W-140 Heavy Gear & Axle Oil",
      category: "Fuel & Lubricants",
      uom: "Liters",
      unitCost: 460.0,
      partNumber: "LUB-GEAR85W-PREM",
      compatibleModels: "Heavy Differential Axles, Transmissions & Final Drives",
      stockQty: 950,
      reorder: 200,
    },

    // MR-EQ: Same Name Items for Different Vehicles - Engine Oil Filters
    {
      code: "EQ-FLT-CAT320",
      name: "Engine Oil Filter",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 1850.0,
      partNumber: "1R-0716",
      compatibleModels: "Caterpillar 320D / 325D / 330D Excavators",
      stockQty: 48,
      reorder: 10,
    },
    {
      code: "EQ-FLT-KOM200",
      name: "Engine Oil Filter",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 1650.0,
      partNumber: "6732-71-6112",
      compatibleModels: "Komatsu PC200-8 / D155A Bulldozer",
      stockQty: 36,
      reorder: 8,
    },
    {
      code: "EQ-FLT-HOWO37",
      name: "Engine Oil Filter",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 1250.0,
      partNumber: "VG1540080110",
      compatibleModels: "Sinotruk HOWO 371 Dump Truck / Concrete Mixer",
      stockQty: 65,
      reorder: 15,
    },

    // MR-EQ: Fuel Water Separators
    {
      code: "EQ-SEP-CAT320",
      name: "Fuel Water Separator Filter",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 2450.0,
      partNumber: "326-1644",
      compatibleModels: "Caterpillar 320D / 950H Wheel Loader",
      stockQty: 32,
      reorder: 8,
    },
    {
      code: "EQ-SEP-KOM200",
      name: "Fuel Water Separator Filter",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 2100.0,
      partNumber: "600-319-3550",
      compatibleModels: "Komatsu PC200-8 / PC300 Excavator",
      stockQty: 28,
      reorder: 6,
    },
    {
      code: "EQ-SEP-HOWO37",
      name: "Fuel Water Separator Filter",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 1950.0,
      partNumber: "WG9725550002",
      compatibleModels: "Sinotruk HOWO 371 Tipper Truck",
      stockQty: 45,
      reorder: 10,
    },

    // MR-EQ: Radiator Pressure Caps (Items Balance Issue!)
    {
      code: "EQ-CAP-KOM090",
      name: "Radiator Pressure Cap (0.9 Bar)",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 450.0,
      partNumber: "RC-09-KOM",
      compatibleModels: "Komatsu PC200 / Toyota Hilux (0.9 Bar Spec)",
      stockQty: 22,
      reorder: 6,
    },
    {
      code: "EQ-CAP-CAT110",
      name: "Radiator Pressure Cap (1.1 Bar Heavy Duty)",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 680.0,
      partNumber: "RC-11-CAT",
      compatibleModels: "Caterpillar 320D / HOWO 371 Heavy Engines (1.1 Bar)",
      stockQty: 35,
      reorder: 8,
    },

    // MR-EQ: Heavy Tires (Items Balance Issue!)
    {
      code: "EQ-TIR-HOWO12",
      name: "Heavy Duty Radial Tire (12.00R20)",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 38500.0,
      partNumber: "TIRE-12R20-18PR",
      compatibleModels: "Sinotruk HOWO 371 Dump Truck / Heavy Tipper (18-Ply)",
      stockQty: 38,
      reorder: 10,
    },
    {
      code: "EQ-TIR-CAT140",
      name: "Motor Grader Tire (14.00-24)",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 62000.0,
      partNumber: "TIRE-14R24-16PR",
      compatibleModels: "Caterpillar 140K / Komatsu GD655 Motor Grader",
      stockQty: 14,
      reorder: 4,
    },
    {
      code: "EQ-TIR-CAT950",
      name: "Earthmover Loader Tire (23.5-25)",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 84000.0,
      partNumber: "TIRE-235R25-E3",
      compatibleModels: "Caterpillar 950H / Komatsu WA380 Wheel Loader",
      stockQty: 8,
      reorder: 2,
    },
    {
      code: "EQ-TIR-TOY265",
      name: "All-Terrain Vehicle Tire (265/65R17)",
      category: "MR-EQ",
      uom: "Pcs",
      unitCost: 18500.0,
      partNumber: "TIRE-265-AT-TOY",
      compatibleModels: "Toyota Land Cruiser / Hilux Double Cabin Field Utility",
      stockQty: 26,
      reorder: 6,
    },
  ];

  for (const item of itemsData) {
    const mat = await prisma.materialItem.upsert({
      where: { code: item.code },
      update: {
        name: item.name,
        category: item.category,
        uom: item.uom,
        unitCost: item.unitCost,
        partNumber: item.partNumber,
        compatibleModels: item.compatibleModels,
      },
      create: {
        code: item.code,
        name: item.name,
        category: item.category,
        uom: item.uom,
        unitCost: item.unitCost,
        partNumber: item.partNumber,
        compatibleModels: item.compatibleModels,
      },
    });

    // Seed inventory in central depot
    await prisma.inventory.upsert({
      where: {
        materialId_storeId: {
          materialId: mat.id,
          storeId: storeKality.id,
        },
      },
      update: {
        quantityOnHand: item.stockQty,
        reorderLevel: item.reorder,
      },
      create: {
        materialId: mat.id,
        storeId: storeKality.id,
        quantityOnHand: item.stockQty,
        reorderLevel: item.reorder,
      },
    });
  }

  console.log(`Successfully seeded ${itemsData.length} materials with inventory balances!`);

  // 3. Ensure sample Commercial Rental and Time Tracking record exists on an equipment deployment
  const excavator = await prisma.equipment.findFirst({
    where: { name: { contains: "Excavator" } },
  });
  const project = await prisma.project.findFirst();

  if (excavator && project) {
    const existingDep = await prisma.equipmentDeployment.findFirst({
      where: { equipmentId: excavator.id },
    });

    if (existingDep) {
      await prisma.equipmentDeployment.update({
        where: { id: existingDep.id },
        data: {
          rentalRate: 3500.0,
          meterReading: 3450.0,
          customerName: "Oromia Roads & Transport Construction Enterprise",
          customerTin: "0038918231",
          licenseNumber: "OR/MOT/2016/9941",
          agreementDate: new Date("2024-03-01"),
          agreementCost: 840000.0,
          dailyRate: 28000.0,
          hourlyRate: 3500.0,
          durationDays: 30,
          vatPercent: 15.0,
          whtPercent: 2.0,
          operatorName: "Tsegaye Woldemariam (Grade 5 Master Plant Operator)",
          location: "Addis Ababa Corridor - Megenagna Bus Terminal",
          openingSmu: 3210.0,
          closingSmu: 3450.0,
          totalWorkingHours: 240.0,
          idleHours: 12.0,
          breakdownHours: 4.0,
          fuelSuppliedLiters: 6840.0,
          fuelBurnRate: 28.5,
          totalTrips: 184,
          totalKm: 4260.0,
        },
      });
      console.log("Updated sample equipment deployment with full commercial rental agreement & time tracking!");
    }
  }

  // 4. Update sample JobCard with payment & cost settlement
  const jobCard = await prisma.jobCard.findFirst();
  if (jobCard) {
    await prisma.jobCard.update({
      where: { id: jobCard.id },
      data: {
        laborCost: 14500.0,
        partsCost: 32800.0,
        outsourcedCost: 8200.0,
        totalCost: 55500.0,
        paymentStatus: "APPROVED",
        paymentReference: "PV-WS-2024-089",
        paymentMethod: "BANK_TRANSFER",
      },
    });
    console.log("Updated sample JobCard with payment settlement details!");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
