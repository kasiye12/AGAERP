const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

code = code.replace("await prisma.supplier.deleteMany({});", "");

const oldSupp = `  const supplier1 = await prisma.supplier.create({
    data: {
      supplierCode: 'SUP-001',
      name: 'National Cement Factory',
      contactPerson: 'Abebe Kebede',
      phone: '+251911234567',
      email: 'sales@nationalcement.com',
      tinNumber: '0012345678',
    }
  });`;

const newSupp = `  const supplier1 = await prisma.supplier.upsert({
    where: { supplierCode: 'SUP-001' },
    update: {},
    create: {
      supplierCode: 'SUP-001',
      name: 'National Cement Factory',
      contactPerson: 'Abebe Kebede',
      phone: '+251911234567',
      email: 'sales@nationalcement.com',
      tinNumber: '0012345678',
    }
  });`;

code = code.replace(oldSupp, newSupp);

// also fix job card
const oldJob = `const job1 = await prisma.jobCard.create({
      data: {
        jobNumber: 'JC-2023-001',`;

const newJob = `await prisma.serviceInput.deleteMany({});
    await prisma.jobCard.deleteMany({});
    const job1 = await prisma.jobCard.create({
      data: {
        jobNumber: 'JC-2023-001',`;
        
code = code.replace(oldJob, newJob);

fs.writeFileSync('prisma/seed.ts', code);
