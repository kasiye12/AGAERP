"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  validateInput,
  GenerateMonthlyPayrollSchema,
  UpdatePayrollRecordSchema,
  UpdatePayrollStatusSchema,
  BatchUpdatePayrollStatusSchema,
} from "@/lib/validation";
import { requireModulePermission } from "@/lib/permissions";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import { getEthiopianPayrollMonthName } from "@/lib/ethiopianCalendar";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request context
  }
}

/**
 * Ethiopian Federal Employment Income Tax (Schedule 'A')
 * Standard / Current Construction Enterprise Operational Scale:
 * - 0 to 2,000 ETB: 0% (Deduction: 0)
 * - 2,001 to 4,000 ETB: 15% (Deduction: 300 ETB)
 * - 4,001 to 7,000 ETB: 20% (Deduction: 500 ETB)
 * - 7,001 to 10,000 ETB: 25% (Deduction: 850 ETB)
 * - 10,001 to 14,000 ETB: 30% (Deduction: 1,350 ETB)
 * - Above 14,000 ETB: 35% (Deduction: 2,050 ETB)
 *
 * Proclamation No. 979/2016:
 * - 0 to 600: 0%
 * - 601 to 1650: 10% - 60
 * - 1651 to 3200: 15% - 142.50
 * - 3201 to 5250: 20% - 302.50
 * - 5251 to 7800: 25% - 565.00
 * - 7801 to 10900: 30% - 955.00
 * - Above 10900: 35% - 1500.00
 */
export async function calculateEthiopianTax(
  taxableIncome: number,
  scale: "CURRENT_2023" | "PROCLAMATION_979_2016" = "CURRENT_2023"
): Promise<number> {
  if (scale === "CURRENT_2023") {
    if (taxableIncome <= 2000) return 0;
    if (taxableIncome <= 4000) return Math.round((taxableIncome * 0.15 - 300) * 100) / 100;
    if (taxableIncome <= 7000) return Math.round((taxableIncome * 0.20 - 500) * 100) / 100;
    if (taxableIncome <= 10000) return Math.round((taxableIncome * 0.25 - 850) * 100) / 100;
    if (taxableIncome <= 14000) return Math.round((taxableIncome * 0.30 - 1350) * 100) / 100;
    return Math.round((taxableIncome * 0.35 - 2050) * 100) / 100;
  } else {
    if (taxableIncome <= 600) return 0;
    if (taxableIncome <= 1650) return Math.round((taxableIncome * 0.10 - 60) * 100) / 100;
    if (taxableIncome <= 3200) return Math.round((taxableIncome * 0.15 - 142.5) * 100) / 100;
    if (taxableIncome <= 5250) return Math.round((taxableIncome * 0.20 - 302.5) * 100) / 100;
    if (taxableIncome <= 7800) return Math.round((taxableIncome * 0.25 - 565) * 100) / 100;
    if (taxableIncome <= 10900) return Math.round((taxableIncome * 0.30 - 955) * 100) / 100;
    return Math.round((taxableIncome * 0.35 - 1500) * 100) / 100;
  }
}

export async function generateMonthlyPayroll(
  month: number,
  year: number
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateInput(GenerateMonthlyPayrollSchema, { month, year });
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const activeEmployees = await prisma.employee.findMany({
      where: { status: "ACTIVE" },
      orderBy: { employeeCode: "asc" },
    });

    if (activeEmployees.length === 0) {
      return { success: false, message: "No active employees found to generate payroll." };
    }

    let processedCount = 0;

    for (const emp of activeEmployees) {
      const basic = Number(emp.basicSalary) || 0;

      // Realistic construction allowances by department & role
      let allowance = 1500;
      if (emp.department === "Engineering" || emp.department === "Operations") {
        allowance = basic > 30000 ? 5000 : 3500;
      } else if (emp.department === "Finance" || emp.department === "HR & Legal") {
        allowance = 2500;
      } else if (emp.department === "Logistics") {
        allowance = 3000;
      }

      // 7% Employee Pension Contribution (Proclamation No. 1268/2022)
      const employeePension = Math.round(basic * 0.07 * 100) / 100;

      // Active employee loans for this Ethiopian month & year (Excludes postponed installments)
      const activeLoanInstallments = await prisma.employeeLoanInstallment.findMany({
        where: {
          loan: {
            employeeId: emp.id,
            status: "ACTIVE",
          },
          month,
          year,
          status: "PENDING",
          isPostponed: false,
        },
      });

      const totalLoanDeduction = activeLoanInstallments.reduce(
        (sum, inst) => sum + Number(inst.scheduledAmount),
        0
      );

      // Transport/site allowance up to 2,200 ETB is tax-exempt per Ministry Directives
      const taxableAllowance = Math.max(0, allowance - 2200);
      const taxableGross = basic + taxableAllowance;
      const tax = Math.max(0, await calculateEthiopianTax(taxableGross));

      const totalDeductions = Math.round((employeePension + totalLoanDeduction) * 100) / 100;
      const netPay = Math.round((basic + allowance - tax - totalDeductions) * 100) / 100;

      const payrollRecord = await prisma.payrollRecord.upsert({
        where: {
          employeeId_month_year: {
            employeeId: emp.id,
            month,
            year,
          },
        },
        update: {
          basicSalary: basic,
          allowances: allowance,
          deductions: totalDeductions,
          taxAmount: tax,
          loanDeduction: totalLoanDeduction,
          netPay: netPay,
        },
        create: {
          employeeId: emp.id,
          month,
          year,
          basicSalary: basic,
          allowances: allowance,
          deductions: totalDeductions,
          taxAmount: tax,
          loanDeduction: totalLoanDeduction,
          netPay: netPay,
          status: "DRAFT",
        },
      });

      // Link pending installments to this payroll record
      for (const inst of activeLoanInstallments) {
        await prisma.employeeLoanInstallment.update({
          where: { id: inst.id },
          data: { payrollRecordId: payrollRecord.id },
        });
      }

      processedCount++;
    }

    await prisma.auditLog.create({
      data: {
        action: "GENERATE_PAYROLL",
        entity: "PayrollRecord",
        entityId: `${month}-${year}`,
        changes: {
          month,
          year,
          processedEmployees: processedCount,
        },
      },
    });

    safeRevalidate("/hr/payroll");
    return {
      success: true,
      message: `Successfully processed payroll for ${processedCount} employees for Period ${getEthiopianPayrollMonthName(month)} ${year} ዓ.ም.`,
    };
  } catch (error: any) {
    console.error("Error generating payroll:", error);
    return {
      success: false,
      message: error.message || "Failed to generate monthly payroll.",
    };
  }
}

export async function updatePayrollRecord(
  id: string,
  formData: FormData
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateInput(UpdatePayrollRecordSchema, {
      id,
      basicSalary: formData.get("basicSalary"),
      allowances: formData.get("allowances"),
    });

    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const existingRecord = await prisma.payrollRecord.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existingRecord) {
      return { success: false, message: "Payroll record not found." };
    }

    if (existingRecord.employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, existingRecord.employee.projectId, "VIEW_FINANCIALS");
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to manage payroll for this project." };
      }
    }

    const { basicSalary, allowances } = validation.data;

    const loanDeduction = Number(existingRecord.loanDeduction) || 0;
    const employeePension = Math.round(basicSalary * 0.07 * 100) / 100;
    const taxableAllowance = Math.max(0, allowances - 2200);
    const taxableGross = basicSalary + taxableAllowance;
    const tax = Math.max(0, await calculateEthiopianTax(taxableGross));
    const totalDeductions = Math.round((employeePension + loanDeduction) * 100) / 100;
    const netPay = Math.round((basicSalary + allowances - tax - totalDeductions) * 100) / 100;

    const updated = await prisma.payrollRecord.update({
      where: { id },
      data: {
        basicSalary,
        allowances,
        deductions: totalDeductions,
        taxAmount: tax,
        loanDeduction,
        netPay,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PAYROLL_RECORD",
        entity: "PayrollRecord",
        entityId: id,
        changes: {
          basicSalary,
          allowances,
          taxAmount: tax,
          deductions: totalDeductions,
          loanDeduction,
          netPay,
        },
      },
    });

    safeRevalidate("/hr/payroll");
    return { success: true, message: "Payroll record updated successfully." };
  } catch (error: any) {
    console.error("Error updating payroll record:", error);
    return { success: false, message: error.message || "Failed to update record." };
  }
}

export type PayrollBatchStatus = "DRAFT" | "CHECKED" | "VERIFIED" | "APPROVED" | "PAID";

export async function updatePayrollStatus(
  id: string,
  status: PayrollBatchStatus
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "FIN_APPROVE_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateInput(UpdatePayrollStatusSchema, { id, status });
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    await prisma.payrollRecord.update({
      where: { id },
      data: { status },
    });

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PAYROLL_STATUS",
        entity: "PayrollRecord",
        entityId: id,
        changes: { status },
      },
    });

    safeRevalidate("/hr/payroll");
    return { success: true, message: `Status updated to ${status}.` };
  } catch (error: any) {
    console.error("Error updating payroll status:", error);
    return { success: false, message: error.message || "Failed to update status." };
  }
}

export async function batchUpdatePayrollStatus(
  month: number,
  year: number,
  status: PayrollBatchStatus,
  postGeneralLedger: boolean = false
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "FIN_APPROVE_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateInput(BatchUpdatePayrollStatusSchema, {
      month,
      year,
      status,
      postGeneralLedger,
    });
    if (!validation.success) {
      return { success: false, message: validation.error };
    }
    const records = await prisma.payrollRecord.findMany({
      where: { month, year },
      include: { employee: true },
    });

    if (records.length === 0) {
      return { success: false, message: `No records found for period ${month}/${year}.` };
    }

    await prisma.payrollRecord.updateMany({
      where: { month, year },
      data: { status },
    });

    // Settle active loan installments associated with this payroll period when disbursed
    if (status === "PAID") {
      const activePendingInstallments = await prisma.employeeLoanInstallment.findMany({
        where: {
          month,
          year,
          status: "PENDING",
          isPostponed: false,
          loan: { status: "ACTIVE" },
        },
        include: { loan: true },
      });

      for (const inst of activePendingInstallments) {
        const amt = Number(inst.scheduledAmount);
        const newPaid = Number(inst.loan.totalPaid) + amt;
        const newOutstanding = Math.max(0, Number(inst.loan.outstandingBalance) - amt);
        const isCompleted = newOutstanding <= 0;

        await prisma.$transaction([
          prisma.employeeLoanInstallment.update({
            where: { id: inst.id },
            data: {
              status: "PAID",
              paidAmount: amt,
              paidAt: new Date(),
            },
          }),
          prisma.employeeLoan.update({
            where: { id: inst.loan.id },
            data: {
              totalPaid: newPaid,
              outstandingBalance: newOutstanding,
              status: isCompleted ? "COMPLETED" : "ACTIVE",
            },
          }),
        ]);
      }
    }

    // Automated General Ledger Journal Posting when Disbursing (PAID)
    if (status === "PAID" && postGeneralLedger) {
      const totalBasic = records.reduce((acc, r) => acc + Number(r.basicSalary), 0);
      const totalAllowances = records.reduce((acc, r) => acc + Number(r.allowances), 0);
      const totalGross = Math.round((totalBasic + totalAllowances) * 100) / 100;
      const totalTax = Math.round(records.reduce((acc, r) => acc + Number(r.taxAmount), 0) * 100) / 100;
      const totalEmpPension7 = Math.round(records.reduce((acc, r) => acc + Number(r.deductions), 0) * 100) / 100;
      const totalEmployerPension11 = Math.round(totalBasic * 0.11 * 100) / 100;
      const totalPension18 = Math.round((totalEmpPension7 + totalEmployerPension11) * 100) / 100;
      const totalDebits = Math.round((totalGross + totalEmployerPension11) * 100) / 100;

      // Exact credit balancing
      const creditTaxPension = Math.round((totalTax + totalPension18) * 100) / 100;
      const creditBankNet = Math.round((totalDebits - creditTaxPension) * 100) / 100;

      // Ensure accounts exist with upsert
      const laborAccount = await prisma.account.upsert({
        where: { accountCode: "5100" },
        update: {},
        create: {
          accountCode: "5100",
          accountName: "Direct Construction Labor & Site Wages",
          type: "EXPENSE",
        },
      });

      const adminAccount = await prisma.account.upsert({
        where: { accountCode: "6000" },
        update: {},
        create: {
          accountCode: "6000",
          accountName: "Head Office Administrative Expenses",
          type: "EXPENSE",
        },
      });

      const taxPensionAccount = await prisma.account.upsert({
        where: { accountCode: "2200" },
        update: {},
        create: {
          accountCode: "2200",
          accountName: "Statutory Employment Tax & Pension Payable",
          type: "LIABILITY",
        },
      });

      const cbeBankAccount = await prisma.account.upsert({
        where: { accountCode: "1000" },
        update: {},
        create: {
          accountCode: "1000",
          accountName: "Cash in Bank (Commercial Bank of Ethiopia)",
          type: "ASSET",
        },
      });

      const ref = `JV-PR-${year}-${String(month).padStart(2, "0")}`;

      // Remove existing journal entries for this period to guarantee idempotency
      await prisma.transaction.deleteMany({
        where: { reference: ref },
      });

      // Create Balanced Double-Entry Journal Transactions (Total Debits == Total Credits)
      await prisma.$transaction([
        // DR 5100: Direct Labor & Wages (Gross Basic + Allowances)
        prisma.transaction.create({
          data: {
            accountId: laborAccount.id,
            type: "DEBIT",
            amount: totalGross,
            reference: ref,
            description: `Payroll Direct Labor & Wages - Period ${month}/${year}`,
          },
        }),
        // DR 6000: Admin Expense (Employer 11% POEPA Pension)
        prisma.transaction.create({
          data: {
            accountId: adminAccount.id,
            type: "DEBIT",
            amount: totalEmployerPension11,
            reference: ref,
            description: `Employer POEPA 11% Pension Contribution - Period ${month}/${year}`,
          },
        }),
        // CR 2200: Statutory Withholding Payable (Income Tax + 18% Total Pension)
        prisma.transaction.create({
          data: {
            accountId: taxPensionAccount.id,
            type: "CREDIT",
            amount: creditTaxPension,
            reference: ref,
            description: `Statutory MoREV Tax & POEPA Pension Payable - Period ${month}/${year}`,
          },
        }),
        // CR 1000: Cash at CBE (Net Salaries Disbursed)
        prisma.transaction.create({
          data: {
            accountId: cbeBankAccount.id,
            type: "CREDIT",
            amount: creditBankNet,
            reference: ref,
            description: `Electronic Bank Salary Disbursement (CBE) - Period ${month}/${year}`,
          },
        }),
      ]);
    }

    await prisma.auditLog.create({
      data: {
        action: "BATCH_PAYROLL_STATUS_UPDATE",
        entity: "PayrollRecord",
        entityId: `${month}-${year}`,
        changes: {
          month,
          year,
          status,
          recordsCount: records.length,
          glPosted: status === "PAID" && postGeneralLedger,
        },
      },
    });

    safeRevalidate("/hr/payroll");
    safeRevalidate("/finance/ledger");
    safeRevalidate("/finance/statements");

    const statusLabels: Record<PayrollBatchStatus, string> = {
      DRAFT: "Draft (የተዘጋጀ)",
      CHECKED: "Checked by Sr. HR Officer (በከፍተኛ የሰው ኃይል ኦፊሰር የተመረመረ)",
      VERIFIED: "Verified by Head of HR & Admin (በመምሪያ ኃላፊ የተረጋገጠ)",
      APPROVED: "Approved by General Manager (በዋና ሥራ አስኪያጅ የጸደቀ)",
      PAID: "Disbursed via Bank & Posted to General Ledger (የተከፈለ)",
    };

    return {
      success: true,
      message: `Batch status updated to ${statusLabels[status]} for ${records.length} staff records${
        status === "PAID" && postGeneralLedger ? " & balanced GL Journal Voucher posted." : "."
      }`,
    };
  } catch (error: any) {
    console.error("Error batch updating payroll status:", error);
    return { success: false, message: error.message || "Failed to update records." };
  }
}

export async function deletePayrollRecord(id: string): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to delete payroll records." };
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return { success: false, message: "Valid payroll record ID is required." };
    }

    const record = await prisma.payrollRecord.findUnique({
      where: { id: id.trim() },
      include: { employee: true },
    });

    if (!record) {
      return { success: false, message: "Payroll record not found." };
    }

    if (record.employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, record.employee.projectId, "VIEW_FINANCIALS");
      if (!hasAccess) {
        return { success: false, message: "Unauthorized: You do not have clearance to delete payroll records for this project." };
      }
    }

    if (record.status === "PAID") {
      return {
        success: false,
        message: "Cannot delete a disbursed (PAID) payroll record with posted General Ledger journal transactions.",
      };
    }

    await prisma.payrollRecord.delete({
      where: { id: id.trim() },
    });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_PAYROLL_RECORD",
        entity: "PayrollRecord",
        entityId: id,
        changes: {
          employeeCode: record.employee.employeeCode,
          employeeName: `${record.employee.firstName} ${record.employee.lastName}`,
          month: record.month,
          year: record.year,
          netPay: record.netPay,
          status: record.status,
        },
      },
    });

    safeRevalidate("/hr/payroll");
    return {
      success: true,
      message: `Payroll record for ${record.employee.firstName} ${record.employee.lastName} deleted successfully.`,
    };
  } catch (error: any) {
    console.error("Error deleting payroll record:", error);
    return { success: false, message: error.message || "Failed to delete payroll record." };
  }
}

/**
 * Posts the monthly payroll to General Ledger as an AABE & IFRS compliant
 * double-entry Journal Voucher (e.g. JV-PR-2019-01).
 */
export async function postPayrollToGeneralLedger(
  month: number,
  year: number,
  projectId?: string | null
): Promise<{ success: boolean; message?: string; reference?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized: Permission denied to post payroll journal." };
    }

    const reference = `JV-PR-${year}-${String(month).padStart(2, "0")}`;

    // Check if already posted
    const existing = await prisma.transaction.findFirst({
      where: { reference },
    });

    if (existing) {
      return {
        success: false,
        message: `Journal Voucher "${reference}" is already posted to the General Ledger.`,
        reference,
      };
    }

    // Fetch payroll records for this period
    const records = await prisma.payrollRecord.findMany({
      where: {
        month,
        year,
      },
      include: {
        employee: true,
      },
    });

    if (records.length === 0) {
      return {
        success: false,
        message: `No payroll records found for Month ${month}, Year ${year}. Please generate payroll first.`,
      };
    }

    // Calculate aggregated totals
    let totalGross = 0;
    let totalBasic = 0;
    let totalTax = 0;
    let totalDeductions = 0;
    let totalLoanDeduction = 0;
    let totalNet = 0;

    for (const pr of records) {
      const basic = Number(pr.basicSalary);
      const allow = Number(pr.allowances);
      const gross = basic + allow;
      const tax = Number(pr.taxAmount);
      const ded = Number(pr.deductions);
      const loan = Number(pr.loanDeduction || 0);
      const net = Number(pr.netPay);

      totalBasic += basic;
      totalGross += gross;
      totalTax += tax;
      totalDeductions += ded;
      totalLoanDeduction += loan;
      totalNet += net;
    }

    const totalEmployerPension = Math.round(totalBasic * 0.11 * 100) / 100;
    const totalEmployeePension = Math.max(0, Math.round((totalDeductions - totalLoanDeduction) * 100) / 100);
    const totalPension18 = Math.round((totalEmployeePension + totalEmployerPension) * 100) / 100;
    const totalStatutoryPayable = Math.round((totalTax + totalPension18) * 100) / 100;

    const debitTotal = Math.round((totalGross + totalEmployerPension) * 100) / 100;
    const creditTotal = Math.round((totalStatutoryPayable + totalNet + totalLoanDeduction) * 100) / 100;

    // Verify balance
    const variance = Math.abs(debitTotal - creditTotal);
    if (variance > 0.05) {
      return {
        success: false,
        message: `Journal voucher is out of balance by ${variance.toFixed(2)} ETB. Total Debits: ${debitTotal}, Total Credits: ${creditTotal}.`,
      };
    }

    // Ensure accounts exist
    const [acc5100, acc6000, acc2200, acc1000] = await Promise.all([
      prisma.account.upsert({
        where: { accountCode: "5100" },
        update: {},
        create: {
          accountCode: "5100",
          accountName: "Direct Construction Labor & Site Wages",
          type: "EXPENSE",
          balance: 0,
        },
      }),
      prisma.account.upsert({
        where: { accountCode: "6000" },
        update: {},
        create: {
          accountCode: "6000",
          accountName: "Head Office Administrative Expenses (Employer Pension)",
          type: "EXPENSE",
          balance: 0,
        },
      }),
      prisma.account.upsert({
        where: { accountCode: "2200" },
        update: {},
        create: {
          accountCode: "2200",
          accountName: "Statutory Employment Tax & Pension Payable (MoREV & POEPA)",
          type: "LIABILITY",
          balance: 0,
        },
      }),
      prisma.account.upsert({
        where: { accountCode: "1000" },
        update: {},
        create: {
          accountCode: "1000",
          accountName: "Cash in Bank - Commercial Bank of Ethiopia (CBE)",
          type: "ASSET",
          balance: 0,
        },
      }),
    ]);

    const txDate = new Date();
    const description = `Monthly Payroll Disbursement & Statutory Accrual: Month ${month}/${year} (${records.length} Employees)`;

    // Post in transaction
    await prisma.$transaction(async (tx) => {
      // 1. Debit Direct Construction Labor (5100)
      await tx.transaction.create({
        data: {
          accountId: acc5100.id,
          type: "DEBIT",
          amount: totalGross,
          description,
          reference,
          projectId: projectId || null,
          transactionDate: txDate,
        },
      });
      await tx.account.update({
        where: { id: acc5100.id },
        data: { balance: { increment: totalGross } },
      });

      // 2. Debit Employer Pension Expense (6000)
      await tx.transaction.create({
        data: {
          accountId: acc6000.id,
          type: "DEBIT",
          amount: totalEmployerPension,
          description: `Employer 11% POEPA Pension Contribution: Month ${month}/${year}`,
          reference,
          projectId: projectId || null,
          transactionDate: txDate,
        },
      });
      await tx.account.update({
        where: { id: acc6000.id },
        data: { balance: { increment: totalEmployerPension } },
      });

      // 3. Credit Statutory Tax & Pension Payable (2200)
      await tx.transaction.create({
        data: {
          accountId: acc2200.id,
          type: "CREDIT",
          amount: totalStatutoryPayable,
          description: `MoREV Schedule A Income Tax (${totalTax.toFixed(2)}) + POEPA 18% Pension (${totalPension18.toFixed(2)})`,
          reference,
          projectId: projectId || null,
          transactionDate: txDate,
        },
      });
      await tx.account.update({
        where: { id: acc2200.id },
        data: { balance: { increment: totalStatutoryPayable } },
      });

      // 4. Credit Cash in Bank (1000) for Net Staff Disbursement
      await tx.transaction.create({
        data: {
          accountId: acc1000.id,
          type: "CREDIT",
          amount: totalNet,
          description: `Net Salary Disbursed via Commercial Bank of Ethiopia (CBE): Month ${month}/${year}`,
          reference,
          projectId: projectId || null,
          transactionDate: txDate,
        },
      });
      await tx.account.update({
        where: { id: acc1000.id },
        data: { balance: { decrement: totalNet } },
      });

      // 5. Update payroll records to "PAID"
      await tx.payrollRecord.updateMany({
        where: {
          month,
          year,
        },
        data: {
          status: "PAID",
        },
      });

      // 6. Audit Log
      await tx.auditLog.create({
        data: {
          action: "POST_PAYROLL_JOURNAL",
          entity: "Transaction",
          entityId: reference,
          changes: {
            month,
            year,
            reference,
            headcount: records.length,
            totalGross,
            totalEmployerPension,
            totalStatutoryPayable,
            totalNet,
            postedBy: auth.username,
            postedAt: txDate.toISOString(),
          },
        },
      });
    });

    safeRevalidate("/hr/payroll");
    safeRevalidate("/finance/ledger");
    safeRevalidate("/finance/statements");
    safeRevalidate("/finance");
    safeRevalidate("/finance/payroll-profiles");

    return {
      success: true,
      message: `Payroll Journal Voucher "${reference}" successfully posted to General Ledger! All ${records.length} payroll records updated to PAID.`,
      reference,
    };
  } catch (error: any) {
    console.error("Error posting payroll to General Ledger:", error);
    return {
      success: false,
      message: error.message || "Failed to post payroll to General Ledger.",
    };
  }
}

/**
 * Sync Approved Site Overtime from TimeSheets (Model TS-01) into Monthly Payroll
 * Automatically computes Labour Proclamation No. 1156/2019 statutory overtime
 */
export async function syncApprovedTimesheetsToPayroll(
  month: number,
  year: number
): Promise<{ success: boolean; message: string; count: number; totalOt: number }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to process payroll.", count: 0, totalOt: 0 };
    }

    const approvedTimesheets = await prisma.timeSheet.findMany({
      where: {
        month,
        year,
        status: "APPROVED",
        syncedToPayroll: false,
      },
      include: {
        employee: true,
      },
    });

    if (approvedTimesheets.length === 0) {
      return {
        success: false,
        message: `No pending approved timesheets found for Period ${getEthiopianPayrollMonthName(month)} ${year} ዓ.ም.`,
        count: 0,
        totalOt: 0,
      };
    }

    let syncedCount = 0;
    let totalOtSum = 0;

    for (const ts of approvedTimesheets) {
      const otAmount = Number(ts.grossOtPay) || 0;
      totalOtSum += otAmount;

      const existingPayroll = await prisma.payrollRecord.findUnique({
        where: {
          employeeId_month_year: {
            employeeId: ts.employeeId,
            month,
            year,
          },
        },
      });

      const basicSalary = Number(ts.employee.basicSalary) || 0;
      const currentAllowance = existingPayroll ? Number(existingPayroll.allowances) : 0;
      const newAllowance = Math.round((currentAllowance + otAmount) * 100) / 100;

      const loanDeduction = existingPayroll ? Number(existingPayroll.loanDeduction || 0) : 0;
      const employeePension = Math.round(basicSalary * 0.07 * 100) / 100;
      const taxableAllowance = Math.max(0, newAllowance - 2200);
      const taxableGross = basicSalary + taxableAllowance;
      const tax = Math.max(0, await calculateEthiopianTax(taxableGross));
      const totalDeductions = Math.round((employeePension + loanDeduction) * 100) / 100;
      const netPay = Math.round((basicSalary + newAllowance - tax - totalDeductions) * 100) / 100;

      if (existingPayroll) {
        await prisma.payrollRecord.update({
          where: { id: existingPayroll.id },
          data: {
            allowances: newAllowance,
            deductions: totalDeductions,
            taxAmount: tax,
            netPay,
          },
        });
      } else {
        await prisma.payrollRecord.create({
          data: {
            employeeId: ts.employeeId,
            month,
            year,
            basicSalary,
            allowances: newAllowance,
            deductions: totalDeductions,
            taxAmount: tax,
            loanDeduction: 0,
            netPay,
            status: "DRAFT",
          },
        });
      }

      await prisma.timeSheet.update({
        where: { id: ts.id },
        data: { syncedToPayroll: true },
      });

      syncedCount++;
    }

    await prisma.auditLog.create({
      data: {
        action: "SYNC_PERIOD_TIMESHEETS",
        entity: "PayrollRecord",
        entityId: `${month}-${year}`,
        changes: {
          month,
          year,
          syncedTimesheets: syncedCount,
          totalOtTransferred: totalOtSum,
        },
      },
    });

    safeRevalidate("/hr/payroll");
    safeRevalidate("/hr/timesheet");

    return {
      success: true,
      message: `Successfully synchronized ${syncedCount} approved site timesheets (${totalOtSum.toLocaleString()} ETB overtime) into Period ${getEthiopianPayrollMonthName(month)} ${year} ዓ.ም salary sheet!`,
      count: syncedCount,
      totalOt: totalOtSum,
    };
  } catch (error: any) {
    console.error("Error syncing timesheets to payroll:", error);
    return {
      success: false,
      message: error?.message || "Failed to sync timesheets to payroll.",
      count: 0,
      totalOt: 0,
    };
  }
}

/**
 * Apply Bulk Additional Payments / Allowances across multiple selected employees
 */
export async function applyBulkAdditionalPayment(
  payrollRecordIds: string[],
  category: "TRANSPORT" | "OVERTIME" | "SITE_ALLOWANCE" | "BONUS" | "LUMP_SUM",
  calculationType: "FIXED" | "PERCENTAGE",
  amount: number
): Promise<{ success: boolean; message: string; updatedCount: number }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to update payroll.", updatedCount: 0 };
    }

    if (!payrollRecordIds || payrollRecordIds.length === 0) {
      return { success: false, message: "No employee payroll records selected.", updatedCount: 0 };
    }

    if (amount <= 0) {
      return { success: false, message: "Additional payment amount must be greater than zero.", updatedCount: 0 };
    }

    const records = await prisma.payrollRecord.findMany({
      where: { id: { in: payrollRecordIds } },
      include: { employee: true },
    });

    let updatedCount = 0;

    for (const rec of records) {
      const basic = Number(rec.basicSalary) || 0;
      const currentAllowances = Number(rec.allowances) || 0;

      const delta =
        calculationType === "PERCENTAGE"
          ? Math.round(((basic * amount) / 100) * 100) / 100
          : Math.round(amount * 100) / 100;

      const newAllowances = Math.round((currentAllowances + delta) * 100) / 100;
      const loanDeduction = Number(rec.loanDeduction || 0);
      const employeePension = Math.round(basic * 0.07 * 100) / 100;
      const taxableAllowance = Math.max(0, newAllowances - 2200);
      const taxableGross = basic + taxableAllowance;
      const tax = Math.max(0, await calculateEthiopianTax(taxableGross));
      const totalDeductions = Math.round((employeePension + loanDeduction) * 100) / 100;
      const netPay = Math.round((basic + newAllowances - tax - totalDeductions) * 100) / 100;

      await prisma.payrollRecord.update({
        where: { id: rec.id },
        data: {
          allowances: newAllowances,
          deductions: totalDeductions,
          taxAmount: tax,
          netPay,
        },
      });

      updatedCount++;
    }

    await prisma.auditLog.create({
      data: {
        action: "APPLY_BULK_ADDITIONAL_PAYMENT",
        entity: "PayrollRecord",
        entityId: `bulk-${updatedCount}`,
        changes: {
          category,
          calculationType,
          value: amount,
          affectedRecordsCount: updatedCount,
        },
      },
    });

    safeRevalidate("/hr/payroll");

    return {
      success: true,
      message: `Successfully applied additional payment (${amount.toLocaleString()}${calculationType === "PERCENTAGE" ? "%" : " ETB"}) to ${updatedCount} employees on the salary sheet!`,
      updatedCount,
    };
  } catch (error: any) {
    console.error("Error applying bulk additional payment:", error);
    return {
      success: false,
      message: error?.message || "Failed to apply bulk additional payment.",
      updatedCount: 0,
    };
  }
}
