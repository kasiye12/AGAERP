import { prisma } from "@/lib/prisma";
import PerformanceClientView, { SerializedPerformanceReview } from "./PerformanceClientView";
import { PerformanceEmployeeOption } from "./PerformanceModals";
import { generateAppraisalNumber } from "@/lib/performanceAppraisal";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function PerformanceManagementPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const reviewWhere = accessibleProjectIds !== null
    ? { employee: { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] } }
    : undefined;

  const employeeWhere = {
    status: { in: ["ACTIVE", "ON_LEAVE"] },
    ...(accessibleProjectIds !== null
      ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
      : {}),
  };

  const [reviews, employees] = await Promise.all([
    prisma.performanceReview.findMany({
      where: reviewWhere,
      include: { employee: true },
      orderBy: { dateConducted: "desc" },
    }),
    prisma.employee.findMany({
      where: employeeWhere,
      orderBy: { employeeCode: "asc" },
    }),
  ]);

  const performanceEmployees: PerformanceEmployeeOption[] = employees.map((emp) => ({
    id: emp.id,
    employeeCode: emp.employeeCode,
    firstName: emp.firstName,
    lastName: emp.lastName,
    nameAmharic: emp.nameAmharic,
    department: emp.department,
    position: emp.position,
    grade: emp.grade,
    hireDate: emp.hireDate.toISOString().split("T")[0],
    basicSalary: Number(emp.basicSalary),
  }));

  const departments = Array.from(new Set(employees.map((e) => e.department).filter(Boolean)));

  const serializedReviews: SerializedPerformanceReview[] = reviews.map((r, index) => {
    return {
      id: r.id,
      appraisalNo: r.appraisalNo || generateAppraisalNumber(reviews.length - index),
      employeeId: r.employeeId,
      employeeCode: r.employee.employeeCode,
      employeeName: `${r.employee.firstName} ${r.employee.lastName}`,
      employeeNameAmharic: r.employee.nameAmharic,
      department: r.employee.department,
      departmentAmharic: r.employee.departmentAmharic,
      position: r.employee.position,
      positionAmharic: r.employee.positionAmharic,
      grade: r.employee.grade,
      hireDate: r.employee.hireDate.toISOString().split("T")[0],
      basicSalary: Number(r.employee.basicSalary),
      reviewPeriod: r.reviewPeriod,
      cycleType: r.cycleType,
      score: Number(r.score),
      overallRating: r.overallRating,
      qualityScore: Number(r.qualityScore),
      timelinessScore: Number(r.timelinessScore),
      safetyScore: Number(r.safetyScore),
      leadershipScore: Number(r.leadershipScore),
      resourceScore: Number(r.resourceScore),
      feedback: r.feedback,
      strengths: r.strengths,
      improvements: r.improvements,
      recommendedAction: r.recommendedAction,
      incrementPercent: r.incrementPercent ? Number(r.incrementPercent) : null,
      bonusAmount: r.bonusAmount ? Number(r.bonusAmount) : null,
      proposedGrade: r.proposedGrade,
      reviewerId: r.reviewerId,
      evaluatorName: r.evaluatorName,
      evaluatorTitle: r.evaluatorTitle,
      employeeComments: r.employeeComments,
      status: r.status,
      dateConducted: r.dateConducted.toISOString(),
    };
  });

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <PerformanceClientView
        reviews={serializedReviews}
        employees={performanceEmployees}
        departments={departments}
      />
    </div>
  );
}
