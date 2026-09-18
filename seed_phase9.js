const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  console.log('Seed completed successfully.')";
const parts = code.split(splitStr);

let newCode = parts[0] + `
  // =====================================
  // PHASE 9 SEED DATA (Procurement & Maintenance)
  // =====================================

  // Procurement: Supplier & PO
  await prisma.supplier.deleteMany({});
  const supplier1 = await prisma.supplier.create({
    data: {
      supplierCode: 'SUP-001',
      name: 'National Cement Factory',
      contactPerson: 'Abebe Kebede',
      phone: '+251911234567',
      email: 'sales@nationalcement.com',
      tinNumber: '0012345678',
    }
  });

  await prisma.purchaseOrder.deleteMany({});
  const po1 = await prisma.purchaseOrder.create({
    data: {
      poNumber: 'PO-2023-001',
      supplierId: supplier1.id,
      projectId: project1.id,
      status: 'APPROVED',
      totalAmount: 450000.00,
      lines: {
        create: [
          {
            materialId: material1.id, // Cement
            quantity: 1000,
            unitPrice: 450.00,
            totalPrice: 450000.00
          }
        ]
      }
    }
  });

  // Maintenance: Job Card & Service Input
  await prisma.jobCard.deleteMany({});
  
  // Ensure we have an equipment to assign
  const equip1 = await prisma.equipment.findFirst();
  if (equip1) {
    const job1 = await prisma.jobCard.create({
      data: {
        jobNumber: 'JC-2023-001',
        equipmentId: equip1.id,
        complaint: 'Hydraulic leak in the main arm cylinder.',
        serviceType: 'BREAKDOWN',
        mechanicName: 'Dawit Tadesse',
        status: 'IN_PROGRESS',
        serviceInputs: {
          create: [
            {
              description: 'Hydraulic Fluid (Liters)',
              quantityUsed: 25.00
            }
          ]
        }
      }
    });
  }

  console.log('Seed completed successfully.')
`;

newCode += parts[1];

fs.writeFileSync('prisma/seed.ts', newCode);
