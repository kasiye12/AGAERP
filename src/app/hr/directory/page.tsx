import { prisma } from "@/lib/prisma";
import EmployeeDirectoryClient, { SerializedEmployee } from "./EmployeeDirectoryClient";

export const dynamic = "force-dynamic";

export default async function EmployeeDirectoryPage() {
  const [employees, distinctDepartments] = await Promise.all([
    prisma.employee.findMany({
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
  ]);

  const departments = distinctDepartments.map((d) => d.department);

  const serialized: SerializedEmployee[] = employees.map((emp) => ({
    id: emp.id,
    employeeCode: emp.employeeCode,
    firstName: emp.firstName,
    lastName: emp.lastName,
    gender: emp.gender,
    department: emp.department,
    position: emp.position,
    basicSalary: Number(emp.basicSalary),
    employmentType: emp.employmentType,
    hireDate: emp.hireDate.toISOString(),
    grade: emp.grade,
    scale: emp.scale,
    tinNumber: emp.tinNumber,
    pensionId: emp.pensionId,
    bankAccount: emp.bankAccount,
    educationLevel: emp.educationLevel,
    fieldOfStudy: emp.fieldOfStudy,
    emergencyContact: emp.emergencyContact,
    status: emp.status,
    disciplinaryCount: emp.disciplinaryCount,
    transferCount: emp.transferCount,
    leaveRequestsCount: emp._count.leaveRequests,
    medicalClaimsCount: emp._count.medicalClaims,
  }));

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
      />
    </div>
  );
}
