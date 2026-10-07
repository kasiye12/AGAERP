import { PrismaClient } from "@prisma/client";
import { CANONICAL_PERMISSIONS, CANONICAL_ROLES } from "../src/lib/rbac-defaults";

const prisma = new PrismaClient();

async function main() {
  console.log("--- SEEDING DOCUMENT PERMISSIONS INTO RBAC ---");

  // 1. Ensure all CANONICAL_PERMISSIONS for DOCUMENTS exist
  const docPermDefs = CANONICAL_PERMISSIONS.filter(
    (p) => p.module === "DOCUMENTS"
  );

  console.log(`Checking ${docPermDefs.length} document permissions...`);

  for (const def of docPermDefs) {
    const existing = await prisma.permission.findUnique({
      where: { name: def.name },
    });

    if (!existing) {
      await prisma.permission.create({
        data: {
          name: def.name,
          code: def.code,
          description: def.description,
          module: def.module,
          action: def.action,
          isSensitive: def.isSensitive,
        },
      });
      console.log(`+ Created permission: ${def.name} (${def.code})`);
    } else {
      await prisma.permission.update({
        where: { name: def.name },
        data: {
          code: def.code,
          description: def.description,
          module: def.module,
          action: def.action,
          isSensitive: def.isSensitive,
        },
      });
      console.log(`~ Updated permission: ${def.name}`);
    }
  }

  // 2. Fetch all permissions from DB
  const allDbPerms = await prisma.permission.findMany();
  const permMap = new Map(allDbPerms.map((p) => [p.name, p.id]));

  // 3. Update all roles with their configured document permissions
  for (const roleDef of CANONICAL_ROLES) {
    const role = await prisma.role.findFirst({
      where: {
        OR: [{ name: roleDef.name }, { code: roleDef.code }],
      },
      include: { permissions: true },
    });

    if (!role) {
      console.log(`! Role not found: ${roleDef.name}`);
      continue;
    }

    const currentPermIds = new Set(role.permissions.map((p) => p.id));
    const targetPermIds = roleDef.permissions
      .map((name) => permMap.get(name))
      .filter((id): id is string => Boolean(id));

    // Connect any new permissions
    const permsToConnect = targetPermIds.filter((id) => !currentPermIds.has(id));

    if (permsToConnect.length > 0) {
      await prisma.role.update({
        where: { id: role.id },
        data: {
          permissions: {
            connect: permsToConnect.map((id) => ({ id })),
          },
        },
      });
      console.log(`✓ Updated role "${role.name}": added ${permsToConnect.length} permissions`);
    } else {
      console.log(`- Role "${role.name}" already has all permissions`);
    }
  }

  // 4. Also map Commercial & Contracts Director (ROLE_COMM_DIR) and HSE Manager (ROLE_HSE_MGR)
  const commDir = await prisma.role.findFirst({
    where: { OR: [{ name: "Commercial & Contracts Director" }, { code: "ROLE_COMM_DIR" }] },
    include: { permissions: true },
  });
  if (commDir) {
    const docPermNames = ["DOC_VIEW", "DOC_CREATE", "DOC_EDIT", "DOC_APPROVE", "DOC_STATUS", "DOC_EXPORT", "PADS_ISSUE", "CON_VIEW_CONTRACTS", "CON_MANAGE_VARIATIONS"];
    const targetIds = docPermNames.map(n => permMap.get(n)).filter((id): id is string => Boolean(id));
    await prisma.role.update({
      where: { id: commDir.id },
      data: {
        permissions: {
          connect: targetIds.map(id => ({ id })),
        },
      },
    });
    console.log(`✓ Updated role "Commercial & Contracts Director" with document permissions`);
  }

  const hseMgr = await prisma.role.findFirst({
    where: { OR: [{ name: "HSE & Environmental Manager" }, { code: "ROLE_HSE_MGR" }] },
    include: { permissions: true },
  });
  if (hseMgr) {
    const docPermNames = ["DOC_VIEW", "DOC_CREATE", "DOC_EDIT", "DOC_EXPORT", "HSE_LOG_INCIDENT", "HSE_ADJUDICATE_CLAIM", "HSE_MANAGE_FACILITIES"];
    const targetIds = docPermNames.map(n => permMap.get(n)).filter((id): id is string => Boolean(id));
    await prisma.role.update({
      where: { id: hseMgr.id },
      data: {
        permissions: {
          connect: targetIds.map(id => ({ id })),
        },
      },
    });
    console.log(`✓ Updated role "HSE & Environmental Manager" with document permissions`);
  }

  console.log("--- DOCUMENT PERMISSIONS SEED COMPLETED ---");
}

main()
  .catch((e) => {
    console.error("Failed to seed document permissions:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
