const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

// Replace the problematic deleteMany and create role logic
const startToken = "// Clean existing permissions to avoid duplicates";
const endToken = "// Assign Admin role to the default admin user";

const startIndex = code.indexOf(startToken);
const endIndex = code.indexOf(endToken);

if (startIndex !== -1 && endIndex !== -1) {
  const newLogic = `
  // Clean existing permissions to avoid duplicates
  await prisma.permission.deleteMany({});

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

  // Update existing Roles (Admin, ProjectManager, etc. created in Phase 1)
  const existingAdmin = await prisma.role.findFirst({ where: { name: 'Admin' } });
  if (existingAdmin) {
    await prisma.role.update({
      where: { id: existingAdmin.id },
      data: { permissions: { connect: createdPerms.map(p => ({ id: p.id })) } }
    });
  }

  const existingPM = await prisma.role.findFirst({ where: { name: 'ProjectManager' } });
  if (existingPM) {
    await prisma.role.update({
      where: { id: existingPM.id },
      data: { 
        permissions: { 
          connect: createdPerms
            .filter(p => ['CREATE_PROJECT', 'ISSUE_MATERIALS'].includes(p.name))
            .map(p => ({ id: p.id }))
        } 
      }
    });
  }

  `;
  
  code = code.substring(0, startIndex) + newLogic + code.substring(endIndex);
  fs.writeFileSync('prisma/seed.ts', code);
}
