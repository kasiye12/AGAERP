const fs = require('fs');
let code = fs.readFileSync('prisma/schema.prisma', 'utf8');

const strToAppend = `
// ==========================================
// PHASE 11: AUDIT & SUPERVISION (AS)
// ==========================================

model AuditPlan {
  id              String   @id @default(uuid())
  title           String
  purpose         String
  scope           String
  targetDepartment String
  
  startDate       DateTime
  endDate         DateTime
  
  status          String   @default("PLANNED") // PLANNED, IN_PROGRESS, COMPLETED
  
  findings        AuditFinding[]
}

model AuditFinding {
  id              String   @id @default(uuid())
  auditPlanId     String
  auditPlan       AuditPlan @relation(fields: [auditPlanId], references: [id])
  
  findingCode     String   @unique
  description     String
  severity        String   @default("MEDIUM") // LOW, MEDIUM, HIGH, CRITICAL
  
  correctiveAction String?
  isResolved      Boolean  @default(false)
  
  // Link to Subcontract Payment if it's a financial audit finding
  paymentCertId   String?
  paymentCert     PaymentCertificate? @relation(fields: [paymentCertId], references: [id])
}

// ==========================================
// PHASE 11: FIXED ASSET MANAGEMENT (FA)
// ==========================================

model FixedAsset {
  id              String   @id @default(uuid())
  assetCode       String   @unique // e.g. TNT-0001
  name            String
  category        String   // IMMOVABLE, MOVABLE, LEASED
  subCategory     String?  // BUILDING, VEHICLE, FURNITURE
  
  originalCost    Decimal  @db.Decimal(15, 2)
  salvageValue    Decimal? @db.Decimal(15, 2)
  usefulLifeYears Int?
  
  purchaseDate    DateTime
  serviceStart    DateTime?
  
  location        String?
  custodian       String?  // Person or Dept in charge
  ownershipType   String   @default("TNT") // TNT, LEASED, CONTRACT
  
  status          String   @default("ACTIVE") // ACTIVE, IDLE, DISPOSED, MAINTENANCE
  
  // Optional link to Equipment for physical tracking of machinery
  equipmentId     String?  @unique
  equipment       Equipment? @relation(fields: [equipmentId], references: [id])
}
`;

code += strToAppend;
fs.writeFileSync('prisma/schema.prisma', code);
