const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  console.log('Seed completed successfully.')";
const parts = code.split(splitStr);

let newCode = parts[0] + `
  // =====================================
  // PHASE 8 SEED DATA (Finance & Fleet)
  // =====================================

  // Finance: Clear and Create Chart of Accounts
  await prisma.account.deleteMany({});
  const accCash = await prisma.account.create({
    data: { accountCode: '1000', accountName: 'Cash in Bank', type: 'ASSET', balance: 14250000.00 }
  })
  const accAR = await prisma.account.create({
    data: { accountCode: '1200', accountName: 'Accounts Receivable', type: 'ASSET', balance: 5000000.00 }
  })
  const accRev = await prisma.account.create({
    data: { accountCode: '4000', accountName: 'Project Revenue', type: 'REVENUE', balance: 0.00 }
  })
  const accExp = await prisma.account.create({
    data: { accountCode: '5000', accountName: 'Construction Expenses', type: 'EXPENSE', balance: 0.00 }
  })

  // Finance: Journal Entry (Transaction)
  await prisma.transaction.create({
    data: {
      description: 'Initial Capital Injection',
      amount: 14250000.00,
      type: 'DEBIT',
      accountId: accCash.id
    }
  })

  // Finance: Budget
  await prisma.budget.deleteMany({});
  await prisma.budget.create({
    data: {
      budgetCode: 'BDG-2023-001',
      fiscalYear: '2023/24',
      projectId: project1.id,
      totalAmount: 25000000.00,
      allocatedAmount: 25000000.00,
      utilizedAmount: 18500000.00, // 74% utilized
      status: 'APPROVED'
    }
  })
  
  await prisma.budget.create({
    data: {
      budgetCode: 'BDG-2023-002',
      fiscalYear: '2023/24',
      department: 'HR & Admin',
      totalAmount: 5000000.00,
      allocatedAmount: 5000000.00,
      utilizedAmount: 4600000.00, // 92% utilized
      status: 'APPROVED'
    }
  })

  console.log('Seed completed successfully.')
`;

newCode += parts[1];

fs.writeFileSync('prisma/seed.ts', newCode);
