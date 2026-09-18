const fs = require('fs');
let code = fs.readFileSync('prisma/schema.prisma', 'utf8');

const budgetOriginal = `model Budget {
  id              String   @id @default(uuid())
  project         Project  @relation(fields: [projectId], references: [id])
  projectId       String
  totalAmount     Decimal  @db.Decimal(15, 2)
  allocatedAmount Decimal  @db.Decimal(15, 2)
  status          String   @default("DRAFT") // DRAFT, APPROVED, REVISED
}`;

const budgetNew = `model Budget {
  id              String   @id @default(uuid())
  project         Project  @relation(fields: [projectId], references: [id])
  projectId       String
  
  // Phase 8 Additions
  budgetCode      String   @unique @default(uuid())
  fiscalYear      String
  department      String?
  totalAmount     Decimal  @db.Decimal(15, 2)
  allocatedAmount Decimal  @db.Decimal(15, 2)
  utilizedAmount  Decimal  @db.Decimal(15, 2) @default(0.00)
  status          String   @default("DRAFT") // DRAFT, APPROVED, REVISED
}`;

code = code.replace(budgetOriginal, budgetNew);

code += `\n// ==========================================
// PHASE 8: FINANCE & GENERAL LEDGER (BF-GL)
// ==========================================

model Account {
  id              String   @id @default(uuid())
  accountCode     String   @unique // e.g., 1000-01-00-00 (Company-Dept-Account-Sub)
  name            String
  type            String   // ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE
  isActive        Boolean  @default(true)
  
  journalLines    JournalLine[]
}

model JournalEntry {
  id              String   @id @default(uuid())
  entryNumber     String   @unique
  date            DateTime
  description     String
  status          String   @default("DRAFT") // DRAFT, POSTED
  currency        String   @default("ETB")
  exchangeRate    Decimal  @db.Decimal(10, 4) @default(1.0000)
  
  lines           JournalLine[]
  createdAt       DateTime @default(now())
}

model JournalLine {
  id              String   @id @default(uuid())
  journal         JournalEntry @relation(fields: [journalId], references: [id])
  journalId       String
  account         Account  @relation(fields: [accountId], references: [id])
  accountId       String
  
  debit           Decimal  @db.Decimal(15, 2) @default(0.00)
  credit          Decimal  @db.Decimal(15, 2) @default(0.00)
  
  // Dimensional tags
  projectId       String?
  department      String?
}

// ==========================================
// PHASE 8: FLEET MANAGEMENT (FM-VA & FM-VD)
// ==========================================

model Vehicle {
  id              String   @id @default(uuid())
  plateNumber     String   @unique
  make            String
  model           String
  year            Int
  chassisNumber   String?
  fuelType        String   @default("DIESEL")
  status          String   @default("ACTIVE") // ACTIVE, MAINTENANCE, RETIRED
  
  dispatches      FleetDispatch[]
}

model FleetDispatch {
  id              String   @id @default(uuid())
  dispatchCode    String   @unique
  vehicle         Vehicle  @relation(fields: [vehicleId], references: [id])
  vehicleId       String
  
  driverName      String
  date            DateTime
  destination     String
  startMileage    Decimal  @db.Decimal(10, 2)
  endMileage      Decimal? @db.Decimal(10, 2)
  fuelConsumed    Decimal? @db.Decimal(10, 2)
  status          String   @default("IN_TRANSIT") // IN_TRANSIT, COMPLETED
}
`;

fs.writeFileSync('prisma/schema.prisma', code);
