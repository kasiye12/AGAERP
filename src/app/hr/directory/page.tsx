import { prisma } from "@/lib/prisma";
import EmployeeDirectoryClient, { SerializedEmployee } from "./EmployeeDirectoryClient";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { calculateRetirementInfo } from "@/lib/ethiopianPayrollTax";

export const dynamic = "force-dynamic";

export default async function EmployeeDirectoryPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const employeeWhere = accessibleProjectIds !== null
    ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
    : undefined;

  const [employees, distinctDepartments, distinctDivisions] = await Promise.all([
    prisma.employee.findMany({
      where: employeeWhere,
      orderBy: { employeeCode: "asc" },
      include: {
        _count: {
          select: {
            leaveRequests: true,
            medicalClaims: true,
            trainingSessions: true,
            performanceReviews: true,
            payrollRecords: true,
          },
        },
      },
    }),
    prisma.employee.findMany({
      select: { department: true },
      distinct: ["department"],
      orderBy: { department: "asc" },
    }),
    prisma.employee.findMany({
      where: { division: { not: null } },
      select: { division: true },
      distinct: ["division"],
      orderBy: { division: "asc" },
    }),
  ]);

  const departments = distinctDepartments.map((d) => d.department);
  const divisions = Array.from(
    new Set([
      "Engineering & Project Delivery Division",
      "Heavy Machinery & Fleet Logistics Division",
      "Procurement & Supply Chain Division",
      "Finance, Treasury & Commercial Division",
      "Human Capital, HSE & Corporate Services",
      ...distinctDivisions.map((d) => d.division).filter((d): d is string => Boolean(d)),
    ])
  );

  const serialized: SerializedEmployee[] = employees.map((emp) => {
    const retirementAge = Number(emp.retirementAge ?? 60);
    const retirementInfo = calculateRetirementInfo(emp.dateOfBirth, retirementAge);
    const isRetirementReached = retirementInfo.isRetirementReached;
    const isPensionExempt = isRetirementReached || Boolean(emp.isPensionExempt);
    const empRate = isPensionExempt ? 0 : Number(emp.employeePensionRate ?? 7);
    const orgRate = isPensionExempt ? 0 : Number(emp.employerPensionRate ?? 11);

    return {
      id: emp.id,
      employeeCode: emp.employeeCode,
      firstName: emp.firstName,
      lastName: emp.lastName,
      nameAmharic: emp.nameAmharic,
      gender: emp.gender,
      division: emp.division,
      department: emp.department,
      position: emp.position,
      basicSalary: Number(emp.basicSalary),
      employmentType: emp.employmentType,
      hireDate: emp.hireDate.toISOString(),
      dateOfBirth: emp.dateOfBirth ? emp.dateOfBirth.toISOString() : null,
      maritalStatus: emp.maritalStatus,
      grade: emp.grade,
      scale: emp.scale,
      tinNumber: emp.tinNumber,
      pensionId: emp.pensionId,
      bankAccount: emp.bankAccount,
      educationLevel: emp.educationLevel,
      fieldOfStudy: emp.fieldOfStudy,
      emergencyContact: emp.emergencyContact,
      status: emp.status,
      photoUrl: emp.photoUrl || null,
      isPensionExempt,
      pensionExemptReason: isRetirementReached
        ? "OVER_60"
        : emp.pensionExemptReason || null,
      hasOtherCompanyPension: Boolean(emp.hasOtherCompanyPension),
      employeePensionRate: empRate,
      employerPensionRate: orgRate,
      retirementAge,
      currentAge: retirementInfo.currentAge,
      retirementDate: retirementInfo.retirementDate,
      daysUntilRetirement: retirementInfo.daysUntilRetirement,
      isRetirementReached,
      isApproachingRetirement: retirementInfo.isApproachingRetirement,
      disciplinaryCount: emp.disciplinaryCount,
      transferCount: emp.transferCount,
      leaveRequestsCount: emp._count.leaveRequests,
      medicalClaimsCount: emp._count.medicalClaims,
    };
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Title & Mission */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          Employee Master Directory & Personnel Administration
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Central human capital registry, Grade/Scale classifications, statutory MoREV TIN and POEPA social security filings.
        </p>
      </div>

      <EmployeeDirectoryClient
        employees={serialized}
        departments={departments}
        divisions={divisions}
      />
    </div>
  );
}
