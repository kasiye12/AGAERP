const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const splitStr = "  console.log('Seed completed successfully.')";
const parts = code.split(splitStr);

let newCode = parts[0] + `
  // =====================================
  // PHASE 14 SEED DATA (HR Deep Dive)
  // =====================================

  await prisma.applicant.deleteMany({});
  await prisma.jobPosting.deleteMany({});
  await prisma.performanceReview.deleteMany({});
  await prisma.leaveRequest.deleteMany({});
  await prisma.trainingSession.deleteMany({});
  
  if (emp1) {
    await prisma.leaveRequest.create({
      data: {
        employeeId: emp1.id,
        leaveType: 'ANNUAL',
        startDate: new Date('2023-12-20'),
        endDate: new Date('2024-01-05'),
        reason: 'End of year vacation',
        status: 'APPROVED'
      }
    });

    await prisma.performanceReview.create({
      data: {
        employeeId: emp1.id,
        reviewPeriod: 'Annual 2023',
        score: 4.5,
        feedback: 'Excellent leadership on the Bridge project. Exceeded safety KPIs.',
        reviewerId: 'admin-user-id'
      }
    });
  }

  const job = await prisma.jobPosting.create({
    data: {
      title: 'Senior Civil Engineer',
      department: 'Engineering',
      location: 'Addis Ababa HQ',
      description: 'We are looking for an experienced Civil Engineer to lead large scale structural projects.',
      requirements: 'BSc in Civil Engineering, 10+ years experience, Professional License.',
      status: 'OPEN'
    }
  });

  await prisma.applicant.create({
    data: {
      jobPostingId: job.id,
      firstName: 'Abebe',
      lastName: 'Kebede',
      email: 'abebe.k@email.com',
      phone: '+251 911 234 567',
      status: 'INTERVIEWING'
    }
  });

  console.log('Seed completed successfully.')
`;

newCode += parts[1];
fs.writeFileSync('prisma/seed.ts', newCode);
