"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireModulePermission } from "@/lib/permissions";
import { LoanType, LoanStatus, InstallmentStatus } from "@/lib/loanEnums";
import { startWorkflowForEntity, executeWorkflowAction } from "@/lib/workflowEngine";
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
        changes: JSON.stringify({
          loanNo,
          employeeId,
          principalAmount,
          monthlyInstallment,
          repaymentPeriod,
          startMonth,
          startYear,
        }),
      },
    });

    await startWorkflowForEntity({
      entityType: "EmployeeLoan",
      entityId: loan.id,
      entityRef: loanNo,
      entityTitle: `${loanNo} (${loanType})`,
      amount: principalAmount,
      projectId: employee.projectId,
      department: "HR",
      documentCategory: String(loanType),
      submittedById: auth.userId,
      submittedByName: auth.username,
    });

    safeRevalidate("/hr/loans");
    safeRevalidate("/approvals");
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

    const wfRes = await executeWorkflowAction({
      entityType: "EmployeeLoan",
      entityId: loanId,
      action: "APPROVE",
      comments: `Reviewed by ${reviewerName || "HR / Finance Reviewer"}`,
    });

    if (!wfRes.success) {
      return { success: false, message: wfRes.message || "Workflow review authorization failed." };
    }

    await prisma.employeeLoan.update({
      where: { id: loanId },
      data: {
        reviewedBy: reviewerName || "HR / Finance Reviewer",
        reviewedAt: new Date(),
      },
    });

    safeRevalidate("/hr/loans");
    safeRevalidate("/approvals");
    return {
      success: true,
      message: wfRes.completed
        ? "Loan approved across configured workflow stages."
        : "Loan reviewed and advanced to next approval stage.",
    };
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

    const wfRes = await executeWorkflowAction({
      entityType: "EmployeeLoan",
      entityId: loanId,
      action: "APPROVE",
      comments: `Approved by ${approverName || "General Management"}`,
    });

    if (!wfRes.success) {
      return { success: false, message: wfRes.message || "Workflow approval failed." };
    }

    if (wfRes.completed) {
      await prisma.employeeLoan.update({
        where: { id: loanId },
        data: {
          approvedBy: approverName || "General Management",
          approvedAt: new Date(),
        },
      });
    }

    safeRevalidate("/hr/loans");
    safeRevalidate("/approvals");
    return {
      success: true,
      message: wfRes.completed
        ? "Loan successfully approved. Ready for finance disbursement."
        : "Stage approved; additional workflow stages remain pending.",
    };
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

    const wfRes = await executeWorkflowAction({
      entityType: "EmployeeLoan",
      entityId: loanId,
      action: "REJECT",
      comments: rejectionReason,
    });

    if (!wfRes.success) {
      return { success: false, message: wfRes.message || "Workflow rejection failed." };
    }

    await prisma.employeeLoan.update({
      where: { id: loanId },
      data: {
        rejectionReason,
      },
    });

    safeRevalidate("/hr/loans");
    safeRevalidate("/approvals");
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
      include: { employee: true, installments: true },
    });

    if (!loan) {
      return { success: false, message: "Loan not found." };
    }

    if (loan.status !== LoanStatus.APPROVED) {
      return { success: false, message: "Only approved loans can be disbursed." };
    }

    const principal = Number(loan.principalAmount || 0);
    const mode = disbursementMode.toUpperCase();

    // 1. Auto-register PaymentVoucher & BankCheck if Cheque Payment is selected
    const payee =
      loan.employee?.nameAmharic ||
      (loan.employee ? `${loan.employee.firstName} ${loan.employee.lastName}` : "Employee");

    let linkedPvId: string | null = null;
    try {
      const existingPv = await prisma.paymentVoucher.findUnique({
        where: { voucherNo: loan.loanNo },
      });
      const pv =
        existingPv ||
        (await prisma.paymentVoucher.create({
          data: {
            voucherNo: loan.loanNo,
            voucherDate: new Date(),
            voucherDateEth: "—",
            payeeType: "EMPLOYEE",
            payeeName: payee,
            payeeNameAmharic: loan.employee?.nameAmharic || null,
            paymentMethod:
              mode === "CASH" ? "CASH" : mode === "CHECK" || mode === "CHEQUE" ? "CHECK" : "BANK_TRANSFER",
            checkOrReferenceNo: disbursementRef.trim(),
            projectId: loan.projectId,
            description: `Staff Loan / Advance: ${loan.purpose} (${loan.repaymentPeriod} months)`,
            category: "PROFESSIONAL_FEES",
            grossAmount: principal,
            totalInvoiceAmount: principal,
            netPayable: principal,
            status: "DISBURSED",
            preparedBy: "HR Loan Officer",
            approvedBy: loan.approvedBy || "Executive Committee",
            disbursedBy: disbursedBy || "Treasury Disbursing Officer",
            disbursedAt: new Date(),
            glJournalPosted: true,
            glJournalRef: `JV-LN-${loan.loanNo}`,
          },
        }));
      linkedPvId = pv.id;
    } catch (pvErr) {
      console.warn("Could not upsert PaymentVoucher for employee loan:", pvErr);
    }

    if ((mode === "CHECK" || mode === "CHEQUE") && disbursementRef) {
      try {
        const defaultBank = await prisma.bankAccount.findFirst({
          where: { status: "ACTIVE" },
        });
        if (defaultBank) {
          const chkNum = disbursementRef.trim();
          const existingChk = await prisma.bankCheck.findFirst({
            where: {
              bankAccountId: defaultBank.id,
              checkNumber: chkNum,
            },
          });

          if (existingChk) {
            await prisma.bankCheck.update({
              where: { id: existingChk.id },
              data: {
                voucherNo: loan.loanNo,
                paymentVoucherId: linkedPvId || existingChk.paymentVoucherId,
                payeeName: payee,
                payeeNameAmharic: loan.employee?.nameAmharic || null,
                amount: principal,
                checkDate: new Date(),
                memo: `Staff Loan ${loan.loanNo} Disbursement: ${loan.purpose.slice(0, 60)}`,
                status: "ISSUED",
              },
            });
          } else {
            await prisma.bankCheck.create({
              data: {
                bankAccountId: defaultBank.id,
                checkNumber: chkNum,
                voucherNo: loan.loanNo,
                paymentVoucherId: linkedPvId,
                payeeName: payee,
                payeeNameAmharic: loan.employee?.nameAmharic || null,
                amount: principal,
                checkDate: new Date(),
                memo: `Staff Loan ${loan.loanNo} Disbursement: ${loan.purpose.slice(0, 60)}`,
                status: "ISSUED",
              },
            });
          }
        }
      } catch (err) {
        console.warn("Could not auto-register BankCheck for employee loan:", err);
      }
    }

    // 2. Automated Balanced General Ledger Journal Posting
    try {
      const glJournalRef = `JV-LN-${loan.loanNo}`;
      const [loanAccount, cashAccount, bankAccount] = await Promise.all([
        prisma.account.upsert({
          where: { accountCode: "1250" },
          update: {},
          create: {
            accountCode: "1250",
            accountName: "Staff Salary Advances & Employee Loans Recoverable",
            type: "ASSET",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "1010" },
          update: {},
          create: {
            accountCode: "1010",
            accountName: "Cash on Hand / Main Cash Float",
            type: "ASSET",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "1000" },
          update: {},
          create: {
            accountCode: "1000",
            accountName: "Cash in Bank (Commercial Bank of Ethiopia)",
            type: "ASSET",
          },
        }),
      ]);

      // Remove existing journal entries for idempotency
      await prisma.transaction.deleteMany({
        where: { reference: glJournalRef },
      });

      const creditAccount = mode === "CASH" ? cashAccount : bankAccount;
      const paymentLabel =
        mode === "CASH"
          ? "Cash Office"
          : mode === "CHECK" || mode === "CHEQUE"
          ? "Cheque"
          : "Bank Transfer";

      await prisma.$transaction([
        // DR 1250: Staff Loans Recoverable
        prisma.transaction.create({
          data: {
            accountId: loanAccount.id,
            projectId: loan.projectId || undefined,
            transactionDate: new Date(),
            type: "DEBIT",
            amount: principal,
            reference: glJournalRef,
            description: `Staff Loan Disbursement ${loan.loanNo} for ${
              loan.employee ? `${loan.employee.firstName} ${loan.employee.lastName}` : "Staff"
            }`,
          },
        }),
        // CR 1010/1000: Cash on Hand or Cash in Bank
        prisma.transaction.create({
          data: {
            accountId: creditAccount.id,
            projectId: loan.projectId || undefined,
            transactionDate: new Date(),
            type: "CREDIT",
            amount: principal,
            reference: glJournalRef,
            description: `${paymentLabel} Disbursement for Loan ${loan.loanNo} (Ref: ${disbursementRef})`,
          },
        }),
      ]);
    } catch (glErr) {
      console.warn("Could not post GL transaction for loan disbursement:", glErr);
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
        changes: JSON.stringify({
          loanNo: loan.loanNo,
          disbursementMode,
          disbursementRef,
          amount: Number(loan.principalAmount),
        }),
      },
    });

    safeRevalidate("/hr/loans");
    safeRevalidate("/hr/payroll");
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    safeRevalidate("/finance/ledger");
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
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    safeRevalidate("/finance/ledger");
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
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    safeRevalidate("/finance/ledger");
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

    // Automated Balanced General Ledger Journal Posting for Loan Repayment
    try {
      const pMode = repaymentType.toUpperCase();
      const isCashRepayment = pMode === "CASH" || pMode === "EARLY_CASH";
      const glJournalRef = `CRV-${repaymentNo}`;

      const [loanAccount, cashAccount, bankAccount] = await Promise.all([
        prisma.account.upsert({
          where: { accountCode: "1250" },
          update: {},
          create: {
            accountCode: "1250",
            accountName: "Staff Salary Advances & Employee Loans Recoverable",
            type: "ASSET",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "1010" },
          update: {},
          create: {
            accountCode: "1010",
            accountName: "Cash on Hand / Main Cash Float",
            type: "ASSET",
          },
        }),
        prisma.account.upsert({
          where: { accountCode: "1000" },
          update: {},
          create: {
            accountCode: "1000",
            accountName: "Cash in Bank (Commercial Bank of Ethiopia)",
            type: "ASSET",
          },
        }),
      ]);

      await prisma.transaction.deleteMany({
        where: { reference: glJournalRef },
      });

      const debitAccount = isCashRepayment ? cashAccount : bankAccount;
      const paymentChannelLabel = isCashRepayment
        ? "Cash Receipt"
        : pMode === "CHECK" || pMode === "CHEQUE"
        ? "Cheque Receipt"
        : "Bank Transfer Deposit";

      await prisma.$transaction([
        // DR 1010 (Cash) or DR 1000 (Bank)
        prisma.transaction.create({
          data: {
            accountId: debitAccount.id,
            projectId: loan.projectId || undefined,
            transactionDate: new Date(),
            type: "DEBIT",
            amount,
            reference: glJournalRef,
            description: `${paymentChannelLabel} on Loan ${loan.loanNo} (${repaymentNo})`,
          },
        }),
        // CR 1250 (Staff Loans Recoverable)
        prisma.transaction.create({
          data: {
            accountId: loanAccount.id,
            projectId: loan.projectId || undefined,
            transactionDate: new Date(),
            type: "CREDIT",
            amount,
            reference: glJournalRef,
            description: `Early / Manual Repayment on Loan ${loan.loanNo} (${repaymentNo})`,
          },
        }),
      ]);
    } catch (glErr) {
      console.warn("Could not post GL transaction for loan repayment:", glErr);
    }

    safeRevalidate("/hr/loans");
    safeRevalidate("/hr/payroll");
    safeRevalidate("/finance/checks");
    safeRevalidate("/finance/payables");
    safeRevalidate("/finance/ledger");
    return {
      success: true,
      message: `Manual repayment of ETB ${amount.toLocaleString()} recorded (${repaymentNo}). Outstanding balance: ETB ${newOutstanding.toLocaleString()}.${isCompleted ? " Loan marked as COMPLETED!" : ""}`,
    };
  } catch (error: any) {
    console.error("Error recording manual repayment:", error);
    return { success: false, message: error.message || "Failed to record repayment." };
  }
}
