const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  console.log('Seed completed successfully.')";
const parts = code.split(splitStr);

let newCode = parts[0] + `
  // =====================================
  // PHASE 10 SEED DATA (Documents & Import/Export)
  // =====================================

  // Documents
  await prisma.documentRecord.deleteMany({});
  await prisma.documentRecord.create({
    data: {
      documentType: 'CONTRACT',
      classId: 'ADM-01',
      subClassId: 'LEGAL',
      referenceNumber: 'DOC-2023-010',
      issueDate: new Date('2023-01-15'),
      title: 'Master Service Agreement - Subcontractor',
      department: 'Legal & Contract Admin',
      tags: 'MSA, subcontractor, terms',
      status: 'ACTIVE'
    }
  });

  await prisma.documentRecord.create({
    data: {
      documentType: 'DRAWING',
      classId: 'ENG-02',
      referenceNumber: 'DWG-2023-045',
      issueDate: new Date('2023-03-10'),
      title: 'Structural Blueprint - Block A',
      department: 'Engineering',
      tags: 'blueprint, structural, block a',
      status: 'ACTIVE'
    }
  });

  // Import / Export
  await prisma.shipment.deleteMany({});
  await prisma.letterOfCredit.deleteMany({});

  const lc1 = await prisma.letterOfCredit.create({
    data: {
      lcNumber: 'LC-CBE-2023-991',
      type: 'LC',
      bankName: 'Commercial Bank of Ethiopia', // using bankName instead of supplier for legacy schema
      issueDate: new Date('2023-05-01'),
      expiryDate: new Date('2023-11-01'),
      currency: 'USD',
      amount: 1250000.00,
      status: 'OPEN',
      shipments: {
        create: [
          {
            trackingNumber: 'SHP-2023-881',
            origin: 'Shanghai, China',
            destination: 'Djibouti Port',
            eta: new Date('2023-07-20'),
            status: 'CUSTOMS'
          }
        ]
      }
    }
  });

  console.log('Seed completed successfully.')
`;

newCode += parts[1];

fs.writeFileSync('prisma/seed.ts', newCode);
