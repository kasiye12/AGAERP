import { prisma } from "@/lib/prisma";
import PayrollClientView, { SerializedPayrollRecord } from "./PayrollClientView";

export const dynamic = "force-dynamic";

interface PayrollPageProps {
  searchParams?: Promise<{
    month?: string;
    year?: string;
  }>;
}

export default async function PayrollPage(props: PayrollPageProps) {
  const searchParams = await props.searchParams;
  const currentMonth = searchParams?.month
    ? parseInt(searchParams.month)
    : new Date().getMonth() + 1;
  const currentYear = searchParams?.year
    ? parseInt(searchParams.year)
    : new Date().getFullYear();

  const [payrolls, employees, projects, workLocations] = await Promise.all([
    prisma.payrollRecord.findMany({
      where: {
        month: currentMonth,
        year: currentYear,
      },
      include: {
        employee: {
          include: {
            project: true,
          },
        },
      },
      orderBy: {
        employee: { employeeCode: "asc" },
      },
    }),
    prisma.employee.findMany({
      where: { status: "ACTIVE" },
      select: { department: true, location: true, employmentType: true },
    }),
    prisma.project.findMany({
      select: { id: true, code: true, name: true, location: true },
      orderBy: { code: "asc" },
    }),
    prisma.workLocation.findMany({
      select: { id: true, code: true, name: true, locationType: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const departments = Array.from(new Set(employees.map((e) => e.department))).sort();
  const availableProjects = projects.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
    location: p.location,
  }));
  const availableLocations = Array.from(
    new Set([
      ...workLocations.map((w) => w.name),
      ...employees.map((e) => e.location).filter(Boolean) as string[],
    ])
  ).sort();

  const serialized: SerializedPayrollRecord[] = payrolls.map((pr) => {
    const basic = Number(pr.basicSalary);
    const allowances = Number(pr.allowances);
    const grossEarnings = basic + allowances;
    const taxAmount = Number(pr.taxAmount);
    const employeePension = Number(pr.deductions); // 7%
    const employerPension = Math.round(basic * 0.11 * 100) / 100; // 11%
    const totalPension = Math.round((employeePension + employerPension) * 100) / 100; // 18%
    const netPay = Number(pr.netPay);

    return {
      id: pr.id,
      employeeId: pr.employeeId,
      employeeCode: pr.employee.employeeCode,
      employeeName: `${pr.employee.firstName} ${pr.employee.lastName}`,
      department: pr.employee.department,
      position: pr.employee.position,
      bankAccount: pr.employee.bankAccount,
      tinNumber: pr.employee.tinNumber,
      pensionId: pr.employee.pensionId,
      basicSalary: basic,
      allowances,
      grossEarnings,
      taxAmount,
      employeePension,
      employerPension,
      totalPension,
      netPay,
      status: pr.status,
      employmentType: pr.employee.employmentType || "PERMANENT",
      location: pr.employee.location || "TNT Head Office - Addis Ababa",
      projectId: pr.employee.projectId,
      projectName: pr.employee.project?.name || null,
    };
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <PayrollClientView
        month={currentMonth}
        year={currentYear}
        payrolls={serialized}
        departments={departments}
        projects={availableProjects}
        locations={availableLocations}
      />
    </div>
  );
}
