import { PrismaClient } from "@prisma/client";
import {
  calculateWeightedAppraisalScore,
  calculateMeritCompensation,
  generateAppraisalNumber,
} from "../src/lib/performanceAppraisal";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Performance Appraisal & Merit Rating (Model PR-01) Records...");

  const employees = await prisma.employee.findMany({
    orderBy: { hireDate: "asc" },
  });

  if (employees.length === 0) {
    console.log("No employees found. Please run base seed first.");
    return;
  }

  console.log(`Found ${employees.length} employees in system.`);

  // Clean existing performance reviews to ensure clean canonical set
  await prisma.performanceReview.deleteMany();

  const appraisalDefinitions = [
    {
      empIndex: 0,
      cycleType: "ANNUAL",
      reviewPeriod: "2024 / 2016 E.C. Annual Appraisal",
      qualityScore: 4.9,
      timelinessScore: 4.7,
      safetyScore: 5.0,
      leadershipScore: 4.8,
      resourceScore: 4.6,
      feedback:
        "Exemplary leadership on the Bole Lemi Industrial Phase II project. Successfully delivered milestone structural casting 12 days ahead of CPM schedule with zero lost-time injuries (LTI). Demonstrated highest standards of drawing compliance and defect prevention.",
      strengths:
        "Deep structural engineering competence, proactive coordination with client consultants, and exemplary adherence to Ethiopian OSH directives.",
      improvements:
        "Continue mentoring site assistant engineers in advanced Primavera P6 resource leveling.",
      recommendedAction: "PROMOTION",
      proposedGrade: "Lead Project Resident Engineer (Grade VIII)",
      evaluatorName: "Eng. Dawit Tadesse",
      evaluatorTitle: "General Project Director",
      employeeComments:
        "I am grateful for the recognition and support of the executive management. Committed to maintaining peak quality on all ongoing road and bridge packages.",
    },
    {
      empIndex: 1,
      cycleType: "ANNUAL",
      reviewPeriod: "2024 / 2016 E.C. Annual Appraisal",
      qualityScore: 4.4,
      timelinessScore: 4.2,
      safetyScore: 4.5,
      leadershipScore: 4.0,
      resourceScore: 3.9,
      feedback:
        "Solid technical performance in materials QA/QC. Consistently executed ASTM/EBCS cylinder compressive strength tests and asphalt batch inspections with zero compromise on quality standards.",
      strengths:
        "Thoroughness in site laboratory documentation, prompt test submittals, and strict aggregate screening.",
      improvements:
        "Enhance inter-departmental communication with batch plant operators during peak pours.",
      recommendedAction: "SALARY_INCREMENT",
      proposedGrade: null,
      evaluatorName: "Ato Kassahun Tsegaye",
      evaluatorTitle: "QA/QC Manager",
      employeeComments:
        "Evaluation accurately reflects laboratory deliverables. I look forward to leading the geotechnical sampling initiative.",
    },
    {
      empIndex: 2,
      cycleType: "ANNUAL",
      reviewPeriod: "2024 / 2016 E.C. Annual Appraisal",
      qualityScore: 4.1,
      timelinessScore: 4.0,
      safetyScore: 4.6,
      leadershipScore: 3.8,
      resourceScore: 4.2,
      feedback:
        "Maintained high mechanical availability across heavy earthmoving equipment (Caterpillar 336D, Komatsu D85, Bomag rollers). Successfully lowered site fuel idling rates by 14% through operator monitoring.",
      strengths:
        "Preventive maintenance scheduling, hydraulic diagnostic troubleshooting, and strict workshop safety protocols.",
      improvements:
        "Implement electronic inventory tagging for spare parts in the central store.",
      recommendedAction: "SALARY_INCREMENT",
      proposedGrade: null,
      evaluatorName: "Eng. Berhanu Haile",
      evaluatorTitle: "Plant & Equipment Director",
      employeeComments:
        "Appreciate the acknowledgment of fuel optimization results. Will continue prioritizing zero-breakdown site operations.",
    },
    {
      empIndex: 3,
      cycleType: "ANNUAL",
      reviewPeriod: "2024 / 2016 E.C. Annual Appraisal",
      qualityScore: 3.8,
      timelinessScore: 3.5,
      safetyScore: 3.7,
      leadershipScore: 3.4,
      resourceScore: 3.6,
      feedback:
        "Reliable measurement sheets, interim payment certificate (IPC) preparation, and subcontractor take-offs. Met essential contract milestones with acceptable accuracy.",
      strengths:
        "Precise BoQ bar bending schedules, diligent site leveling measurements, and good arithmetic accuracy.",
      improvements:
        "Accelerate IPC dispute resolution with consultant quantity surveyors to prevent cashflow delays.",
      recommendedAction: "CONTRACT_RENEWAL",
      proposedGrade: null,
      evaluatorName: "Ato Yonas Tesfaye",
      evaluatorTitle: "Commercial & Quantity Surveying Head",
      employeeComments:
        "Agreed with evaluation. Will streamline IPC measurement reconciliations with the supervising consultant.",
    },
    {
      empIndex: 4,
      cycleType: "MID_YEAR",
      reviewPeriod: "2024 H1 Mid-Year Review",
      qualityScore: 3.4,
      timelinessScore: 3.6,
      safetyScore: 3.5,
      leadershipScore: 3.2,
      resourceScore: 3.3,
      feedback:
        "Diligent execution of site logistics, dispatching dump trucks and ready-mix transit mixers to pouring zones. Handled shift handovers conscientiously.",
      strengths:
        "Punctual attendance, dependable shift logbooks, and prompt incident alerts.",
      improvements:
        "Better route planning to prevent truck queuing at central batching plant.",
      recommendedAction: "CONTRACT_RENEWAL",
      proposedGrade: null,
      evaluatorName: "W/ro Selamawit Alemu",
      evaluatorTitle: "Operations Coordinator",
      employeeComments:
        "Will coordinate closely with plant batchers to eliminate delivery choke points.",
    },
    {
      empIndex: 5,
      cycleType: "PROBATION",
      reviewPeriod: "6-Month Probationary Evaluation",
      qualityScore: 2.6,
      timelinessScore: 2.5,
      safetyScore: 3.1,
      leadershipScore: 2.8,
      resourceScore: 2.5,
      feedback:
        "Junior CAD drafting deliverables have shown repetitive revision markups and delayed structural drawing submittals. Requires closer supervision and formal training.",
      strengths:
        "Courteous team demeanor and willingness to learn basic Revit modeling.",
      improvements:
        "Significant improvement needed in rebar detailing accuracy and drafting speed to meet site submittal deadlines.",
      recommendedAction: "PIP_TRAINING",
      proposedGrade: null,
      evaluatorName: "Eng. Michael Girma",
      evaluatorTitle: "Chief Design Engineer",
      employeeComments:
        "I accept the feedback and welcome the structured CAD training plan to improve my drafting velocity.",
    },
  ];

  for (let i = 0; i < appraisalDefinitions.length; i++) {
    const def = appraisalDefinitions[i];
    const employee = employees[def.empIndex % employees.length];
    const appraisalNo = generateAppraisalNumber(i + 1);

    const scoring = calculateWeightedAppraisalScore({
      qualityScore: def.qualityScore,
      timelinessScore: def.timelinessScore,
      safetyScore: def.safetyScore,
      leadershipScore: def.leadershipScore,
      resourceScore: def.resourceScore,
    });

    const merit = calculateMeritCompensation(
      Number(employee.basicSalary),
      scoring.overallScore
    );

    const review = await prisma.performanceReview.create({
      data: {
        employeeId: employee.id,
        appraisalNo,
        reviewPeriod: def.reviewPeriod,
        cycleType: def.cycleType,
        score: scoring.overallScore,
        overallRating: scoring.ratingBracket.rating,
        qualityScore: def.qualityScore,
        timelinessScore: def.timelinessScore,
        safetyScore: def.safetyScore,
        leadershipScore: def.leadershipScore,
        resourceScore: def.resourceScore,
        feedback: def.feedback,
        strengths: def.strengths,
        improvements: def.improvements,
        recommendedAction: def.recommendedAction,
        incrementPercent: merit.incrementPercent,
        bonusAmount: merit.bonusAmount,
        proposedGrade: def.proposedGrade,
        reviewerId: "REV-SYSTEM-ADMIN",
        evaluatorName: def.evaluatorName,
        evaluatorTitle: def.evaluatorTitle,
        employeeComments: def.employeeComments,
        status: "APPROVED",
        dateConducted: new Date(2024, 7, 15 - i * 3),
      },
    });

    console.log(
      `✓ Created ${appraisalNo} for ${employee.firstName} ${employee.lastName}: Score ${scoring.overallScore}/5.0 (${scoring.ratingBracket.rating}) - ${def.recommendedAction}`
    );
  }

  console.log("Performance appraisal seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error seeding performance reviews:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
