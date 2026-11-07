import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  PayrollProfilesClientView,
  PayrollProfileListItem,
} from "./PayrollProfilesClientView";

export const metadata = {
  title: "Staff History & Payroll Profiles (FIN-EMP-01) | AGA ERP",
  description:
    "Comprehensive employee remuneration, statutory MoREV tax, POEPA pension, career promotions, and loan liability dossier for Finance & Treasury.",
};

export const dynamic = "force-dynamic";

export default async function PayrollProfilesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [employees, companySetting, departments, divisions] = await Promise.all([
    prisma.employee.findMany({
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
            location: true,
          },
        },
        payrollRecords: {
          include: {
            loanInstallments: true,
          },
          orderBy: [{ year: "desc" }, { month: "desc" }],
        },
        employeeLoans: {
          include: {
            installments: {
              orderBy: { installmentNo: "asc" },
            },
            repayments: {
              orderBy: { repaymentDate: "desc" },
            },
            project: {
              select: { name: true },
            },
          },
          orderBy: { requestedAt: "desc" },
        },
        personnelActions: {
          orderBy: { effectiveDate: "desc" },
        },
        timesheets: {
          select: { id: true },
        },
        leaveRequests: {
          select: { id: true },
        },
        disciplinaryRecords: {
          select: { id: true },
        },
        annualLeaveRosters: {
          orderBy: { calendarYear: "desc" },
          take: 1,
        },
      },
      orderBy: [{ status: "asc" }, { employeeCode: "asc" }],
    }),
    prisma.companySetting.findFirst(),
    prisma.department.findMany({
      select: { code: true, name: true, nameAmharic: true },
      orderBy: { code: "asc" },
    }),
    prisma.division.findMany({
      select: { code: true, name: true, nameAmharic: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const serialized: PayrollProfileListItem[] = employees.map((emp) => {
    const basic = Number(emp.basicSalary || 0);

    // YTD Stats
    let ytdGross = 0;
    let ytdTax = 0;
    let ytdPension = 0;
    let ytdNet = 0;

    emp.payrollRecords.forEach((pr) => {
      const b = Number(pr.basicSalary);
      const a = Number(pr.allowances);
      const t = Number(pr.taxAmount);
      const l = Number(pr.loanDeduction || 0);
      const ep = Math.max(0, Math.round((Number(pr.deductions) - l) * 100) / 100);
      const n = Number(pr.netPay);

      ytdGross += b + a;
      ytdTax += t;
      ytdPension += ep;
      ytdNet += n;
    });

    // Loan Stats
    let totalLoanBalance = 0;
    let activeLoansCount = 0;
    let monthlyInstallmentTotal = 0;

    emp.employeeLoans.forEach((ln) => {
      totalLoanBalance += Number(ln.outstandingBalance);
      if (ln.status === "ACTIVE" || ln.status === "APPROVED") {
        activeLoansCount += 1;
        monthlyInstallmentTotal += Number(ln.monthlyInstallment);
      }
    });

    // Career Actions
    const promotions = emp.personnelActions
      .filter((pa) => pa.actionType === "PROMOTE_EMPLOYEE")
      .map((pa) => ({
        id: pa.id,
        actionNumber: pa.actionNumber,
        title: pa.title,
        effectiveDate: pa.effectiveDate.toISOString(),
        previousPosition: pa.previousPosition,
        newPosition: pa.newPosition,
        previousGrade: pa.previousGrade,
        newGrade: pa.newGrade,
        previousSalary: pa.previousSalary ? Number(pa.previousSalary) : null,
        newSalary: pa.newSalary ? Number(pa.newSalary) : null,
        salaryIncrement: pa.salaryIncrement ? Number(pa.salaryIncrement) : null,
        approvedBy: pa.approvedBy,
        reason: pa.reason,
      }));

    const transfers = emp.personnelActions
      .filter(
        (pa) =>
          pa.actionType === "TRANSFER_EMPLOYEE" ||
          pa.actionType === "BULK_TRANSFER" ||
          pa.fromProjectName ||
          pa.toProjectName
      )
      .map((pa) => ({
        id: pa.id,
        actionNumber: pa.actionNumber,
        title: pa.title,
        effectiveDate: pa.effectiveDate.toISOString(),
        fromProjectName: pa.fromProjectName,
        toProjectName: pa.toProjectName,
        fromLocation: pa.fromLocation,
        toLocation: pa.toLocation,
        transferAllowance: pa.transferAllowance ? Number(pa.transferAllowance) : 0,
        reason: pa.reason,
      }));

    const changes = emp.personnelActions
      .filter((pa) => pa.actionType === "CHANGE_REQUEST")
      .map((pa) => ({
        id: pa.id,
        actionNumber: pa.actionNumber,
        title: pa.title,
        effectiveDate: pa.effectiveDate.toISOString(),
        changeField: pa.changeField,
        oldValue: pa.oldValue,
        newValue: pa.newValue,
        reason: pa.reason,
        approvedBy: pa.approvedBy,
      }));

    return {
      id: emp.id,
      employeeCode: emp.employeeCode,
      firstName: emp.firstName,
      lastName: emp.lastName,
      nameAmharic: emp.nameAmharic,
      department: emp.department,
      division: emp.division,
      position: emp.position,
      positionAmharic: emp.positionAmharic,
      employmentType: emp.employmentType,
      status: emp.status,
      hireDate: emp.hireDate.toISOString(),
      basicSalary: basic,
      grade: emp.grade,
      scale: emp.scale,
      tinNumber: emp.tinNumber,
      pensionId: emp.pensionId,
      bankAccount: emp.bankAccount,
      emergencyContact: emp.emergencyContact,
      educationLevel: emp.educationLevel,
      fieldOfStudy: emp.fieldOfStudy,
      projectName: emp.project?.name || null,
      projectCode: emp.project?.code || null,
      projectLocation: emp.project?.location || null,
      ytdGross,
      ytdTax,
      ytdPension,
      ytdNet,
      payrollCount: emp.payrollRecords.length,
      totalLoanBalance,
      activeLoansCount,
      monthlyInstallmentTotal,
      promotionsCount: promotions.length,
      transfersCount: transfers.length,
      annualLeaveBalance: emp.annualLeaveRosters[0]?.totalEntitlementDays || 16,
      payrollRecords: emp.payrollRecords.map((pr) => ({
        id: pr.id,
        month: pr.month,
        year: pr.year,
        basicSalary: Number(pr.basicSalary),
        allowances: Number(pr.allowances),
        deductions: Number(pr.deductions),
        taxAmount: Number(pr.taxAmount),
        loanDeduction: Number(pr.loanDeduction || 0),
        netPay: Number(pr.netPay),
        status: pr.status,
      })),
      employeeLoans: emp.employeeLoans.map((ln) => ({
        id: ln.id,
        loanNo: ln.loanNo,
        loanType: ln.loanType,
        purpose: ln.purpose,
        principalAmount: Number(ln.principalAmount),
        monthlyInstallment: Number(ln.monthlyInstallment),
        totalPaid: Number(ln.totalPaid),
        outstandingBalance: Number(ln.outstandingBalance),
        repaymentPeriod: ln.repaymentPeriod,
        status: ln.status,
        startMonth: ln.startMonth,
        startYear: ln.startYear,
        projectName: ln.project?.name || null,
        repayments: ln.repayments.map((r) => ({
          id: r.id,
          receiptNo: r.repaymentNo,
          amount: Number(r.amount),
          repaymentDate: r.repaymentDate.toISOString(),
          repaymentType: r.repaymentType,
        })),
      })),
      promotions,
      transfers,
      changes,
    };
  });

  return (
    <PayrollProfilesClientView
      employees={serialized}
      companySetting={companySetting}
      departments={departments}
      divisions={divisions}
    />
  );
}
