const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  console.log('Seed completed successfully.')";
const parts = code.split(splitStr);

let newCode = parts[0] + `
  // =====================================
  // PHASE 13 SEED DATA (Audit Logs)
  // =====================================

  await prisma.auditLog.deleteMany({});
  
  if (emp1 && emp1.userId) {
    await prisma.auditLog.create({
      data: {
        action: 'LOGIN',
        entity: 'UserSession',
        userId: emp1.userId,
        changes: { ip: '192.168.1.45', client: 'Chrome 114' },
        timestamp: new Date()
      }
    });

    await prisma.auditLog.create({
      data: {
        action: 'CREATE',
        entity: 'MedicalClaim',
        entityId: 'CLM-2023-112',
        userId: emp1.userId,
        changes: { amountClaimed: 4500, facility: 'HOSP-001' },
        timestamp: new Date()
      }
    });
  }

  console.log('Seed completed successfully.')
`;

newCode += parts[1];
fs.writeFileSync('prisma/seed.ts', newCode);
