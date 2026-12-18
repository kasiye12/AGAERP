import { prisma } from "@/lib/prisma";
import PayrollClientView from "./PayrollClientView";
import { SerializedPayrollRecord, PayrollRetirementAlert } from "./types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { gregorianToEthiopian } from "@/lib/ethiopianCalendar";
import { getCompanySettings } from "@/lib/companySettings";
import { calculateEmployeeAge, calculateRetirementInfo } from "@/lib/ethiopianPayrollTax";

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

  const [payrolls, prevPayrolls, employees, projects, workLocations, existingVoucher, pendingTimesheets, perDiemClaimsRaw, companySetting] = await Promise.all([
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
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        basicSalary: true,
        department: true,
        position: true,
        location: true,
        employmentType: true,
        projectId: true,
        dateOfBirth: true,
        retirementAge: true,
        isPensionExempt: true,
        employeePensionRate: true,
        employerPensionRate: true,
      },
      orderBy: { employeeCode: "asc" },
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
    prisma.perDiemClaim.findMany({
      where: {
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
      },
      include: {
        employee: {
          select: {
            employeeCode: true,
            firstName: true,
            lastName: true,
            nameAmharic: true,
            department: true,
            departmentAmharic: true,
            position: true,
            positionAmharic: true,
            basicSalary: true,
            location: true,
          },
        },
        project: { select: { name: true, code: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    getCompanySettings(),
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
    const perDiemAllowance = Number((pr as any).perDiemAllowance || 0);
    const nonTaxablePerDiem = Number((pr as any).nonTaxablePerDiem ?? perDiemAllowance);
    const taxablePerDiemExcess = Number((pr as any).taxablePerDiemExcess || 0);
    const grossEarnings = basic + allowances + perDiemAllowance;
    const taxAmount = Number(pr.taxAmount);
    const loanDeduction = Number(pr.loanDeduction || 0);

    // Evaluate Employee Age under applicable retirement age (default 60)
    const retirementAge = Number(pr.employee.retirementAge ?? 60);
    const retirementInfo = calculateRetirementInfo(pr.employee.dateOfBirth, retirementAge);
    const employeeAge = retirementInfo.currentAge ?? calculateEmployeeAge(pr.employee.dateOfBirth);
    const isOver60 = retirementInfo.isRetirementReached || (employeeAge !== null && employeeAge >= retirementAge);
    const hasOtherCompanyPension = Boolean(pr.employee.hasOtherCompanyPension);

    const configuredEmpRate = Number(
      (pr as any).employeePensionRate ?? pr.employee.employeePensionRate ?? 7
    );
    const configuredEmpyrRate = Number(
      (pr as any).employerPensionRate ?? pr.employee.employerPensionRate ?? 11
    );

    const rawEmpPension =
      pr.employeePension !== null && pr.employeePension !== undefined
        ? Number(pr.employeePension)
        : Math.max(0, Math.round((Number(pr.deductions) - loanDeduction) * 100) / 100);
    const rawEmpyrPension =
      pr.employerPension !== null && pr.employerPension !== undefined
        ? Number(pr.employerPension)
        : Math.round(basic * (configuredEmpyrRate / 100) * 100) / 100;

    // Rule 1: Age >= retirementAge (60) -> Automatically Exempt (0 + 0)
    // Rule 3: 2+ Companies -> Exempt (0 + 0)
    // Rule 2: Explicit exempt / both pension amounts zero with 0% configured rates -> Exempt
    const bothZeroAmounts = rawEmpPension === 0 && rawEmpyrPension === 0;
    const isPensionExempt =
      isOver60 ||
      hasOtherCompanyPension ||
      Boolean(pr.isPensionExempt) ||
      Boolean(pr.employee.isPensionExempt) ||
      (bothZeroAmounts && configuredEmpRate === 0 && configuredEmpyrRate === 0);

    const pensionExemptReason = isOver60
      ? "OVER_60"
      : hasOtherCompanyPension
      ? "OTHER_COMPANY_PENSION"
      : pr.pensionExemptReason ||
        pr.employee.pensionExemptReason ||
        (isPensionExempt ? "MANUAL_DISABLED" : null);

    const employeePensionRate = isPensionExempt ? 0 : configuredEmpRate;
    const employerPensionRate = isPensionExempt ? 0 : configuredEmpyrRate;
    const employeePension = isPensionExempt ? 0 : rawEmpPension;
    const employerPension = isPensionExempt ? 0 : rawEmpyrPension;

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
      perDiemAllowance,
      nonTaxablePerDiem,
      taxablePerDiemExcess,
      perDiemDays: Number((pr as any).perDiemDays || 0),
      perDiemDailyRate: Number((pr as any).perDiemDailyRate || 0),
      perDiemControlMode: (pr as any).perDiemControlMode || "ETHIOPIAN_FULL_EXEMPT",
      grossEarnings,
      taxAmount,
      employeePension,
      employerPension,
      totalPension,
      isPensionExempt,
      pensionExemptReason,
      employeeAge,
      dateOfBirth: pr.employee.dateOfBirth ? pr.employee.dateOfBirth.toISOString() : null,
      hasOtherCompanyPension,
      employeePensionRate,
      employerPensionRate,
      retirementAge,
      retirementDate: retirementInfo.retirementDate,
      daysUntilRetirement: retirementInfo.daysUntilRetirement,
      isRetirementReached: retirementInfo.isRetirementReached,
      isApproachingRetirement: retirementInfo.isApproachingRetirement,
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
    const perDiemAllowance = Number((pr as any).perDiemAllowance || 0);
    const nonTaxablePerDiem = Number((pr as any).nonTaxablePerDiem ?? perDiemAllowance);
    const taxablePerDiemExcess = Number((pr as any).taxablePerDiemExcess || 0);
    const grossEarnings = basic + allowances + perDiemAllowance;
    const taxAmount = Number(pr.taxAmount);
    const loanDeduction = Number(pr.loanDeduction || 0);

    const retirementAgePrev = Number(pr.employee.retirementAge ?? 60);
    const retirementInfoPrev = calculateRetirementInfo(pr.employee.dateOfBirth, retirementAgePrev);
    const employeeAge = retirementInfoPrev.currentAge ?? calculateEmployeeAge(pr.employee.dateOfBirth);
    const isOver60 = retirementInfoPrev.isRetirementReached || (employeeAge !== null && employeeAge >= retirementAgePrev);
    const hasOtherCompanyPension = Boolean(pr.employee.hasOtherCompanyPension);

    const configuredEmpRatePrev = Number(
      (pr as any).employeePensionRate ?? pr.employee.employeePensionRate ?? 7
    );
    const configuredEmpyrRatePrev = Number(
      (pr as any).employerPensionRate ?? pr.employee.employerPensionRate ?? 11
    );

    const rawEmpPension =
      pr.employeePension !== null && pr.employeePension !== undefined
        ? Number(pr.employeePension)
        : Math.max(0, Math.round((Number(pr.deductions) - loanDeduction) * 100) / 100);
    const rawEmpyrPension =
      pr.employerPension !== null && pr.employerPension !== undefined
        ? Number(pr.employerPension)
        : Math.round(basic * (configuredEmpyrRatePrev / 100) * 100) / 100;

    const isPensionExempt =
      isOver60 ||
      hasOtherCompanyPension ||
      Boolean(pr.isPensionExempt) ||
      Boolean(pr.employee.isPensionExempt) ||
      (rawEmpPension === 0 && rawEmpyrPension === 0 && configuredEmpRatePrev === 0 && configuredEmpyrRatePrev === 0);

    const pensionExemptReason = isOver60
      ? "OVER_60"
      : hasOtherCompanyPension
      ? "OTHER_COMPANY_PENSION"
      : pr.pensionExemptReason || pr.employee.pensionExemptReason || (isPensionExempt ? "MANUAL_DISABLED" : null);

    const employeePension = isPensionExempt ? 0 : rawEmpPension;
    const employerPension = isPensionExempt ? 0 : rawEmpyrPension;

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
      perDiemAllowance,
      nonTaxablePerDiem,
      taxablePerDiemExcess,
      perDiemDays: Number((pr as any).perDiemDays || 0),
      perDiemDailyRate: Number((pr as any).perDiemDailyRate || 0),
      perDiemControlMode: (pr as any).perDiemControlMode || "ETHIOPIAN_FULL_EXEMPT",
      grossEarnings,
      taxAmount,
      employeePension,
      employerPension,
      totalPension,
      isPensionExempt,
      pensionExemptReason,
      employeeAge,
      dateOfBirth: pr.employee.dateOfBirth ? pr.employee.dateOfBirth.toISOString() : null,
      hasOtherCompanyPension,
      loanDeduction,
      netPay,
      status: pr.status,
      employmentType: pr.employee.employmentType || "PERMANENT",
      location: pr.employee.location || "Head Office - Addis Ababa",
      projectId: pr.employee.projectId,
      projectName: pr.employee.project?.name || null,
      pendingTimesheet: timesheetOtByEmployeeId[pr.employeeId] || null,
    };
  });

  const serializedPerDiemClaims = perDiemClaimsRaw.map((c) => ({
    id: c.id,
    claimNumber: c.claimNumber,
    employeeId: c.employeeId,
    employeeCode: c.employee.employeeCode,
    employeeName: `${c.employee.firstName} ${c.employee.lastName}`,
    employeeNameAmharic: c.employee.nameAmharic,
    department: c.employee.department,
    departmentAmharic: c.employee.departmentAmharic,
    position: c.employee.position,
    positionAmharic: c.employee.positionAmharic,
    basicSalary: Number(c.employee.basicSalary),
    location: c.employee.location,
    projectName: c.project?.name || null,
    month: c.month,
    year: c.year,
    destination: c.destination,
    purpose: c.purpose,
    distanceKm: Number(c.distanceKm),
    departureDate: c.departureDate.toISOString(),
    returnDate: c.returnDate.toISOString(),
    totalDays: c.totalDays,
    dailyRate: Number(c.dailyRate),
    grossAmount: Number(c.grossAmount),
    accommodationProvided: c.accommodationProvided,
    controlMode: c.controlMode,
    nonTaxableAmount: Number(c.nonTaxableAmount),
    taxableExcessAmount: Number(c.taxableExcessAmount),
    isTaxExempt: c.isTaxExempt,
    complianceNote: c.complianceNote,
    settlementMethod: c.settlementMethod,
    status: c.status,
    approvedBy: c.approvedBy,
    approvedAt: c.approvedAt ? c.approvedAt.toISOString() : null,
    remarks: c.remarks,
    syncedToPayroll: c.syncedToPayroll,
    dateGenerated: c.createdAt.toISOString(),
  }));

  const retirementAlerts: PayrollRetirementAlert[] = employees
    .map((e) => {
      const rAge = Number(e.retirementAge ?? 60);
      const info = calculateRetirementInfo(e.dateOfBirth, rAge);
      if (!info.isRetirementReached && !info.isApproachingRetirement) return null;
      return {
        employeeId: e.id,
        employeeCode: e.employeeCode,
        employeeName: `${e.firstName} ${e.lastName}`,
        department: e.department,
        position: e.position,
        currentAge: info.currentAge,
        retirementAge: info.retirementAge,
        retirementDate: info.retirementDate,
        daysUntilRetirement: info.daysUntilRetirement,
        isRetirementReached: info.isRetirementReached,
        isApproachingRetirement: info.isApproachingRetirement,
        alertTier: info.alertTier,
        isPensionExempt: info.isRetirementReached || Boolean(e.isPensionExempt),
        employeePensionRate: info.isRetirementReached ? 0 : Number(e.employeePensionRate ?? 7),
        employerPensionRate: info.isRetirementReached ? 0 : Number(e.employerPensionRate ?? 11),
      } satisfies PayrollRetirementAlert;
    })
    .filter((item): item is PayrollRetirementAlert => item !== null)
    .sort((a, b) => (a.daysUntilRetirement ?? 9999) - (b.daysUntilRetirement ?? 9999));

  const activeEmployees = employees.map((e) => ({
    id: e.id,
    employeeCode: e.employeeCode,
    name: `${e.firstName} ${e.lastName}`,
    department: e.department,
    position: e.position,
    basicSalary: Number(e.basicSalary),
    projectId: e.projectId,
  }));

  const companyInfo = {
    nameEn: companySetting.companyNameEn,
    nameAm: companySetting.companyNameAm,
    tinNumber: companySetting.tinNumber,
    address: companySetting.address,
    phone: companySetting.phone,
    logoUrl: companySetting.logoUrl,
    defaultSignatoryName: companySetting.defaultSignatoryName,
    defaultSignatoryTitle: companySetting.defaultSignatoryTitle,
    hrSignatoryName: companySetting.hrSignatoryName,
    hrSignatoryTitle: companySetting.hrSignatoryTitle,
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
        perDiemClaims={serializedPerDiemClaims}
        activeEmployees={activeEmployees}
        retirementAlerts={retirementAlerts}
        companyInfo={companyInfo}
      />
    </div>
  );
}
