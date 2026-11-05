"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { LoanType, LoanStatus, InstallmentStatus } from "@prisma/client";
import {
  generateLoanNumber,
  generateRepaymentNumber,
  generateLoanSchedule,
  postponeLoanInstallment,
  getNextEthiopianPeriod,
} from "@/lib/loanManager";
import { gregorianToEthiopian, getEthiopianPayrollMonthName } from "@/lib/ethiopianCalendar";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

/**
 * 1. Register a new Employee Loan request
 */
export async function createEmployeeLoan(
  formData: FormData
): Promise<{ success: boolean; message: string; loanId?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized" };
    }

    const employeeId = formData.get("employeeId") as string;
    const loanType = (formData.get("loanType") as LoanType) || LoanType.PERSONAL_LOAN;
    const principalAmount = parseFloat(formData.get("principalAmount") as string);
    const repaymentPeriod = parseInt(formData.get("repaymentPeriod") as string, 10);
    const startMonth = parseInt(formData.get("startMonth") as string, 10);
    const startYear = parseInt(formData.get("startYear") as string, 10);
    const purpose = (formData.get("purpose") as string) || "Employee loan application";
    const notes = formData.get("notes") as string | null;

    if (!employeeId || isNaN(principalAmount) || principalAmount <= 0 || isNaN(repaymentPeriod) || repaymentPeriod <= 0) {
      return { success: false, message: "Invalid loan details. Principal and repayment period are required." };
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { id: true, projectId: true },
    });

    if (!employee) {
      return { success: false, message: "Employee not found." };
    }

    const monthlyInstallment = Math.round((principalAmount / repaymentPeriod) * 100) / 100;
    const loanNo = await generateLoanNumber(startYear);

    const loan = await prisma.employeeLoan.create({
      data: {
        loanNo,
        employeeId: employee.id,
        projectId: employee.projectId,
        loanType,
        purpose,
        principalAmount,
        repaymentPeriod,
        monthlyInstallment,
        totalPaid: 0,
        outstandingBalance: principalAmount,
        startMonth,
        startYear,
        status: LoanStatus.PENDING,
        notes,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_EMPLOYEE_LOAN",
        entity: "EmployeeLoan",
        entityId: loan.id,
        changes: {
          loanNo,
          employeeId,
          principalAmount,
          monthlyInstallment,
          repaymentPeriod,
          startMonth,
          startYear,
        },
      },
    });

    safeRevalidate("/hr/loans");
    return {
      success: true,
      message: `Employee loan request ${loanNo} (ETB ${principalAmount.toLocaleString()}) submitted successfully.`,
      loanId: loan.id,
    };
  } catch (error: any) {
    console.error("Error creating employee loan:", error);
    return { success: false, message: error.message || "Failed to create loan." };
  }
}

/**
 * 2. HR / Finance Review Loan
 */
export async function reviewEmployeeLoan(
  loanId: string,
  reviewerName: string
): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized" };
    }

    await prisma.employeeLoan.update({
      where: { id: loanId },
      data: {
        status: LoanStatus.REVIEWED,
        reviewedBy: reviewerName || "HR / Finance Reviewer",
        reviewedAt: new Date(),
      },
    });

    safeRevalidate("/hr/loans");
    return { success: true, message: "Loan reviewed and escalated for management approval." };
  } catch (error: any) {
    console.error("Error reviewing loan:", error);
    return { success: false, message: error.message || "Failed to review loan." };
  }
}

/**
 * 3. Management Approve Loan
 */
export async function approveEmployeeLoan(
  loanId: string,
  approverName: string
): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "APPROVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized" };
    }

    await prisma.employeeLoan.update({
      where: { id: loanId },
      data: {
        status: LoanStatus.APPROVED,
        approvedBy: approverName || "General Management",
        approvedAt: new Date(),
      },
    });

    safeRevalidate("/hr/loans");
    return { success: true, message: "Loan successfully approved. Ready for finance disbursement." };
  } catch (error: any) {
    console.error("Error approving loan:", error);
    return { success: false, message: error.message || "Failed to approve loan." };
  }
}

/**
 * 4. Management Reject Loan
 */
export async function rejectEmployeeLoan(
  loanId: string,
  rejectionReason: string
): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "APPROVE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized" };
    }

    await prisma.employeeLoan.update({
      where: { id: loanId },
      data: {
        status: LoanStatus.REJECTED,
        rejectionReason,
      },
    });

    safeRevalidate("/hr/loans");
    return { success: true, message: "Loan request rejected." };
  } catch (error: any) {
    console.error("Error rejecting loan:", error);
    return { success: false, message: error.message || "Failed to reject loan." };
  }
}

/**
 * 5. Finance Disburse Loan and generate automatic repayment schedule
 */
export async function disburseEmployeeLoan(
  loanId: string,
  disbursementMode: string,
  disbursementRef: string,
  disbursementAccount: string,
  disbursedBy: string
): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized" };
    }

    const loan = await prisma.employeeLoan.findUnique({
      where: { id: loanId },
      include: { installments: true },
    });

    if (!loan) {
      return { success: false, message: "Loan not found." };
    }

    if (loan.status !== LoanStatus.APPROVED) {
      return { success: false, message: "Only approved loans can be disbursed." };
    }

    await prisma.employeeLoan.update({
      where: { id: loanId },
      data: {
        status: LoanStatus.ACTIVE,
        disbursedAt: new Date(),
        disbursedBy: disbursedBy || "Finance Disbursing Officer",
        disbursementMode,
        disbursementRef,
        disbursementAccount,
      },
    });

    // Generate repayment schedule installments if not already generated
    if (loan.installments.length === 0) {
      await generateLoanSchedule(
        loan.id,
        loan.startMonth,
        loan.startYear,
        loan.repaymentPeriod,
        Number(loan.monthlyInstallment)
      );
    }

    await prisma.auditLog.create({
      data: {
        action: "DISBURSE_EMPLOYEE_LOAN",
        entity: "EmployeeLoan",
        entityId: loan.id,
        changes: {
          loanNo: loan.loanNo,
          disbursementMode,
          disbursementRef,
          amount: Number(loan.principalAmount),
        },
      },
    });

    safeRevalidate("/hr/loans");
    safeRevalidate("/hr/payroll");
    return {
      success: true,
      message: `Loan ${loan.loanNo} disbursed successfully. ${loan.repaymentPeriod}-month repayment schedule activated.`,
    };
  } catch (error: any) {
    console.error("Error disbursing loan:", error);
    return { success: false, message: error.message || "Failed to disburse loan." };
  }
}

/**
 * 6. Critical Requirement: Postpone installment and carry forward
 */
export async function postponeInstallmentAction(
  installmentId: string,
  reason: string,
  authorizedBy: string
): Promise<{ success: boolean; message: string }> {
  const auth = await requireModulePermission(undefined, "HR", "UPDATE");
  if (!auth.allowed) {
    return { success: false, message: auth.message || "Unauthorized" };
  }

  const result = await postponeLoanInstallment(installmentId, reason, authorizedBy);
  safeRevalidate("/hr/loans");
  safeRevalidate("/hr/payroll");
  return result;
}

/**
 * 7. Suspend Loan Deductions
 */
export async function suspendLoanAction(
  loanId: string,
  suspensionReason: string,
  suspendedBy: string
): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized" };
    }

    await prisma.employeeLoan.update({
      where: { id: loanId },
      data: {
        status: LoanStatus.SUSPENDED,
        suspensionReason,
        suspendedAt: new Date(),
        suspendedBy,
      },
    });

    safeRevalidate("/hr/loans");
    safeRevalidate("/hr/payroll");
    return { success: true, message: "Loan deductions temporarily suspended." };
  } catch (error: any) {
    console.error("Error suspending loan:", error);
    return { success: false, message: error.message || "Failed to suspend loan." };
  }
}

/**
 * 8. Resume Loan Deductions
 */
export async function resumeLoanAction(
  loanId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized" };
    }

    await prisma.employeeLoan.update({
      where: { id: loanId },
      data: {
        status: LoanStatus.ACTIVE,
        suspensionReason: null,
        suspendedAt: null,
        suspendedBy: null,
      },
    });

    safeRevalidate("/hr/loans");
    safeRevalidate("/hr/payroll");
    return { success: true, message: "Loan deductions resumed to active repayment schedule." };
  } catch (error: any) {
    console.error("Error resuming loan:", error);
    return { success: false, message: error.message || "Failed to resume loan." };
  }
}

/**
 * 9. Record Manual or Early Repayment
 */
export async function recordManualRepaymentAction(
  formData: FormData
): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized" };
    }

    const loanId = formData.get("loanId") as string;
    const amount = parseFloat(formData.get("amount") as string);
    const repaymentType = (formData.get("repaymentType") as string) || "EARLY_CASH";
    const paymentReference = formData.get("paymentReference") as string;
    const notes = formData.get("notes") as string | null;
    const recordedBy = (formData.get("recordedBy") as string) || "Cashier / Finance";

    if (!loanId || isNaN(amount) || amount <= 0) {
      return { success: false, message: "Invalid repayment amount." };
    }

    const loan = await prisma.employeeLoan.findUnique({
      where: { id: loanId },
      include: {
        installments: {
          where: { status: InstallmentStatus.PENDING },
          orderBy: { installmentNo: "asc" },
        },
      },
    });

    if (!loan) {
      return { success: false, message: "Loan not found." };
    }

    const ethNow = gregorianToEthiopian(new Date());
    const repaymentNo = await generateRepaymentNumber(ethNow.year);

    const newOutstanding = Math.max(0, Number(loan.outstandingBalance) - amount);
    const newTotalPaid = Number(loan.totalPaid) + amount;
    const isCompleted = newOutstanding <= 0;

    await prisma.$transaction([
      prisma.employeeLoanRepayment.create({
        data: {
          repaymentNo,
          loanId: loan.id,
          amount,
          repaymentType,
          paymentReference,
          month: ethNow.month,
          year: ethNow.year,
          recordedBy,
          notes,
        },
      }),
      prisma.employeeLoan.update({
        where: { id: loan.id },
        data: {
          outstandingBalance: newOutstanding,
          totalPaid: newTotalPaid,
          status: isCompleted ? LoanStatus.COMPLETED : loan.status,
        },
      }),
    ]);

    safeRevalidate("/hr/loans");
    safeRevalidate("/hr/payroll");
    return {
      success: true,
      message: `Manual repayment of ETB ${amount.toLocaleString()} recorded (${repaymentNo}). Outstanding balance: ETB ${newOutstanding.toLocaleString()}.${isCompleted ? " Loan marked as COMPLETED!" : ""}`,
    };
  } catch (error: any) {
    console.error("Error recording manual repayment:", error);
    return { success: false, message: error.message || "Failed to record repayment." };
  }
}
