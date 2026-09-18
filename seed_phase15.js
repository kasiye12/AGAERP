const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  console.log('Seed completed successfully.')";
const parts = code.split(splitStr);

let newCode = parts[0] + `
  // =====================================
  // PHASE 15 SEED DATA (GS: Facilities, Utilities, Security)
  // =====================================

  await prisma.shiftAssignment.deleteMany({});
  await prisma.serviceStaff.deleteMany({});
  await prisma.utilityBill.deleteMany({});
  await prisma.facilityRequest.deleteMany({});
  
  const guard = await prisma.serviceStaff.create({
    data: {
      staffCode: 'SEC-001',
      firstName: 'Dereje',
      lastName: 'Mamo',
      role: 'SECURITY_GUARD',
      employmentType: 'IN_HOUSE',
      status: 'ACTIVE'
    }
  });

  const cleaner = await prisma.serviceStaff.create({
    data: {
      staffCode: 'CLN-001',
      firstName: 'Tsehay',
      lastName: 'Bekele',
      role: 'CLEANER',
      employmentType: 'OUTSOURCED',
      agencyName: 'Addis Cleaning Plc',
      status: 'ACTIVE'
    }
  });

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  await prisma.shiftAssignment.create({
    data: {
      staffId: guard.id,
      location: 'HQ Gate 1',
      shiftType: 'NIGHT',
      startTime: tomorrow,
      endTime: tomorrow,
      status: 'SCHEDULED'
    }
  });

  await prisma.shiftAssignment.create({
    data: {
      staffId: cleaner.id,
      location: 'HQ Floor 2',
      shiftType: 'DAY',
      startTime: new Date(),
      endTime: new Date(),
      status: 'COMPLETED'
    }
  });

  await prisma.utilityBill.create({
    data: {
      utilityType: 'ELECTRICITY',
      billingPeriod: 'August 2026',
      amount: 15400.50,
      dueDate: tomorrow,
      isPaid: false
    }
  });

  await prisma.utilityBill.create({
    data: {
      utilityType: 'INTERNET',
      billingPeriod: 'July 2026',
      amount: 5000.00,
      dueDate: new Date(),
      isPaid: true
    }
  });

  await prisma.facilityRequest.create({
    data: {
      title: 'Broken AC in Meeting Room A',
      description: 'The air conditioner is leaking water and not cooling.',
      category: 'OFFICE_MAINTENANCE',
      status: 'OPEN',
      requestorId: adminUser.id
    }
  });

  console.log('Seed completed successfully.')
`;

newCode += parts[1];
fs.writeFileSync('prisma/seed.ts', newCode);
