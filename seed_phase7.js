const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  console.log('Seed completed successfully.')";
const parts = code.split(splitStr);

let newCode = parts[0] + `
  // =====================================
  // PHASE 7 SEED DATA (HR & Contracts)
  // =====================================

  // Update HR Employee
  await prisma.employee.update({
    where: { employeeCode: 'EMP-001' },
    data: {
      grade: 'G-7',
      scale: 'S-4',
      tinNumber: 'TIN-00998877',
      pensionId: 'PEN-4455',
      employmentType: 'PERMANENT',
      maritalStatus: 'Married',
      emergencyContact: 'Aster Bekele (0911-223344)',
      educationLevel: 'BSc Civil Engineering',
      fieldOfStudy: 'Structural Engineering',
      disciplinaryCount: 0,
      transferCount: 2,
      bankAccount: 'CBE-10002345678'
    }
  })

  // Bid Proposal
  await prisma.bidProposal.create({
    data: {
      bidCode: 'BID-2023-014',
      clientName: 'Ethiopian Roads Authority',
      projectName: 'Jimma Road Asphalt Upgrade',
      submissionDate: new Date('2023-10-30'),
      status: 'SUBMITTED',
      boqAmount: 15500000.00,
      bankGuarantee: true,
      technicalPass: true,
      siteVisitDone: true
    }
  })

  console.log('Seed completed successfully.')
`;

newCode += parts[1];

fs.writeFileSync('prisma/seed.ts', newCode);
