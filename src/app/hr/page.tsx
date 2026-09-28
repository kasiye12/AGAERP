import { prisma } from "@/lib/prisma";
import { HRClientView } from "./HRClientView";

export const dynamic = "force-dynamic";

export default async function HRPage() {
  const [employees, users, activeLeavesCount, activeJobsCount] = await Promise.all([
    prisma.employee.findMany({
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

  const serializedEmployees = employees.map((emp) => ({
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
  }));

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
