const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  console.log('Seed completed successfully.')";
const parts = code.split(splitStr);

let newCode = parts[0] + `
  // =====================================
  // PHASE 16 SEED DATA (RBAC Permissions)
  // =====================================

  // Clean existing permissions to avoid duplicates
  await prisma.permission.deleteMany({});
  await prisma.role.deleteMany({});

  const permsToCreate = [
    { name: 'CREATE_PROJECT', description: 'Create and modify project charters' },
    { name: 'APPROVE_BUDGET', description: 'Approve financial budgets and general ledger entries' },
    { name: 'DISPATCH_VEHICLE', description: 'Assign drivers and dispatch fleet vehicles' },
    { name: 'MANAGE_EMPLOYEES', description: 'Add, update, and terminate HR records' },
    { name: 'APPROVE_LEAVE', description: 'Approve or reject employee leave requests' },
    { name: 'ISSUE_MATERIALS', description: 'Issue materials from inventory to job sites' },
    { name: 'MAINTENANCE_LOG', description: 'Log equipment maintenance and deduct spare parts' },
    { name: 'CREATE_PO', description: 'Create Purchase Orders for external vendors' },
    { name: 'SYSTEM_SETTINGS', description: 'Access global system settings and audit logs' },
  ];

  const createdPerms = [];
  for (const p of permsToCreate) {
    createdPerms.push(await prisma.permission.create({ data: p }));
  }

  // Create Roles
  const adminRole = await prisma.role.create({
    data: {
      name: 'System Administrator',
      description: 'Full access to all system modules and settings.',
      permissions: { connect: createdPerms.map(p => ({ id: p.id })) }
    }
  });

  const hrRole = await prisma.role.create({
    data: {
      name: 'HR Manager',
      description: 'Manages employee records, recruitment, and payroll.',
      permissions: { 
        connect: createdPerms
          .filter(p => ['MANAGE_EMPLOYEES', 'APPROVE_LEAVE'].includes(p.name))
          .map(p => ({ id: p.id }))
      }
    }
  });

  const projectManagerRole = await prisma.role.create({
    data: {
      name: 'Project Manager',
      description: 'Manages project execution, sub-contractors, and quality inspections.',
      permissions: { 
        connect: createdPerms
          .filter(p => ['CREATE_PROJECT', 'ISSUE_MATERIALS'].includes(p.name))
          .map(p => ({ id: p.id }))
      }
    }
  });

  const storeKeeperRole = await prisma.role.create({
    data: {
      name: 'Store Keeper',
      description: 'Manages inventory goods receiving and issuing.',
      permissions: { 
        connect: createdPerms
          .filter(p => ['ISSUE_MATERIALS'].includes(p.name))
          .map(p => ({ id: p.id }))
      }
    }
  });

  // Assign Admin role to the default admin user
  if (adminUser) {
    await prisma.user.update({
      where: { id: adminUser.id },
      data: {
        roles: { connect: [{ id: adminRole.id }] }
      }
    });
  }

  console.log('Seed completed successfully.')
`;

newCode += parts[1];
fs.writeFileSync('prisma/seed.ts', newCode);
