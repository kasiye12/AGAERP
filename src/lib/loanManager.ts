import { prisma } from "@/lib/prisma";
import { LoanType, LoanStatus, InstallmentStatus } from "@/lib/loanEnums";
import { gregorianToEthiopian, getEthiopianPayrollMonthName } from "@/lib/ethiopianCalendar";

/**
 * Sequential Loan Number Generator (e.g. LN-2019-0001)
 */
export async function generateLoanNumber(yearEth: number): Promise<string> {
  const count = await prisma.employeeLoan.count({
    where: { startYear: yearEth },
  });
  const seq = String(count + 1).padStart(4, "0");
  return `LN-${yearEth}-${seq}`;
}

/**
 * Sequential Loan Repayment Number Generator (e.g. REP-2019-0001)
 */
export async function generateRepaymentNumber(yearEth: number): Promise<string> {
  const count = await prisma.employeeLoanRepayment.count();
  const seq = String(count + 1).padStart(4, "0");
  return `REP-${yearEth}-${seq}`;
}

/**
 * Computes next Ethiopian month and year
 * Months roll 1 -> 12 (or 13), then to 1 of next year
 */
export function getNextEthiopianPeriod(
  month: number,
  year: number,
  includePagume: boolean = false
): { month: number; year: number } {
  const maxMonth = includePagume ? 13 : 12;
  if (month >= maxMonth) {
    return { month: 1, year: year + 1 };
  }
  return { month: month + 1, year };
}

/**
 * Creates installment repayment schedule for an approved loan
 */
export async function generateLoanSchedule(
  loanId: string,
  startMonth: number,
  startYear: number,
  repaymentPeriod: number,
  monthlyInstallment: number
) {
  let curMonth = startMonth;
  let curYear = startYear;

  const installmentsData = [];

  for (let i = 1; i <= repaymentPeriod; i++) {
    installmentsData.push({
      loanId,
      installmentNo: i,
      month: curMonth,
      year: curYear,
      scheduledAmount: monthlyInstallment,
      paidAmount: 0,
      status: InstallmentStatus.PENDING,
      isPostponed: false,
    });

    const next = getNextEthiopianPeriod(curMonth, curYear, false);
    curMonth = next.month;
    curYear = next.year;
  }

  await prisma.employeeLoanInstallment.createMany({
    data: installmentsData,
  });
}

/**
 * Critical Requirement: Postpone an installment and carry forward to next period
 */
export async function postponeLoanInstallment(
  installmentId: string,
  reason: string,
  authorizedBy: string
): Promise<{ success: boolean; message: string }> {
  try {
    const installment = await prisma.employeeLoanInstallment.findUnique({
      where: { id: installmentId },
      include: {
        loan: {
          include: {
            installments: {
              orderBy: { installmentNo: "desc" },
            },
          },
        },
      },
    });

    if (!installment) {
      return { success: false, message: "Installment record not found." };
    }

    if (installment.status === InstallmentStatus.PAID) {
      return { success: false, message: "Cannot postpone an installment that has already been paid." };
    }

    if (installment.isPostponed) {
      return { success: false, message: "This installment is already postponed." };
    }

    const loan = installment.loan;
    const lastInstallment = loan.installments[0];

    // Calculate carry forward period (1 month after the current last installment)
    const nextPeriod = getNextEthiopianPeriod(
      lastInstallment ? lastInstallment.month : installment.month,
      lastInstallment ? lastInstallment.year : installment.year,
      false
    );

    const nextInstallmentNo = (lastInstallment?.installmentNo || loan.repaymentPeriod) + 1;

    // Transactionally update current installment to POSTPONED and append new carried-forward installment
    await prisma.$transaction([
      prisma.employeeLoanInstallment.update({
        where: { id: installmentId },
        data: {
          status: InstallmentStatus.POSTPONED,
          isPostponed: true,
          postponementReason: reason,
          postponedBy: authorizedBy,
          postponedAt: new Date(),
          postponedToMonth: nextPeriod.month,
          postponedToYear: nextPeriod.year,
        },
      }),
      prisma.employeeLoanInstallment.create({
        data: {
          loanId: loan.id,
          installmentNo: nextInstallmentNo,
          month: nextPeriod.month,
          year: nextPeriod.year,
          scheduledAmount: Number(installment.scheduledAmount),
          paidAmount: 0,
          status: InstallmentStatus.PENDING,
          isPostponed: false,
          originalInstallmentNo: installment.installmentNo,
        },
      }),
      prisma.employeeLoan.update({
        where: { id: loan.id },
        data: {
          postponedCount: { increment: 1 },
          repaymentPeriod: { increment: 1 },
        },
      }),
      prisma.auditLog.create({
        data: {
          action: "POSTPONE_LOAN_INSTALLMENT",
          entity: "EmployeeLoan",
          entityId: loan.id,
          changes: JSON.stringify({
            loanNo: loan.loanNo,
            installmentNo: installment.installmentNo,
            month: installment.month,
            year: installment.year,
            postponedToMonth: nextPeriod.month,
            postponedToYear: nextPeriod.year,
            reason,
            authorizedBy,
          }),
        },
      }),
    ]);

    return {
      success: true,
      message: `Installment #${installment.installmentNo} (${getEthiopianPayrollMonthName(installment.month)} ${installment.year} ዓ.ም) successfully postponed and carried forward to ${getEthiopianPayrollMonthName(nextPeriod.month)} ${nextPeriod.year} ዓ.ም.`,
    };
  } catch (error: any) {
    console.error("Error postponing loan installment:", error);
    return {
      success: false,
      message: error.message || "Failed to postpone loan installment.",
    };
  }
}

/**
 * Seed realistic Ethiopian Employee Loans if database is empty
 */
export async function seedLoansIfEmpty() {
  try {
    const existingCount = await prisma.employeeLoan.count();
    if (existingCount > 0) return;

    const employees = await prisma.employee.findMany({
      where: { status: "ACTIVE" },
      include: { project: true },
      take: 6,
    });

    if (employees.length === 0) return;

    const ethNow = gregorianToEthiopian(new Date());
    const currentYear = ethNow.year; // e.g. 2019 ዓ.ም

    // 1. Personal Loan for Employee 0 (Active with 1 postponed installment to demonstrate carry-forward)
    const emp0 = employees[0];
    const loan0 = await prisma.employeeLoan.create({
      data: {
        loanNo: `LN-${currentYear}-0001`,
        employeeId: emp0.id,
        projectId: emp0.projectId,
        loanType: LoanType.PERSONAL_LOAN,
        purpose: "Home renovation & family support allowance",
        principalAmount: 36000,
        repaymentPeriod: 6,
        monthlyInstallment: 6000,
        totalPaid: 12000,
        outstandingBalance: 24000,
        startMonth: 1, // Meskerem
        startYear: currentYear,
        status: LoanStatus.ACTIVE,
        requestedAt: new Date(Date.now() - 60 * 24 * 3600 * 1000),
        reviewedBy: "HR Manager - Kasahun T.",
        reviewedAt: new Date(Date.now() - 55 * 24 * 3600 * 1000),
        approvedBy: "Finance Director - Samuel G.",
        approvedAt: new Date(Date.now() - 50 * 24 * 3600 * 1000),
        disbursedBy: "Chief Cashier - Almaz M.",
        disbursedAt: new Date(Date.now() - 48 * 24 * 3600 * 1000),
        disbursementMode: "CBE_TRANSFER",
        disbursementRef: "FT2638891024",
        disbursementAccount: "CBE A/C 1000019283719",
      },
    });

    // Month 1: Meskerem - Paid
    await prisma.employeeLoanInstallment.create({
      data: {
        loanId: loan0.id,
        installmentNo: 1,
        month: 1,
        year: currentYear,
        scheduledAmount: 6000,
        paidAmount: 6000,
        status: InstallmentStatus.PAID,
        paidAt: new Date(Date.now() - 30 * 24 * 3600 * 1000),
      },
    });

    // Month 2: Tikimt - Postponed by HR (demonstrating carry-forward!)
    await prisma.employeeLoanInstallment.create({
      data: {
        loanId: loan0.id,
        installmentNo: 2,
        month: 2,
        year: currentYear,
        scheduledAmount: 6000,
        paidAmount: 0,
        status: InstallmentStatus.POSTPONED,
        isPostponed: true,
        postponedToMonth: 7,
        postponedToYear: currentYear,
        postponementReason: "Company-approved holiday financial relief (በአስተዳደር ውሳኔ የተላለፈ)",
        postponedBy: "HR Director",
        postponedAt: new Date(),
      },
    });

    // Month 3: Hidar - Pending
    await prisma.employeeLoanInstallment.create({
      data: {
        loanId: loan0.id,
        installmentNo: 3,
        month: 3,
        year: currentYear,
        scheduledAmount: 6000,
        paidAmount: 0,
        status: InstallmentStatus.PENDING,
      },
    });

    // Month 4: Tahsas - Pending
    await prisma.employeeLoanInstallment.create({
      data: {
        loanId: loan0.id,
        installmentNo: 4,
        month: 4,
        year: currentYear,
        scheduledAmount: 6000,
        paidAmount: 0,
        status: InstallmentStatus.PENDING,
      },
    });

    // Month 5: Tir - Pending
    await prisma.employeeLoanInstallment.create({
      data: {
        loanId: loan0.id,
        installmentNo: 5,
        month: 5,
        year: currentYear,
        scheduledAmount: 6000,
        paidAmount: 0,
        status: InstallmentStatus.PENDING,
      },
    });

    // Month 6: Yekatit - Pending
    await prisma.employeeLoanInstallment.create({
      data: {
        loanId: loan0.id,
        installmentNo: 6,
        month: 6,
        year: currentYear,
        scheduledAmount: 6000,
        paidAmount: 0,
        status: InstallmentStatus.PENDING,
      },
    });

    // Month 7: Megabit - Carried forward installment #7!
    await prisma.employeeLoanInstallment.create({
      data: {
        loanId: loan0.id,
        installmentNo: 7,
        month: 7,
        year: currentYear,
        scheduledAmount: 6000,
        paidAmount: 0,
        status: InstallmentStatus.PENDING,
        originalInstallmentNo: 2,
      },
    });

    await prisma.employeeLoan.update({
      where: { id: loan0.id },
      data: { postponedCount: 1, repaymentPeriod: 7 },
    });

    // 2. Emergency Medical Loan for Employee 1
    if (employees[1]) {
      const emp1 = employees[1];
      const loan1 = await prisma.employeeLoan.create({
        data: {
          loanNo: `LN-${currentYear}-0002`,
          employeeId: emp1.id,
          projectId: emp1.projectId,
          loanType: LoanType.MEDICAL_LOAN,
          purpose: "Emergency family hospitalization expenses",
          principalAmount: 20000,
          repaymentPeriod: 4,
          monthlyInstallment: 5000,
          totalPaid: 5000,
          outstandingBalance: 15000,
          startMonth: 1,
          startYear: currentYear,
          status: LoanStatus.ACTIVE,
          requestedAt: new Date(Date.now() - 40 * 24 * 3600 * 1000),
          reviewedBy: "HR Officer",
          reviewedAt: new Date(Date.now() - 38 * 24 * 3600 * 1000),
          approvedBy: "General Manager",
          approvedAt: new Date(Date.now() - 35 * 24 * 3600 * 1000),
          disbursedBy: "Finance Officer",
          disbursedAt: new Date(Date.now() - 34 * 24 * 3600 * 1000),
          disbursementMode: "CBE_TRANSFER",
          disbursementRef: "FT2638891045",
          disbursementAccount: "CBE Operations A/C",
        },
      });

      await generateLoanSchedule(loan1.id, 1, currentYear, 4, 5000);
      await prisma.employeeLoanInstallment.update({
        where: { loanId_installmentNo: { loanId: loan1.id, installmentNo: 1 } },
        data: { status: InstallmentStatus.PAID, paidAmount: 5000, paidAt: new Date() },
      });
    }

    // 3. Salary Advance for Employee 2
    if (employees[2]) {
      const emp2 = employees[2];
      const loan2 = await prisma.employeeLoan.create({
        data: {
          loanNo: `LN-${currentYear}-0003`,
          employeeId: emp2.id,
          projectId: emp2.projectId,
          loanType: LoanType.SALARY_ADVANCE,
          purpose: "Mid-month project mobilization personal expenses",
          principalAmount: 10000,
          repaymentPeriod: 2,
          monthlyInstallment: 5000,
          totalPaid: 0,
          outstandingBalance: 10000,
          startMonth: 2, // Tikimt
          startYear: currentYear,
          status: LoanStatus.ACTIVE,
          requestedAt: new Date(Date.now() - 10 * 24 * 3600 * 1000),
          reviewedBy: "HR Officer",
          reviewedAt: new Date(Date.now() - 8 * 24 * 3600 * 1000),
          approvedBy: "Project Director",
          approvedAt: new Date(Date.now() - 7 * 24 * 3600 * 1000),
          disbursedBy: "Site Cashier",
          disbursedAt: new Date(Date.now() - 5 * 24 * 3600 * 1000),
          disbursementMode: "CASH_PETTY",
          disbursementRef: "PV-ADV-0012",
        },
      });

      await generateLoanSchedule(loan2.id, 2, currentYear, 2, 5000);
    }

    // 4. Housing Loan for Employee 3 (Approved, Pending Disbursement)
    if (employees[3]) {
      const emp3 = employees[3];
      await prisma.employeeLoan.create({
        data: {
          loanNo: `LN-${currentYear}-0004`,
          employeeId: emp3.id,
          projectId: emp3.projectId,
          loanType: LoanType.HOUSING_LOAN,
          purpose: "Annual house rent advance payment guarantee",
          principalAmount: 50000,
          repaymentPeriod: 10,
          monthlyInstallment: 5000,
          totalPaid: 0,
          outstandingBalance: 50000,
          startMonth: 3, // Hidar
          startYear: currentYear,
          status: LoanStatus.APPROVED,
          requestedAt: new Date(Date.now() - 5 * 24 * 3600 * 1000),
          reviewedBy: "HR Manager",
          reviewedAt: new Date(Date.now() - 4 * 24 * 3600 * 1000),
          approvedBy: "Managing Director",
          approvedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000),
        },
      });
    }

    console.log("Successfully seeded sample Ethiopian Employee Loans.");
  } catch (err) {
    console.error("Error seeding employee loans:", err);
  }
}
