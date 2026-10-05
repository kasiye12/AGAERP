import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const productsToSeed = [
  { code: "SP-AXL-001", name: "Axle Shaft (Extract & Replace)", category: "MR-EQ", uom: "pcs", unitCost: 500.0, qty: 15 },
  { code: "SP-WLD-001", name: "Differential Housing Welding", category: "MR-EQ", uom: "pcs", unitCost: 3000.0, qty: 8 },
  { code: "SP-STR-001", name: "Differential Straightening Service", category: "MR-EQ", uom: "pcs", unitCost: 5000.0, qty: 5 },
  { code: "SP-BRK-001", name: "Brake Pad Lining & Rivete", category: "MR-EQ", uom: "PCS", unitCost: 750.0, qty: 45 },
  { code: "SP-SPR-001", name: "Return Spring Heavy Duty", category: "MR-EQ", uom: "PCS", unitCost: 500.0, qty: 30 },
  { code: "MAT-LUB-HYD68", name: "Hydraulic Oil ISO VG 68 Top-up", category: "Fuel & Lubricants", uom: "LIT", unitCost: 250.0, qty: 250 },
  { code: "SP-BRG-001", name: "Bearing and Disc Reface", category: "MR-EQ", uom: "PCS", unitCost: 300.0, qty: 20 },
  { code: "SP-HOS-001", name: "Concrete Vibrator Hose 38mm", category: "Tools", uom: "PCS", unitCost: 800.0, qty: 12 },
  { code: "SP-ELC-001", name: "Alternator / Starter Carbon Brush", category: "MR-EQ", uom: "PCS", unitCost: 1100.0, qty: 25 },
  { code: "SP-BST-001", name: "Clutch Booster Assembly", category: "MR-EQ", uom: "PCS", unitCost: 8260.87, qty: 6 },
  { code: "SP-CAL-001", name: "Brake Caliper Piston Seal Kit", category: "MR-EQ", uom: "PCS", unitCost: 739.13, qty: 18 },
  { code: "SP-DRY-001", name: "Heavy Vehicle Air Dryer Cartridge", category: "MR-EQ", uom: "PCS", unitCost: 5000.0, qty: 10 },
  { code: "SP-VLV-001", name: "Pneumatic 4-Way Protection Valve", category: "MR-EQ", uom: "PCS", unitCost: 3500.0, qty: 14 },
  { code: "SP-PST-001", name: "Piston STD (Mitsubishi 6D16/6D22)", category: "MR-EQ", uom: "PCS", unitCost: 19000.0, qty: 12 },
  { code: "SP-RNG-001", name: "Piston Ring Set STD (Mitsubishi)", category: "MR-EQ", uom: "SET", unitCost: 25000.0, qty: 6 },
  { code: "SP-BLT-001", name: "High Tensile Wheel Bolt & Nut (UD/Volvo)", category: "MR-EQ", uom: "PCS", unitCost: 4500.0, qty: 50 },
  { code: "SP-BAT-001", name: "Heavy Duty Commercial Battery 12V-70AH", category: "MR-EQ", uom: "PCS", unitCost: 11304.35, qty: 8 },
  { code: "SP-BLT-HOWO", name: "Wheel Bolt M22 (Sinotruk HOWO)", category: "MR-EQ", uom: "PCS", unitCost: 278.26, qty: 120 },
  { code: "SP-SPG-001", name: "Front Leaf Spring Plate No 1", category: "MR-EQ", uom: "PCS", unitCost: 4800.0, qty: 10 },
  { code: "SP-SPG-003", name: "Front Leaf Spring Plate No 3", category: "MR-EQ", uom: "PCS", unitCost: 3000.0, qty: 12 },
  { code: "SP-SPG-005", name: "Front Leaf Spring Plate No 5", category: "MR-EQ", uom: "PCS", unitCost: 2500.0, qty: 15 },
  { code: "SP-SPG-ASSY", name: "Front Leaf Spring Main Assembly", category: "MR-EQ", uom: "ASSY", unitCost: 2200.0, qty: 8 },
  { code: "SP-CBLT-001", name: "Leaf Spring Center Bolt M14", category: "MR-EQ", uom: "PCS", unitCost: 300.0, qty: 40 },
  { code: "SP-OVH-001", name: "Complete Engine Overhaul Gasket Kit", category: "MR-EQ", uom: "SET", unitCost: 45000.0, qty: 4 },
  { code: "SP-PMP-HYD", name: "Main Hydraulic Pump (Excavator / Carmix)", category: "MR-EQ", uom: "PCS", unitCost: 85000.0, qty: 3 },
  { code: "SP-HUB-001", name: "Hub Reduction Planetary Gear Set", category: "MR-EQ", uom: "SET", unitCost: 34000.0, qty: 4 },
  { code: "SP-JCK-001", name: "Hydraulic Breaker Jack Hammer Chisel", category: "Tools", uom: "PCS", unitCost: 12500.0, qty: 8 },
  { code: "SP-PMP-FED", name: "Diesel Engine Fuel Feed Pump", category: "MR-EQ", uom: "PCS", unitCost: 4800.0, qty: 7 },
  { code: "TOOL-WCH-SET", name: "Professional 150-Piece Metric Mechanic Tool Set", category: "Tools", uom: "SET", unitCost: 18000.0, qty: 5 },
  { code: "TOOL-TRQ-001", name: "Heavy Duty Clicker Torque Wrench (100-600 Nm)", category: "Tools", uom: "PCS", unitCost: 9500.0, qty: 4 },
  { code: "TOOL-AIR-IMP", name: "1-Inch Drive Heavy Pneumatic Impact Wrench", category: "Tools", uom: "PCS", unitCost: 14000.0, qty: 3 },
];

async function main() {
  console.log("Seeding official EAMD maintenance spare parts and tools into MaterialItem...");

  const mainStore = (await prisma.store.findFirst({
    where: { OR: [{ name: { contains: "Central" } }, { name: { contains: "Main" } }] },
  })) || (await prisma.store.findFirst());

  let storeId = mainStore?.id;
  if (!storeId) {
    const store = await prisma.store.create({
      data: {
        name: "Central Workshop Spare Parts Depot",
        location: "Kality Central Workshop & Plant Base, Addis Ababa",
      },
    });
    storeId = store.id;
  }

  for (const item of productsToSeed) {
    const material = await prisma.materialItem.upsert({
      where: { code: item.code },
      update: {
        name: item.name,
        category: item.category,
        uom: item.uom,
        unitCost: item.unitCost,
      },
      create: {
        code: item.code,
        name: item.name,
        category: item.category,
        uom: item.uom,
        unitCost: item.unitCost,
      },
    });

    const existingInv = await prisma.inventory.findFirst({
      where: { materialId: material.id, storeId: storeId },
    });

    if (existingInv) {
      await prisma.inventory.update({
        where: { id: existingInv.id },
        data: { quantityOnHand: item.qty },
      });
    } else {
      await prisma.inventory.create({
        data: {
          materialId: material.id,
          storeId: storeId,
          quantityOnHand: item.qty,
          reorderLevel: 2,
        },
      });
    }
  }

  console.log(`Successfully seeded/ensured ${productsToSeed.length} maintenance products and inventory balances.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
