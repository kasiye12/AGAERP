import { prisma } from "@/lib/prisma";
import PayrollClientView, { SerializedPayrollRecord } from "./PayrollClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { gregorianToEthiopian } from "@/lib/ethiopianCalendar";

export const dynamic = "force-dynamic";

interface PayrollPageProps {
  searchParams?: Promise<{
    month?: string;
    year?: string;
  }>;
}

export default async function PayrollPage(props: PayrollPageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const searchParams = await props.searchParams;
  const ethNow = gregorianToEthiopian(new Date());

  const currentMonth = searchParams?.month
    ? parseInt(searchParams.month)
    : ethNow.month;
  const currentYear = searchParams?.year
    ? parseInt(searchParams.year)
    : ethNow.year;

  // Previous Month for Month-over-Month Reconciliation (ወርሃዊ ማስታረቂያ)
  const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
  const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;

  const payrollWhere = {
    month: currentMonth,
    year: currentYear,
    ...(accessibleProjectIds !== null
      ? {
          employee: {
            OR: [
              { projectId: null },
              { projectId: { in: accessibleProjectIds } },
            ],
          },
        }
      : {}),
  };

  const prevPayrollWhere = {
    month: prevMonth,
    year: prevYear,
    ...(accessibleProjectIds !== null
      ? {
          employee: {
            OR: [
              { projectId: null },
              { projectId: { in: accessibleProjectIds } },
            ],
          },
        }
      : {}),
  };

  const projectWhere = accessibleProjectIds !== null
    ? { id: { in: accessibleProjectIds } }
    : undefined;

  const [payrolls, prevPayrolls, employees, projects, workLocations, existingVoucher, pendingTimesheets, companySetting] = await Promise.all([
    prisma.payrollRecord.findMany({
      where: payrollWhere,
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
    prisma.payrollRecord.findMany({
      where: prevPayrollWhere,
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
      where: {
        status: "ACTIVE",
        ...(accessibleProjectIds !== null
          ? {
              OR: [
                { projectId: null },
                { projectId: { in: accessibleProjectIds } },
              ],
            }
          : {}),
      },
      select: { department: true, location: true, employmentType: true },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, code: true, name: true, location: true },
      orderBy: { code: "asc" },
    }),
    prisma.workLocation.findMany({
      select: { id: true, code: true, name: true, locationType: true },
      orderBy: { name: "asc" },
    }),
    prisma.transaction.findFirst({
      where: {
        reference: `JV-PR-${currentYear}-${String(currentMonth).padStart(2, "0")}`,
      },
      select: {
        id: true,
        reference: true,
        transactionDate: true,
      },
    }),
    prisma.timeSheet.findMany({
      where: {
        month: currentMonth,
        year: currentYear,
        status: "APPROVED",
        syncedToPayroll: false,
      },
      select: {
        id: true,
        timesheetNo: true,
        employeeId: true,
        grossOtPay: true,
        totalOtHours: true,
      },
    }),
    prisma.companySetting.findFirst(),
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

  const pendingTimesheetsCount = pendingTimesheets.length;
  const pendingTimesheetsTotalOt = pendingTimesheets.reduce(
    (sum, ts) => sum + Number(ts.grossOtPay || 0),
    0
  );

  const timesheetOtByEmployeeId: Record<
    string,
    {
      timesheetId: string;
      timesheetNo: string;
      grossOtPay: number;
      totalOtHours: number;
    }
  > = {};
  for (const ts of pendingTimesheets) {
    timesheetOtByEmployeeId[ts.employeeId] = {
      timesheetId: ts.id,
      timesheetNo: ts.timesheetNo,
      grossOtPay: Number(ts.grossOtPay) || 0,
      totalOtHours: Number(ts.totalOtHours) || 0,
    };
  }

  const serialized: SerializedPayrollRecord[] = payrolls.map((pr) => {
    const basic = Number(pr.basicSalary);
    const allowances = Number(pr.allowances);
    const grossEarnings = basic + allowances;
    const taxAmount = Number(pr.taxAmount);
    const loanDeduction = Number(pr.loanDeduction || 0);
    // pr.deductions stores employeePension + loanDeduction
    const employeePension = Math.max(0, Math.round((Number(pr.deductions) - loanDeduction) * 100) / 100);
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
      loanDeduction: Number(pr.loanDeduction || 0),
      netPay,
      status: pr.status,
      employmentType: pr.employee.employmentType || "PERMANENT",
      location: pr.employee.location || "Head Office - Addis Ababa",
      projectId: pr.employee.projectId,
      projectName: pr.employee.project?.name || null,
      pendingTimesheet: timesheetOtByEmployeeId[pr.employeeId] || null,
    };
  });

  const serializedPrev: SerializedPayrollRecord[] = prevPayrolls.map((pr) => {
    const basic = Number(pr.basicSalary);
    const allowances = Number(pr.allowances);
    const grossEarnings = basic + allowances;
    const taxAmount = Number(pr.taxAmount);
    const loanDeduction = Number(pr.loanDeduction || 0);
    const employeePension = Math.max(0, Math.round((Number(pr.deductions) - loanDeduction) * 100) / 100);
    const employerPension = Math.round(basic * 0.11 * 100) / 100;
    const totalPension = Math.round((employeePension + employerPension) * 100) / 100;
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
      loanDeduction,
      netPay,
      status: pr.status,
      employmentType: pr.employee.employmentType || "PERMANENT",
      location: pr.employee.location || "Head Office - Addis Ababa",
      projectId: pr.employee.projectId,
      projectName: pr.employee.project?.name || null,
      pendingTimesheet: null,
    };
  });

  const companyInfo = {
    nameEn: companySetting?.companyNameEn || "AGA CONSTRUCTION & ENGINEERING ENTERPRISE",
    nameAm: companySetting?.companyNameAm || "አጋ ኮንስትራክሽን እና ኢንጂነሪንግ ኢንተርፕራይዝ",
    tinNumber: companySetting?.tinNumber || "0048192841",
    address: companySetting?.address || "Bole Sub-City, Addis Ababa, Ethiopia",
    phone: companySetting?.phone || "+251 11-663-12-60 / +251 11-662-00-86",
    logoUrl: companySetting?.logoUrl || "/images/company/aga-logo.png",
    defaultSignatoryName: companySetting?.defaultSignatoryName || "ኢንጂነር ተስፋዬ ወልዴ",
    defaultSignatoryTitle: companySetting?.defaultSignatoryTitle || "ዋና ሥራ አስኪያጅ (General Manager)",
    hrSignatoryName: companySetting?.hrSignatoryName || "አቶ አበበ ከበደ",
    hrSignatoryTitle: companySetting?.hrSignatoryTitle || "የሰው ኃይል አስተዳደርና ልማት መምሪያ ኃላፊ (HR Director)",
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <PayrollClientView
        month={currentMonth}
        year={currentYear}
        payrolls={serialized}
        departments={departments}
        projects={availableProjects}
        locations={availableLocations}
        isPostedToGL={!!existingVoucher}
        postedVoucherRef={existingVoucher?.reference || null}
        postedVoucherDate={existingVoucher?.transactionDate ? existingVoucher.transactionDate.toISOString() : null}
        pendingTimesheetsCount={pendingTimesheetsCount}
        pendingTimesheetsTotalOt={pendingTimesheetsTotalOt}
        prevPayrolls={serializedPrev}
        prevMonth={prevMonth}
        prevYear={prevYear}
        companyInfo={companyInfo}
      />
    </div>
  );
}
