const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  // =====================================\n  // PHASE 6 SEED DATA";
const parts = code.split(splitStr);

let newCode = parts[0] + `  // =====================================
  // PHASE 6 SEED DATA (Supply Chain)
  // =====================================

  const cementMat = await prisma.materialItem.findUnique({ where: { code: 'MAT-CEM-01' } })
  const exc = await prisma.equipment.findFirst()

  if (cementMat) {
    // Inventory Transaction (SIV)
    await prisma.inventoryTransaction.create({
      data: {
        voucherType: 'SIV',
        voucherNo: 'SIV-2023-001',
        date: new Date(),
        quantity: 50,
        remarks: 'Issued cement for foundation work',
        status: 'APPROVED',
        materialId: cementMat.id,
        projectId: project1.id,
        issuedById: adminUser.id
      }
    })

    // Inventory Transaction (SRV)
    await prisma.inventoryTransaction.create({
      data: {
        voucherType: 'SRV',
        voucherNo: 'SRV-2023-005',
        date: new Date(),
        quantity: 5,
        remarks: 'Returned excess cement',
        status: 'APPROVED',
        materialId: cementMat.id,
        projectId: project1.id,
        issuedById: pmUser.id
      }
    })

    // Adjust Physical Inventory
    await prisma.inventory.updateMany({
      where: { materialId: cementMat.id },
      data: { quantity: 155 } // Originally 200, minus 50 + 5
    })
  }

  if (exc) {
    // Equipment Rental/Transfer
    await prisma.equipmentDeployment.create({
      data: {
        deployDate: new Date('2023-09-01'),
        status: 'TRANSFERRED',
        transferDate: new Date(),
        rentalRate: 1200.00,
        meterReading: 450.5,
        equipmentId: exc.id,
        projectId: project1.id
      }
    })
  }

  console.log('Seed completed successfully.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
`;

fs.writeFileSync('prisma/seed.ts', newCode);
