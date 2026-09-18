const fs = require('fs');
let code = fs.readFileSync('prisma/schema.prisma', 'utf8');

const strToAppend = `
// ==========================================
// PHASE 10: DOCUMENT MANAGEMENT (DAM)
// ==========================================

model DocumentRecord {
  id              String   @id @default(uuid())
  documentType    String   // e.g., CONTRACT, MANUAL, DRAWING
  classId         String
  subClassId      String?
  referenceNumber String   @unique
  issueDate       DateTime
  
  title           String
  department      String
  tags            String?  // Search terms
  
  status          String   @default("ACTIVE") // ACTIVE, ARCHIVED
  createdAt       DateTime @default(now())
}

// ==========================================
// PHASE 10: IMPORT/EXPORT OPERATION (IE)
// ==========================================

model LetterOfCredit {
  id              String   @id @default(uuid())
  lcNumber        String   @unique
  type            String   @default("LC") // LC, CAD, TT
  supplierId      String
  supplier        Supplier @relation(fields: [supplierId], references: [id])
  
  issueDate       DateTime @default(now())
  expiryDate      DateTime?
  currency        String   @default("USD")
  amount          Decimal  @db.Decimal(15, 2)
  status          String   @default("OPEN") // OPEN, AMENDED, CLOSED
  
  shipments       Shipment[]
}

model Shipment {
  id              String   @id @default(uuid())
  shipmentNumber  String   @unique
  lcId            String
  lc              LetterOfCredit @relation(fields: [lcId], references: [id])
  
  billOfLading    String?
  declarationRef  String?
  
  departureDate   DateTime?
  arrivalDate     DateTime?
  customsStatus   String   @default("PENDING") // PENDING, IN_CLEARANCE, CLEARED
  
  customsDpv      Decimal? @db.Decimal(15, 2)
}
`;

code += strToAppend;

fs.writeFileSync('prisma/schema.prisma', code);
