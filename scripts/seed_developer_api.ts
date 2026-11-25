import { prisma } from "../src/lib/prisma";

async function main() {
  const count = await prisma.apiToken.count();
  console.log("Current API Tokens count:", count);
  if (count === 0) {
    await prisma.apiToken.createMany({
      data: [
        {
          name: "Anbessa Biometric Site Timeclocks (Modjo & Batu Sites)",
          token: "tnt_sec_99a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4",
          scopes: ["read:hr", "write:attendance"],
          isActive: true,
          lastUsedAt: new Date(Date.now() - 3600 * 1000 * 4),
        },
        {
          name: "CBE B2B Host-to-Host Settlement Interface",
          token: "tnt_sec_112233445566778899aabbccddeeff00",
          scopes: ["read:all", "write:finance"],
          isActive: true,
          lastUsedAt: new Date(Date.now() - 3600 * 1000 * 24),
        },
        {
          name: "Mugher Cement Dispatch Telemetry Gateway",
          token: "tnt_sec_ffeeddccbbaa99887766554433221100",
          scopes: ["read:materials", "write:inventory"],
          isActive: true,
          lastUsedAt: new Date(Date.now() - 3600 * 1000 * 48),
        },
      ],
    });
    console.log("Seeded initial API tokens.");
  }

  const whCount = await prisma.webhookEndpoint.count();
  console.log("Current Webhook count:", whCount);
  if (whCount === 0) {
    await prisma.webhookEndpoint.create({
      data: {
        name: "TNT Central Operations Slack & Telegram Bot",
        url: "https://hooks.tntconstruction.et/integrations/alerts",
        secret: "whsec_77a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2",
        events: ["project.milestone_reached", "inventory.low_stock", "safety.critical_hazard"],
        isActive: true,
        deliveries: {
          create: [
            {
              event: "inventory.low_stock",
              payload: JSON.stringify({
                material: "Rebar Grade 60 (16mm)",
                store: "Kality Central Yard",
                currentStock: 8.5,
                reorderLevel: 25.0,
                uom: "TON",
              }),
              statusCode: 200,
              response: '{"status":"delivered","channel":"#procurement-alerts"}',
              durationMs: 142,
              status: "SUCCESS",
            },
            {
              event: "project.milestone_reached",
              payload: JSON.stringify({
                projectCode: "PRJ-MOD-001",
                phase: "Substructure & Foundation Pours",
                completion: 100,
              }),
              statusCode: 200,
              response: '{"status":"delivered","channel":"#executive-updates"}',
              durationMs: 188,
              status: "SUCCESS",
            },
          ],
        },
      },
    });

    await prisma.webhookEndpoint.create({
      data: {
        name: "Ministry of Urban & Infrastructure (MoUI) E-Audit Stream",
        url: "https://moui.gov.et/api/v2/contractors/audit-events",
        secret: "whsec_ccddeeff00112233445566778899aabb",
        events: ["contract.certificate_issued", "safety.critical_hazard"],
        isActive: true,
        deliveries: {
          create: [
            {
              event: "contract.certificate_issued",
              payload: JSON.stringify({
                certificateNo: "IPC-MOD-004",
                amountETB: 4850000.0,
                contractor: "TNT Construction GC-1",
              }),
              statusCode: 200,
              response: '{"acknowledged":true,"ref":"MOUI-IPC-2026-9901"}',
              durationMs: 310,
              status: "SUCCESS",
            },
          ],
        },
      },
    });
    console.log("Seeded sample webhook endpoints and delivery history.");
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
