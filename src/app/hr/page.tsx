import { prisma } from "@/lib/prisma";
import { HRClientView } from "./HRClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { calculateRetirementInfo } from "@/lib/ethiopianPayrollTax";

export const dynamic = "force-dynamic";

export default async function HRPage() {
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

  const [employees, users, activeLeavesCount, activeJobsCount] = await Promise.all([
    prisma.employee.findMany({
      where: employeeWhere,
      orderBy: {
        firstName: "asc",
      },
    }),
    prisma.user.findMany({
      include: {
        role: true,
      },
      orderBy: {
        username: "asc",
      },
    }),
    prisma.leaveRequest.count({
      where: {
        status: "APPROVED",
        ...(accessibleProjectIds !== null
          ? { employee: { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] } }
          : {}),
      },
    }),
    prisma.jobPosting.count({
      where: {
        status: "OPEN",
      },
    }),
  ]);

  const totalMonthlyPayroll = employees.reduce((acc, emp) => {
    return acc + Number(emp.basicSalary || 0);
  }, 0);

  const serializedEmployees = employees.map((emp) => {
    const retirementAge = Number(emp.retirementAge ?? 60);
    const rInfo = calculateRetirementInfo(emp.dateOfBirth, retirementAge);
    return {
      id: emp.id,
      employeeCode: emp.employeeCode,
      firstName: emp.firstName,
      lastName: emp.lastName,
      gender: emp.gender || null,
      department: emp.department,
      position: emp.position,
      basicSalary: Number(emp.basicSalary || 0),
      employmentType: emp.employmentType || "PERMANENT",
      hireDate: emp.hireDate.toISOString(),
      status: emp.status,
      tinNumber: emp.tinNumber || null,
      pensionId: emp.pensionId || null,
      bankAccount: emp.bankAccount || null,
      currentAge: rInfo.currentAge,
      retirementAge,
      retirementDate: rInfo.retirementDate,
      daysUntilRetirement: rInfo.daysUntilRetirement,
      isRetirementReached: rInfo.isRetirementReached,
      isApproachingRetirement: rInfo.isApproachingRetirement,
      isPensionExempt: rInfo.isRetirementReached || Boolean(emp.isPensionExempt),
    };
  });

  const serializedUsers = users.map((u) => ({
    id: u.id,
    username: u.username,
    firstName: u.firstName || "",
    lastName: u.lastName || "",
    roleName: u.role?.name || "Viewer",
    isActive: u.isActive ?? true,
  }));

  return (
    <HRClientView
      employees={serializedEmployees}
      users={serializedUsers}
      activeLeavesCount={activeLeavesCount}
      activeJobsCount={activeJobsCount}
      totalMonthlyPayroll={totalMonthlyPayroll}
    />
  );
}
