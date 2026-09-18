const fs = require('fs');
let code = fs.readFileSync('prisma/schema.prisma', 'utf8');

const strToAppend = `
// ==========================================
// PHASE 8: BUDGET CONTROL (BF-BC)
// ==========================================

model Budget {
  id              String   @id @default(uuid())
  budgetCode      String   @unique
  fiscalYear      String
  department      String?
  totalAmount     Decimal  @db.Decimal(15, 2)
  allocatedAmount Decimal  @db.Decimal(15, 2)
  utilizedAmount  Decimal  @db.Decimal(15, 2) @default(0.00)
  status          String   @default("DRAFT") // DRAFT, APPROVED, REVISED
  
  projectId       String?
  project         Project? @relation(fields: [projectId], references: [id])
}
`;

code += strToAppend;

fs.writeFileSync('prisma/schema.prisma', code);
