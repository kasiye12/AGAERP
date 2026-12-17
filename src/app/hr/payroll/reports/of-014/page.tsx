import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { gregorianToEthiopian, getEthiopianPayrollMonthName } from "@/lib/ethiopianCalendar";
import { getCompanySettings } from "@/lib/companySettings";
import { OF014ClientView, SerializedOF014PayrollRecord, AvailablePeriod } from "./OF014ClientView";

export const dynamic = "force-dynamic";

interface OF014PageProps {
  searchParams?: Promise<{
    month?: string;
    year?: string;
    location?: string;
    project?: string;
    department?: string;
  }>;
}

export default async function OF014MasterPayrollReportPage(props: OF014PageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const searchParams = (await props.searchParams) || {};
  const ethNow = gregorianToEthiopian(new Date());

  // Available periods from DB
  const rawPeriods = await prisma.payrollRecord.findMany({
    select: { month: true, year: true },
    distinct: ["month", "year"],
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });

  const availablePeriods: AvailablePeriod[] = rawPeriods.map((p) => ({
    month: p.month,
    year: p.year,
    monthNameEn:
      p.month === 1
        ? "Meskerem"
        : p.month === 2
        ? "Tikimt"
        : p.month === 3
        ? "Hidar"
        : p.month === 4
        ? "Tahsas"
        : p.month === 5
        ? "Tir"
        : p.month === 6
        ? "Yekatit"
        : p.month === 7
        ? "Megabit"
        : p.month === 8
        ? "Miazia"
        : p.month === 9
        ? "Ginbot"
        : p.month === 10
        ? "Sene"
        : p.month === 11
        ? "Hamle"
        : p.month === 12
        ? "Nehase"
        : "Pagumen",
    monthNameAm: getEthiopianPayrollMonthName(p.month),
  }));

  // Resolve target month/year
  let targetMonth = searchParams.month ? parseInt(searchParams.month) : 0;
  let targetYear = searchParams.year ? parseInt(searchParams.year) : 0;

  if (!targetMonth || !targetYear) {
    if (availablePeriods.length > 0) {
      targetMonth = availablePeriods[0].month;
      targetYear = availablePeriods[0].year;
    } else {
      targetMonth = ethNow.month;
      targetYear = ethNow.year;
    }
  }

  const whereClause: any = {
    month: targetMonth,
    year: targetYear,
  };

  if (accessibleProjectIds !== null) {
    whereClause.employee = {
      OR: [
        { projectId: null },
        { projectId: { in: accessibleProjectIds } },
      ],
    };
  }

  const [rawRecords, projects, company] = await Promise.all([
    prisma.payrollRecord.findMany({
      where: whereClause,
      include: {
        employee: {
          include: {
            project: true,
          },
        },
      },
      orderBy: [
        { employee: { department: "asc" } },
        { employee: { employeeCode: "asc" } },
      ],
    }),
    prisma.project.findMany({
      select: { id: true, code: true, name: true, location: true },
      orderBy: { name: "asc" },
    }),
    getCompanySettings(),
  ]);

  const serializedRecords: SerializedOF014PayrollRecord[] = rawRecords.map((rec) => {
    const basic = Number(rec.basicSalary) || 0;
    const allowances = Number(rec.allowances) || 0;
    const nonTaxablePerDiem = Number(rec.nonTaxablePerDiem) || 0;
    const taxablePerDiemExcess = Number(rec.taxablePerDiemExcess) || 0;
    const grossEarnings = basic + allowances + taxablePerDiemExcess;
    const incomeTax = Number(rec.taxAmount) || 0;

    // POESSA Proclamation 1268/2022: 7% employee, 11% employer
    const empPension = Number(rec.employeePension) > 0
      ? Number(rec.employeePension)
      : rec.isPensionExempt
      ? 0
      : Math.round(basic * 0.07 * 100) / 100;

    const empyrPension = Number(rec.employerPension) > 0
      ? Number(rec.employerPension)
      : rec.isPensionExempt
      ? 0
      : Math.round(basic * 0.11 * 100) / 100;

    const totalPension = empPension + empyrPension;
    const loanDeduction = Number(rec.loanDeduction) || 0;
    const otherDeductions = Number(rec.deductions) || 0;
    const totalDeductions = incomeTax + empPension + loanDeduction + otherDeductions;
    const netPay = Number(rec.netPay) > 0 ? Number(rec.netPay) : Math.max(0, grossEarnings - totalDeductions);

    return {
      id: rec.id,
      employeeId: rec.employee.id,
      employeeCode: rec.employee.employeeCode,
      firstName: rec.employee.firstName,
      lastName: rec.employee.lastName,
      fullName: `${rec.employee.firstName} ${rec.employee.lastName}`.trim(),
      fullNameAm: rec.employee.nameAmharic || "",
      gender: rec.employee.gender || "Male",
      department: rec.employee.department || "General Operations",
      departmentAmharic: rec.employee.departmentAmharic || "",
      position: rec.employee.position || "Staff",
      positionAmharic: rec.employee.positionAmharic || "",
      location: rec.employee.location || "Central Operations",
      projectId: rec.employee.projectId,
      projectName: rec.employee.project?.name || "Corporate Central Logistics",
      projectCode: rec.employee.project?.code || "PRJ-HQ",
      tinNumber: rec.employee.tinNumber || "0004918274",
      pensionId: rec.employee.pensionId || "PEN-839201",
      isPensionExempt: rec.isPensionExempt,
      basicSalary: basic,
      allowances,
      nonTaxablePerDiem,
      taxablePerDiemExcess,
      perDiemDays: rec.perDiemDays || 0,
      grossEarnings,
      incomeTax,
      employeePension: empPension,
      employerPension: empyrPension,
      totalPension,
      loanDeduction,
      otherDeductions,
      totalDeductions,
      netPay,
      bankName: rec.employee.bankAccount ? "Commercial Bank of Ethiopia (CBE)" : "Cash / On-Site Pay",
      bankAccount: rec.employee.bankAccount || "Cash Distribution",
      status: rec.status || "APPROVED",
    };
  });

  const monthNameEn =
    targetMonth === 1
      ? "Meskerem"
      : targetMonth === 2
      ? "Tikimt"
      : targetMonth === 3
      ? "Hidar"
      : targetMonth === 4
      ? "Tahsas"
      : targetMonth === 5
      ? "Tir"
      : targetMonth === 6
      ? "Yekatit"
      : targetMonth === 7
      ? "Megabit"
      : targetMonth === 8
      ? "Miazia"
      : targetMonth === 9
      ? "Ginbot"
      : targetMonth === 10
      ? "Sene"
      : targetMonth === 11
      ? "Hamle"
      : targetMonth === 12
      ? "Nehase"
      : "Pagumen";

  const monthNameAm = getEthiopianPayrollMonthName(targetMonth);

  return (
    <OF014ClientView
      initialRecords={serializedRecords}
      availablePeriods={availablePeriods}
      projects={projects}
      month={targetMonth}
      year={targetYear}
      monthNameEn={monthNameEn}
      monthNameAm={monthNameAm}
      initialLocation={searchParams.location || "ALL"}
      initialDepartment={searchParams.department || "ALL"}
      initialProject={searchParams.project || "ALL"}
      companySettings={{
        companyNameEn: company.companyNameEn,
        companyNameAm: company.companyNameAm,
        tinNumber: company.tinNumber,
        vatNumber: company.vatNumber,
        address: company.address,
        phone: company.phone,
        email: company.email,
        logoUrl: company.logoUrl,
      }}
    />
  );
}
