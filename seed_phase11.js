const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  console.log('Seed completed successfully.')";
const parts = code.split(splitStr);

let newCode = parts[0] + `
  // =====================================
  // PHASE 11 SEED DATA (Audit & Fixed Assets)
  // =====================================

  // Fixed Assets
  await prisma.fixedAsset.deleteMany({});
  await prisma.fixedAsset.create({
    data: {
      assetCode: 'TNT-HQ-001',
      name: 'TNT Main Headquarters Building',
      category: 'IMMOVABLE',
      subCategory: 'BUILDING',
      purchaseValue: 25000000.00,
      salvageValue: 5000000.00,
      usefulLifeYears: 40,
      purchaseDate: new Date('2010-01-01'),
      serviceStart: new Date('2011-06-01'),
      depreciationRate: 2.5,
      location: 'Addis Ababa, Bole',
      custodian: 'Administration Dept',
      ownershipType: 'TNT',
      status: 'ACTIVE'
    }
  });

  await prisma.fixedAsset.create({
    data: {
      assetCode: 'TNT-VEH-002',
      name: 'Toyota Hilux Double Cab',
      category: 'MOVABLE',
      subCategory: 'VEHICLE',
      purchaseValue: 3500000.00,
      salvageValue: 500000.00,
      usefulLifeYears: 10,
      purchaseDate: new Date('2020-03-15'),
      serviceStart: new Date('2020-04-01'),
      depreciationRate: 10.0,
      location: 'Project Site B',
      custodian: 'Fleet Manager',
      ownershipType: 'LEASED',
      status: 'ACTIVE'
    }
  });

  // Audit
  await prisma.auditFinding.deleteMany({});
  await prisma.auditPlan.deleteMany({});

  const auditPlan1 = await prisma.auditPlan.create({
    data: {
      title: 'Q2 Subcontract Payment Audit',
      purpose: 'Verify compliance and accuracy of advance payments and IPCs.',
      scope: 'All active civil subcontracts from Jan to Jun 2023.',
      targetDepartment: 'Contract Admin & Finance',
      startDate: new Date('2023-07-01'),
      endDate: new Date('2023-07-15'),
      status: 'IN_PROGRESS',
      findings: {
        create: [
          {
            findingCode: 'AUD-2023-001',
            description: 'Advance payment guarantee expired before 2nd installment.',
            severity: 'CRITICAL',
            correctiveAction: 'Request renewed bank guarantee from subcontractor.',
            isResolved: false
          },
          {
            findingCode: 'AUD-2023-002',
            description: 'Retention money calculation off by 0.5% in IPC 3.',
            severity: 'HIGH',
            correctiveAction: 'Finance to reverse transaction and recalculate IPC.',
            isResolved: true
          }
        ]
      }
    }
  });

  console.log('Seed completed successfully.')
`;

newCode += parts[1];
fs.writeFileSync('prisma/seed.ts', newCode);
