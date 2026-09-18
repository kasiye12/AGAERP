const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  console.log('Seed completed successfully.')";
const parts = code.split(splitStr);

let newCode = parts[0] + `
  // =====================================
  // PHASE 12 SEED DATA (BI & Health)
  // =====================================

  // BI Alerts
  await prisma.systemAlert.deleteMany({});
  await prisma.systemAlert.create({
    data: {
      title: 'Cost Overrun Warning: Awash Bridge',
      description: 'Material expenditure has exceeded 85% of allocated Q3 budget for structural steel.',
      severity: 'CRITICAL',
      category: 'COST_OVERRUN',
      projectId: (await prisma.project.findFirst())?.id
    }
  });

  await prisma.systemAlert.create({
    data: {
      title: 'Schedule Delay Risk',
      description: 'Subcontractor ABC is 2 weeks behind schedule on foundation pouring.',
      severity: 'WARNING',
      category: 'SCHEDULE_DELAY',
      projectId: (await prisma.project.findFirst())?.id
    }
  });

  // Health Facility & Claims
  await prisma.medicalClaim.deleteMany({});
  await prisma.healthFacility.deleteMany({});

  const hosp1 = await prisma.healthFacility.create({
    data: {
      facilityCode: 'HOSP-001',
      name: 'Black Lion Specialized Hospital',
      type: 'HOSPITAL',
      location: 'Addis Ababa, Ethiopia',
      contactNumber: '+251 11 551 1211'
    }
  });

  const emp1 = await prisma.employee.findFirst();

  if (emp1) {
    await prisma.medicalClaim.create({
      data: {
        claimNumber: 'CLM-2023-112',
        employeeId: emp1.id,
        facilityId: hosp1.id,
        claimType: 'WORKPLACE_ACCIDENT',
        description: 'Minor fracture at site B, treated in ER.',
        amountClaimed: 4500.00,
        amountApproved: 4500.00,
        incidentDate: new Date('2023-08-10'),
        status: 'APPROVED'
      }
    });
  }

  console.log('Seed completed successfully.')
`;

newCode += parts[1];
fs.writeFileSync('prisma/seed.ts', newCode);
