const fs = require('fs');
let code = fs.readFileSync('prisma/schema.prisma', 'utf8');

const strToAppend = `
// ==========================================
// PHASE 12: BUSINESS INTELLIGENCE (BI)
// ==========================================

model SystemAlert {
  id              String   @id @default(uuid())
  title           String
  description     String
  severity        String   @default("WARNING") // INFO, WARNING, CRITICAL
  category        String   // PROJECT_RISK, COST_OVERRUN, SCHEDULE_DELAY
  
  isRead          Boolean  @default(false)
  createdAt       DateTime @default(now())
  
  projectId       String?
  project         Project? @relation(fields: [projectId], references: [id])
}

// ==========================================
// PHASE 12: GENERAL SERVICE - HEALTH (GS-SH)
// ==========================================

model HealthFacility {
  id              String   @id @default(uuid())
  facilityCode    String   @unique
  name            String
  type            String   // HOSPITAL, CLINIC, INSURER
  location        String
  contactNumber   String?
  
  status          String   @default("APPROVED") // APPROVED, SUSPENDED
  
  medicalClaims   MedicalClaim[]
}

model MedicalClaim {
  id              String   @id @default(uuid())
  claimNumber     String   @unique
  
  employeeId      String
  employee        Employee @relation(fields: [employeeId], references: [id])
  
  facilityId      String
  facility        HealthFacility @relation(fields: [facilityId], references: [id])
  
  claimType       String   // REIMBURSEMENT, WORKPLACE_ACCIDENT, REFERRAL
  description     String
  amountClaimed   Decimal  @db.Decimal(10, 2)
  amountApproved  Decimal? @db.Decimal(10, 2)
  
  incidentDate    DateTime
  filingDate      DateTime @default(now())
  
  status          String   @default("SUBMITTED") // SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED
}
`;

code += strToAppend;
fs.writeFileSync('prisma/schema.prisma', code);
