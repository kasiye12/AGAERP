const fs = require('fs');
let code = fs.readFileSync('prisma/schema.prisma', 'utf8');

const strToAppend = `
// ==========================================
// PHASE 15: GENERAL SERVICE - FACILITIES (SC)
// ==========================================

model ServiceStaff {
  id              String   @id @default(uuid())
  staffCode       String   @unique
  firstName       String
  lastName        String
  role            String   // SECURITY_GUARD, CLEANER
  employmentType  String   // IN_HOUSE, OUTSOURCED
  agencyName      String?  // If outsourced
  
  status          String   @default("ACTIVE")
  
  shifts          ShiftAssignment[]
}

model ShiftAssignment {
  id              String   @id @default(uuid())
  staffId         String
  staff           ServiceStaff @relation(fields: [staffId], references: [id])
  
  location        String   // e.g. "HQ Gate 1", "Project Site A"
  shiftType       String   // DAY, NIGHT
  
  startTime       DateTime
  endTime         DateTime
  
  status          String   @default("SCHEDULED") // SCHEDULED, COMPLETED, MISSED
}
`;

code += strToAppend;
fs.writeFileSync('prisma/schema.prisma', code);
