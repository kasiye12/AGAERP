const fs = require('fs');
let code = fs.readFileSync('prisma/schema.prisma', 'utf8');

const employeeOriginal = `model Employee {
  id              String   @id @default(uuid())
  employeeCode    String   @unique
  firstName       String
  lastName        String
  gender          String?
  dateOfBirth     DateTime?
  hireDate        DateTime
  department      String
  position        String
  basicSalary     Decimal  @db.Decimal(10, 2)
  status          String   @default("ACTIVE") // ACTIVE, ON_LEAVE, TERMINATED
}`;

const employeeNew = `model Employee {
  id              String   @id @default(uuid())
  employeeCode    String   @unique
  firstName       String
  lastName        String
  gender          String?
  dateOfBirth     DateTime?
  hireDate        DateTime
  department      String
  position        String
  basicSalary     Decimal  @db.Decimal(10, 2)
  status          String   @default("ACTIVE") // ACTIVE, ON_LEAVE, TERMINATED

  // Phase 7 Additions (HR-ER & HR-OM)
  grade           String?
  scale           String?
  tinNumber       String?
  pensionId       String?
  employmentType  String   @default("PERMANENT") // PERMANENT, TEMPORARY, APPRENTICE
  maritalStatus   String?
  emergencyContact String?
  educationLevel  String?
  fieldOfStudy    String?
  disciplinaryCount Int      @default(0)
  transferCount   Int      @default(0)
  bankAccount     String?
}`;

code = code.replace(employeeOriginal, employeeNew);

code += `\n// ==========================================
// PHASE 7: CONTRACT ADMINISTRATION (Bids)
// ==========================================

model BidProposal {
  id              String   @id @default(uuid())
  bidCode         String   @unique
  clientName      String
  projectName     String
  submissionDate  DateTime
  status          String   @default("PREPARATION") // PREPARATION, SUBMITTED, WON, LOST
  
  boqAmount       Decimal? @db.Decimal(15, 2) // Financial Proposal
  bankGuarantee   Boolean  @default(false)
  technicalPass   Boolean  @default(false)
  siteVisitDone   Boolean  @default(false)

  createdAt       DateTime @default(now())
}
`;

fs.writeFileSync('prisma/schema.prisma', code);
