const fs = require('fs');
let code = fs.readFileSync('prisma/schema.prisma', 'utf8');

const strToAppend = `
// ==========================================
// PHASE 14: HR DEEP DIVE (LM, TD, PM, RM)
// ==========================================

model LeaveRequest {
  id              String   @id @default(uuid())
  employeeId      String
  employee        Employee @relation(fields: [employeeId], references: [id])
  
  leaveType       String   // ANNUAL, SICK, MATERNITY, UNPAID
  startDate       DateTime
  endDate         DateTime
  reason          String?
  
  status          String   @default("PENDING") // PENDING, APPROVED, REJECTED
  appliedAt       DateTime @default(now())
}

model TrainingSession {
  id              String   @id @default(uuid())
  title           String
  description     String?
  trainer         String
  date            DateTime
  durationHours   Int
  
  attendees       Employee[] @relation("EmployeeTrainings")
}

model PerformanceReview {
  id              String   @id @default(uuid())
  employeeId      String
  employee        Employee @relation(fields: [employeeId], references: [id])
  
  reviewPeriod    String   // e.g. "Q3 2023", "Annual 2023"
  score           Decimal  @db.Decimal(3, 1) // e.g. 4.5 out of 5
  feedback        String
  reviewerId      String   // ID of the manager
  
  dateConducted   DateTime @default(now())
}

model JobPosting {
  id              String   @id @default(uuid())
  title           String
  department      String
  location        String
  description     String
  requirements    String
  
  status          String   @default("OPEN") // OPEN, CLOSED, CANCELLED
  postedDate      DateTime @default(now())
  closingDate     DateTime?
  
  applicants      Applicant[]
}

model Applicant {
  id              String   @id @default(uuid())
  jobPostingId    String
  jobPosting      JobPosting @relation(fields: [jobPostingId], references: [id])
  
  firstName       String
  lastName        String
  email           String
  phone           String?
  resumeUrl       String?
  
  status          String   @default("NEW") // NEW, INTERVIEWING, OFFERED, HIRED, REJECTED
  appliedAt       DateTime @default(now())
}
`;

code += strToAppend;
fs.writeFileSync('prisma/schema.prisma', code);
