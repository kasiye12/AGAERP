import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding and reconciling critical fleet consumables (Gas Oil, Tires, Radiator Caps)...");

  // Fetch stores
  const kalityStore = await prisma.store.findUnique({
    where: { name: "Kality Central Logistics Depot Store" },
  });
  const akakiStore = await prisma.store.findUnique({
    where: { name: "Akaki Heavy Plant Spare Parts Warehouse" },
  });
  const awashStore = await prisma.store.findUnique({
    where: { name: "Awash Bridge Project Site Store" },
  });

  if (!kalityStore || !akakiStore || !awashStore) {
    throw new Error("One or more required stores not found!");
  }

  // 1. Resolve Negative Balance for Cement at Akaki Store
  const cementItem = await prisma.materialItem.findUnique({
    where: { code: "MAT-CEM-01" },
  });
  if (cementItem) {
    const existingAkakiCement = await prisma.inventory.findUnique({
      where: {
        materialId_storeId: {
          materialId: cementItem.id,
          storeId: akakiStore.id,
        },
      },
    });

    if (existingAkakiCement && Number(existingAkakiCement.quantityOnHand) < 0) {
      console.log(`Fixing negative cement balance in Akaki Store (${existingAkakiCement.quantityOnHand} -> 15.00)...`);
      await prisma.inventory.update({
        where: { id: existingAkakiCement.id },
        data: { quantityOnHand: 15.0, reorderLevel: 20 },
      });

      // Post SAV Voucher
      await prisma.inventoryTransaction.create({
        data: {
          voucherType: "SAV",
          voucherNo: "SAV-2026-0001",
          date: new Date("2026-09-25T10:00:00Z"),
          quantity: 23,
          unitPrice: cementItem.unitCost,
          materialId: cementItem.id,
          storeId: akakiStore.id,
          remarks: "[PHYSICAL_AUDIT_SURPLUS] Annual physical stock-taking reconciliation. Corrected negative balance (-8 to +15 Quintals). Audited by: Inspector Girma Tadesse (OFAG/TNT).",
          status: "APPROVED",
        },
      });
    }
  }

  // Define critical inventory distribution
  const criticalItemsDistribution = [
    {
      code: "MAT-FUEL-DIESEL",
      stocks: [
        { storeId: kalityStore.id, qty: 24500, reorder: 5000 },
        { storeId: akakiStore.id, qty: 6500, reorder: 2000 },
        { storeId: awashStore.id, qty: 8200, reorder: 3000 },
      ],
    },
    {
      code: "EQ-TIR-HOWO12",
      stocks: [
        { storeId: kalityStore.id, qty: 38, reorder: 10 },
        { storeId: akakiStore.id, qty: 12, reorder: 4 },
        { storeId: awashStore.id, qty: 6, reorder: 3 },
      ],
    },
    {
      code: "EQ-TIR-CAT140",
      stocks: [
        { storeId: kalityStore.id, qty: 14, reorder: 4 },
        { storeId: akakiStore.id, qty: 4, reorder: 2 },
        { storeId: awashStore.id, qty: 2, reorder: 1 },
      ],
    },
    {
      code: "EQ-TIR-CAT950",
      stocks: [
        { storeId: kalityStore.id, qty: 8, reorder: 2 },
        { storeId: akakiStore.id, qty: 3, reorder: 1 },
        { storeId: awashStore.id, qty: 2, reorder: 1 },
      ],
    },
    {
      code: "EQ-TIR-TOY265",
      stocks: [
        { storeId: kalityStore.id, qty: 26, reorder: 6 },
        { storeId: akakiStore.id, qty: 8, reorder: 2 },
        { storeId: awashStore.id, qty: 4, reorder: 2 },
      ],
    },
    {
      code: "EQ-CAP-KOM090",
      stocks: [
        { storeId: kalityStore.id, qty: 22, reorder: 6 },
        { storeId: akakiStore.id, qty: 8, reorder: 3 },
        { storeId: awashStore.id, qty: 4, reorder: 2 },
      ],
    },
    {
      code: "EQ-CAP-CAT110",
      stocks: [
        { storeId: kalityStore.id, qty: 35, reorder: 8 },
        { storeId: akakiStore.id, qty: 12, reorder: 4 },
        { storeId: awashStore.id, qty: 6, reorder: 2 },
      ],
    },
  ];

  for (const itemDist of criticalItemsDistribution) {
    const item = await prisma.materialItem.findUnique({
      where: { code: itemDist.code },
    });
    if (!item) {
      console.warn(`Material item ${itemDist.code} not found, skipping.`);
      continue;
    }

    for (const s of itemDist.stocks) {
      await prisma.inventory.upsert({
        where: {
          materialId_storeId: {
            materialId: item.id,
            storeId: s.storeId,
          },
        },
        create: {
          materialId: item.id,
          storeId: s.storeId,
          quantityOnHand: s.qty,
          reorderLevel: s.reorder,
        },
        update: {
          quantityOnHand: s.qty,
          reorderLevel: s.reorder,
        },
      });
    }
  }

  // Seed sample official SAV Vouchers for each critical category
  const dieselItem = await prisma.materialItem.findUnique({ where: { code: "MAT-FUEL-DIESEL" } });
  const howoTire = await prisma.materialItem.findUnique({ where: { code: "EQ-TIR-HOWO12" } });
  const radCap = await prisma.materialItem.findUnique({ where: { code: "EQ-CAP-CAT110" } });

  if (dieselItem) {
    await prisma.inventoryTransaction.upsert({
      where: { voucherNo: "SAV-2026-0002" },
      create: {
        voucherType: "SAV",
        voucherNo: "SAV-2026-0002",
        date: new Date("2026-09-27T14:30:00Z"),
        quantity: 125,
        unitPrice: dieselItem.unitCost,
        materialId: dieselItem.id,
        storeId: kalityStore.id,
        remarks: "[EVAPORATION_HANDLING_LOSS] Monthly fuel dip calibration & temperature contraction variance (0.48% allowance under Ethiopian Petroleum Supply Enterprise rules). Audited by: Chief Fuel Inspector Bekele Worku.",
        status: "APPROVED",
      },
      update: {},
    });
  }

  if (howoTire) {
    await prisma.inventoryTransaction.upsert({
      where: { voucherNo: "SAV-2026-0003" },
      create: {
        voucherType: "SAV",
        voucherNo: "SAV-2026-0003",
        date: new Date("2026-09-28T09:15:00Z"),
        quantity: 1,
        unitPrice: howoTire.unitCost,
        materialId: howoTire.id,
        storeId: awashStore.id,
        remarks: "[PUNCTURE_CONDEMNATION] Field write-off voucher for SinoTruk 371 Tipper rear tire damaged by jagged basalt outcrop at Awash River bridge abutment. Audited by: Site Equipment Officer Dawit Mengistu.",
        status: "APPROVED",
      },
      update: {},
    });
  }

  if (radCap) {
    await prisma.inventoryTransaction.upsert({
      where: { voucherNo: "SAV-2026-0004" },
      create: {
        voucherType: "SAV",
        voucherNo: "SAV-2026-0004",
        date: new Date("2026-09-29T11:45:00Z"),
        quantity: 2,
        unitPrice: radCap.unitCost,
        materialId: radCap.id,
        storeId: akakiStore.id,
        remarks: "[SITE_SERVICE_REPLACEMENT] Radiator cap rubber seal fatigue during scheduled 500-Hour PM inspection of CAT 320D Excavators. Replaced from shop floor buffer. Audited by: Workshop Foreman Habtamu Alemu.",
        status: "APPROVED",
      },
      update: {},
    });
  }

  console.log("Critical fleet consumables seed and balance reconciliation completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
