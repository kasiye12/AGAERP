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
import {
  calculateUnifiedEthiopianPayroll,
  evaluateEthiopianPerDiem,
} from "@/lib/ethiopianPayrollTax";
import type { BatchPreparePayrollRowInput } from "./types";
import { startWorkflowForEntity } from "@/lib/workflowEngine";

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

export interface GeneratePayrollFilters {
  location?: string;
  department?: string;
  projectId?: string; // Optional: omit or "ALL" to generate across all staff; "UNASSIGNED" for non-project staff
}

export async function generateMonthlyPayroll(
  month: number,
  year: number,
  filters?: GeneratePayrollFilters
): Promise<{ success: boolean; message?: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message };
    }

    const validation = validateInput(GenerateMonthlyPayrollSchema, {
      month,
      year,
      location: filters?.location,
      department: filters?.department,
      projectId: filters?.projectId,
    });
    if (!validation.success) {
      return { success: false, message: validation.error };
    }

    const locationFilter = filters?.location && filters.location !== "ALL" ? filters.location : undefined;
    const departmentFilter = filters?.department && filters.department !== "ALL" ? filters.department : undefined;
    const projectFilter = filters?.projectId && filters.projectId !== "ALL" ? filters.projectId : undefined;

    const employeeWhere: Record<string, unknown> = { status: "ACTIVE" };
    if (locationFilter) employeeWhere.location = locationFilter;
    if (departmentFilter) employeeWhere.department = departmentFilter;
    if (projectFilter === "UNASSIGNED") {
      employeeWhere.projectId = null;
    } else if (projectFilter) {
      employeeWhere.projectId = projectFilter;
    }

    const [activeEmployees, salaryGrades] = await Promise.all([
      prisma.employee.findMany({
        where: employeeWhere,
        orderBy: { employeeCode: "asc" },
      }),
      prisma.salaryGrade.findMany({
        select: { code: true, transportAllowance: true, responsibilityAllowance: true },
      }),
    ]);

    const gradeAllowanceMap = new Map(
      salaryGrades.map((g) => [
        g.code,
        {
          transport: Math.round(Number(g.transportAllowance || 0) * 100) / 100,
          other: Math.round(Number(g.responsibilityAllowance || 0) * 100) / 100,
        },
      ])
    );

    if (activeEmployees.length === 0) {
      return {
        success: false,
        message: "No active employees matched the selected location/department/project filters.",
      };
    }

    let processedCount = 0;

    for (const emp of activeEmployees) {
      const basic = Number(emp.basicSalary) || 0;

      const existingRec = await prisma.payrollRecord.findUnique({
        where: {
          employeeId_month_year: {
            employeeId: emp.id,
            month,
            year,
          },
        },
      });

      // Preserve previously adjusted allowance split if record already exists; else split Non-Taxable Transport vs Taxable Prof/Other
      let transportAllowance = existingRec
        ? Number((existingRec as any).transportAllowance || 0)
        : 0;
      let otherAllowances = existingRec
        ? Number((existingRec as any).otherAllowances || 0)
        : 0;
      let allowance = existingRec ? Number(existingRec.allowances || 0) : 0;

      if (!existingRec) {
        if (emp.grade && gradeAllowanceMap.has(emp.grade)) {
          const gAlloc = gradeAllowanceMap.get(emp.grade)!;
          transportAllowance = gAlloc.transport;
          otherAllowances = gAlloc.other;
        } else {
          transportAllowance = 2200;
          if (emp.department === "Engineering" || emp.department === "Operations") {
            otherAllowances = basic > 30000 ? 2800 : 1300;
          } else if (emp.department === "Finance" || emp.department === "HR & Legal") {
            otherAllowances = 300;
          } else if (emp.department === "Logistics") {
            otherAllowances = 800;
          } else {
            otherAllowances = 0;
          }
        }
        allowance = Math.round((transportAllowance + otherAllowances) * 100) / 100;
      } else if (transportAllowance === 0 && otherAllowances === 0 && allowance > 0) {
        transportAllowance = Math.min(allowance, 2200);
        otherAllowances = Math.max(0, allowance - transportAllowance);
      }

      // Check approved unsynced Per Diem claims for this employee & period
      const periodPerDiems = await prisma.perDiemClaim.findMany({
        where: {
          employeeId: emp.id,
          month,
          year,
          status: { in: ["APPROVED", "SYNCED_TO_PAYROLL"] },
        },
      });

      const syncedPdTotal = periodPerDiems.reduce((s, p) => s + Number(p.grossAmount), 0);
      const syncedPdNonTaxable = periodPerDiems.reduce((s, p) => s + Number(p.nonTaxableAmount), 0);
      const syncedPdExcess = periodPerDiems.reduce((s, p) => s + Number(p.taxableExcessAmount), 0);
      const syncedPdDays = periodPerDiems.reduce((s, p) => s + Number(p.totalDays), 0);

      const perDiemAllowance =
        periodPerDiems.length > 0
          ? syncedPdTotal
          : Number(existingRec?.perDiemAllowance || 0);
      const perDiemDays =
        periodPerDiems.length > 0
          ? syncedPdDays
          : Number(existingRec?.perDiemDays || 0);
      const perDiemControlMode =
        periodPerDiems[0]?.controlMode ||
        existingRec?.perDiemControlMode ||
        "ETHIOPIAN_FULL_EXEMPT";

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

      // Evaluate configured rates & age-based automatic exemption
      const configuredEmpRate = emp.employeePensionRate !== null && emp.employeePensionRate !== undefined
        ? Number(emp.employeePensionRate)
        : 7;
      const configuredOrgRate = emp.employerPensionRate !== null && emp.employerPensionRate !== undefined
        ? Number(emp.employerPensionRate)
        : 11;
      const retirementAge = emp.retirementAge || 60;

      const calc = calculateUnifiedEthiopianPayroll({
        basicSalary: basic,
        allowances: allowance,
        transportAllowance,
        otherAllowances,
        perDiemAllowance,
        perDiemDays: perDiemDays || 1,
        perDiemControlMode,
        loanDeduction: totalLoanDeduction,
        dateOfBirth: emp.dateOfBirth,
        retirementAge,
        isPensionExempt: emp.isPensionExempt,
        pensionExemptReason: emp.pensionExemptReason,
        hasOtherCompanyPension: emp.hasOtherCompanyPension,
        employeePensionRatePercent: configuredEmpRate,
        employerPensionRatePercent: configuredOrgRate,
      });

      const finalNonTaxablePd =
        periodPerDiems.length > 0 ? syncedPdNonTaxable : calc.nonTaxablePerDiem;
      const finalExcessPd =
        periodPerDiems.length > 0 ? syncedPdExcess : calc.taxablePerDiemExcess;
      const finalTax =
        periodPerDiems.length > 0
          ? calculateUnifiedEthiopianPayroll({
              basicSalary: basic,
              allowances: allowance + finalExcessPd,
              transportAllowance,
              otherAllowances: otherAllowances + finalExcessPd,
              perDiemAllowance: 0,
              loanDeduction: totalLoanDeduction,
              dateOfBirth: emp.dateOfBirth,
              retirementAge,
              isPensionExempt: calc.isPensionExempt,
              pensionExemptReason: calc.pensionExemptReason,
              hasOtherCompanyPension: emp.hasOtherCompanyPension,
              employeePensionRatePercent: configuredEmpRate,
              employerPensionRatePercent: configuredOrgRate,
            }).incomeTax
          : calc.incomeTax;

      const totalDeductions = calc.totalStatutoryDeductions;
      const netPay =
        Math.round(
          (basic + allowance + perDiemAllowance - finalTax - totalDeductions) * 100
        ) / 100;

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
          allowances: calc.allowances,
          transportAllowance: calc.transportAllowance,
          otherAllowances: calc.otherAllowances,
          perDiemAllowance,
          nonTaxablePerDiem: finalNonTaxablePd,
          taxablePerDiemExcess: finalExcessPd,
          perDiemDays,
          perDiemControlMode,
          isPensionExempt: calc.isPensionExempt,
          pensionExemptReason: calc.pensionExemptReason,
          employeePensionRate: calc.employeePensionRatePercent,
          employerPensionRate: calc.employerPensionRatePercent,
          employeePension: calc.employeePension7,
          employerPension: calc.employerPension11,
          deductions: totalDeductions,
          taxAmount: finalTax,
          loanDeduction: totalLoanDeduction,
          netPay: netPay,
        },
        create: {
          employeeId: emp.id,
          month,
          year,
          basicSalary: basic,
          allowances: calc.allowances,
          transportAllowance: calc.transportAllowance,
          otherAllowances: calc.otherAllowances,
          perDiemAllowance,
          nonTaxablePerDiem: finalNonTaxablePd,
          taxablePerDiemExcess: finalExcessPd,
          perDiemDays,
          perDiemControlMode,
          isPensionExempt: calc.isPensionExempt,
          pensionExemptReason: calc.pensionExemptReason,
          employeePensionRate: calc.employeePensionRatePercent,
          employerPensionRate: calc.employerPensionRatePercent,
          employeePension: calc.employeePension7,
          employerPension: calc.employerPension11,
          deductions: totalDeductions,
          taxAmount: finalTax,
          loanDeduction: totalLoanDeduction,
          netPay: netPay,
          status: "DRAFT",
        },
      });

      if (periodPerDiems.length > 0) {
        await prisma.perDiemClaim.updateMany({
          where: { id: { in: periodPerDiems.map((p) => p.id) } },
          data: {
            payrollRecordId: payrollRecord.id,
            syncedToPayroll: true,
            status: "SYNCED_TO_PAYROLL",
          },
        });
      }

      // Link pending installments to this payroll record
      for (const inst of activeLoanInstallments) {
        await prisma.employeeLoanInstallment.update({
          where: { id: inst.id },
          data: { payrollRecordId: payrollRecord.id },
        });
      }

      processedCount++;
    }

    const scopeLabel = [
      locationFilter ? `Location: ${locationFilter}` : null,
      departmentFilter ? `Dept: ${departmentFilter}` : null,
      projectFilter ? `Project: ${projectFilter === "UNASSIGNED" ? "Head Office / No Project" : projectFilter}` : null,
    ]
      .filter(Boolean)
      .join(" | ");

    await prisma.auditLog.create({
      data: {
        action: "GENERATE_PAYROLL",
        entity: "PayrollRecord",
        entityId: `${month}-${year}`,
        changes: {
          month,
          year,
          location: locationFilter || "ALL",
          department: departmentFilter || "ALL",
          projectId: projectFilter || "ALL",
          processedEmployees: processedCount,
        },
      },
    });

    safeRevalidate("/hr/payroll");
    return {
      success: true,
      message: `Successfully processed payroll for ${processedCount} employees for ${getEthiopianPayrollMonthName(month)} ${year} ዓ.ም${scopeLabel ? ` (${scopeLabel})` : ""}.`,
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
      transportAllowance: formData.get("transportAllowance") ?? undefined,
      otherAllowances: formData.get("otherAllowances") ?? undefined,
      perDiemAllowance: formData.get("perDiemAllowance") ?? 0,
      perDiemDays: formData.get("perDiemDays") ?? 0,
      perDiemDailyRate: formData.get("perDiemDailyRate") ?? 0,
      perDiemControlMode: formData.get("perDiemControlMode") ?? "ETHIOPIAN_FULL_EXEMPT",
      distanceKm: formData.get("distanceKm") ?? 30,
      accommodationProvided: formData.get("accommodationProvided") === "true",
      isPensionExempt: formData.get("isPensionExempt") === "true",
      pensionExemptReason: formData.get("pensionExemptReason") ? String(formData.get("pensionExemptReason")) : null,
      hasOtherCompanyPension: formData.get("hasOtherCompanyPension") === "true",
      salarySheetPensionZero: formData.get("salarySheetPensionZero") === "true",
      employeePensionRate: formData.get("employeePensionRate") ?? undefined,
      employerPensionRate: formData.get("employerPensionRate") ?? undefined,
      syncEmployeeRates: formData.get("syncEmployeeRates") === "true",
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

    const {
      basicSalary,
      allowances,
      transportAllowance,
      otherAllowances,
      perDiemAllowance,
      perDiemDays,
      perDiemDailyRate,
      perDiemControlMode,
      distanceKm,
      accommodationProvided,
      isPensionExempt,
      pensionExemptReason,
      hasOtherCompanyPension,
      salarySheetPensionZero,
      forcePensionZero,
      employeePensionRate,
      employerPensionRate,
      syncEmployeeRates,
    } = validation.data;

    const loanDeduction = Number(existingRecord.loanDeduction) || 0;

    const isExemptFlag = Boolean(
      isPensionExempt || salarySheetPensionZero || forcePensionZero || hasOtherCompanyPension
    );

    const exemptReason =
      pensionExemptReason && pensionExemptReason !== "NONE"
        ? pensionExemptReason
        : hasOtherCompanyPension
        ? "OTHER_COMPANY_PENSION"
        : isExemptFlag
        ? "MANUAL_DISABLED"
        : null;

    const empRatePercent =
      employeePensionRate !== undefined && employeePensionRate !== null
        ? Number(employeePensionRate)
        : Number(existingRecord.employee.employeePensionRate ?? existingRecord.employeePensionRate ?? 7);
    const orgRatePercent =
      employerPensionRate !== undefined && employerPensionRate !== null
        ? Number(employerPensionRate)
        : Number(existingRecord.employee.employerPensionRate ?? existingRecord.employerPensionRate ?? 11);

    const calc = calculateUnifiedEthiopianPayroll({
      basicSalary,
      allowances,
      transportAllowance: transportAllowance ?? undefined,
      otherAllowances: otherAllowances ?? undefined,
      perDiemAllowance: perDiemAllowance ?? 0,
      perDiemDays: perDiemDays || 1,
      distanceKm: distanceKm ?? 30,
      accommodationProvided,
      perDiemControlMode,
      loanDeduction,
      dateOfBirth: existingRecord.employee.dateOfBirth,
      retirementAge: existingRecord.employee.retirementAge || 60,
      isPensionExempt: isExemptFlag,
      pensionExemptReason: exemptReason,
      hasOtherCompanyPension: Boolean(hasOtherCompanyPension),
      salarySheetPensionZero: Boolean(salarySheetPensionZero || forcePensionZero),
      employeePensionRatePercent: empRatePercent,
      employerPensionRatePercent: orgRatePercent,
    });

    const updated = await prisma.payrollRecord.update({
      where: { id },
      data: {
        basicSalary,
        allowances: calc.allowances,
        transportAllowance: calc.transportAllowance,
        otherAllowances: calc.otherAllowances,
        perDiemAllowance: calc.perDiemAllowance,
        nonTaxablePerDiem: calc.nonTaxablePerDiem,
        taxablePerDiemExcess: calc.taxablePerDiemExcess,
        perDiemDays: perDiemDays || 0,
        perDiemDailyRate:
          (perDiemDailyRate ?? 0) ||
          (perDiemDays > 0 ? Math.round((calc.perDiemAllowance / perDiemDays) * 100) / 100 : 0),
        perDiemControlMode: calc.perDiemEvaluation.controlMode,
        isPensionExempt: calc.isPensionExempt,
        pensionExemptReason: calc.pensionExemptReason,
        employeePensionRate: calc.employeePensionRatePercent,
        employerPensionRate: calc.employerPensionRatePercent,
        employeePension: calc.employeePension7,
        employerPension: calc.employerPension11,
        deductions: calc.totalStatutoryDeductions,
        taxAmount: calc.incomeTax,
        loanDeduction,
        netPay: calc.netPay,
      },
    });

    // Persist authorized user's pension toggle / separate rate changes back to Employee profile when requested or exemption changed
    if (
      syncEmployeeRates ||
      formData.has("isPensionExempt") ||
      formData.has("employeePensionRate") ||
      formData.has("employerPensionRate")
    ) {
      await prisma.employee.update({
        where: { id: existingRecord.employeeId },
        data: {
          isPensionExempt: calc.isPensionExempt,
          pensionExemptReason: calc.pensionExemptReason,
          hasOtherCompanyPension: Boolean(hasOtherCompanyPension),
          employeePensionRate: calc.employeePensionRatePercent,
          employerPensionRate: calc.employerPensionRatePercent,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "UPDATE_PAYROLL_RECORD",
        entity: "PayrollRecord",
        entityId: id,
        changes: {
          basicSalary,
          allowances,
          perDiemAllowance: calc.perDiemAllowance,
          nonTaxablePerDiem: calc.nonTaxablePerDiem,
          taxablePerDiemExcess: calc.taxablePerDiemExcess,
          isPensionExempt: calc.isPensionExempt,
          employeePension: calc.employeePension7,
          employerPension: calc.employerPension11,
          taxAmount: calc.incomeTax,
          deductions: calc.totalStatutoryDeductions,
          loanDeduction,
          netPay: calc.netPay,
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
      const totalPerDiem = records.reduce((acc, r) => acc + Number(r.perDiemAllowance || 0), 0);
      const totalGross = Math.round((totalBasic + totalAllowances + totalPerDiem) * 100) / 100;
      const totalTax = Math.round(records.reduce((acc, r) => acc + Number(r.taxAmount), 0) * 100) / 100;
      const totalEmpPension7 = Math.round(
        records.reduce((acc, r) => {
          const raw =
            r.employeePension !== null && r.employeePension !== undefined
              ? Number(r.employeePension)
              : Math.max(0, Number(r.deductions) - Number(r.loanDeduction || 0));
          return acc + (r.isPensionExempt ? 0 : raw);
        }, 0) * 100
      ) / 100;
      const totalEmployerPension11 = Math.round(
        records.reduce((acc, r) => {
          if (r.isPensionExempt) return acc;
          const raw =
            r.employerPension !== null && r.employerPension !== undefined && Number(r.employerPension) > 0
              ? Number(r.employerPension)
              : r.employeePension !== null && Number(r.employeePension) === 0
              ? 0
              : Number(r.basicSalary) * 0.11;
          return acc + raw;
        }, 0) * 100
      ) / 100;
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
      const perDiem = Number(pr.perDiemAllowance || 0);
      const gross = basic + allow + perDiem;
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
      const currentPerDiem = existingPayroll ? Number(existingPayroll.perDiemAllowance || 0) : 0;

      const isExemptTs =
        existingPayroll?.isPensionExempt ??
        ts.employee.isPensionExempt ??
        (existingPayroll && existingPayroll.employeePension !== null && Number(existingPayroll.employeePension) === 0);

      const exemptReasonTs =
        existingPayroll?.pensionExemptReason ??
        ts.employee.pensionExemptReason;

      const calc = calculateUnifiedEthiopianPayroll({
        basicSalary,
        allowances: newAllowance,
        perDiemAllowance: currentPerDiem,
        perDiemDays: existingPayroll?.perDiemDays || 1,
        perDiemControlMode: existingPayroll?.perDiemControlMode,
        loanDeduction,
        dateOfBirth: ts.employee.dateOfBirth,
        isPensionExempt: isExemptTs,
        pensionExemptReason: exemptReasonTs,
        hasOtherCompanyPension: ts.employee.hasOtherCompanyPension,
        salarySheetPensionZero: existingPayroll ? Number(existingPayroll.employeePension) === 0 : false,
      });

      if (existingPayroll) {
        await prisma.payrollRecord.update({
          where: { id: existingPayroll.id },
          data: {
            allowances: newAllowance,
            deductions: calc.totalStatutoryDeductions,
            employeePension: calc.employeePension7,
            employerPension: calc.employerPension11,
            isPensionExempt: calc.isPensionExempt,
            pensionExemptReason: calc.pensionExemptReason,
            taxAmount: calc.incomeTax,
            netPay: calc.netPay,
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
            deductions: calc.totalStatutoryDeductions,
            employeePension: calc.employeePension7,
            employerPension: calc.employerPension11,
            isPensionExempt: calc.isPensionExempt,
            pensionExemptReason: calc.pensionExemptReason,
            taxAmount: calc.incomeTax,
            loanDeduction: 0,
            netPay: calc.netPay,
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
  category: "TRANSPORT" | "OVERTIME" | "SITE_ALLOWANCE" | "BONUS" | "LUMP_SUM" | "PER_DIEM",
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
      const currentPerDiem = Number(rec.perDiemAllowance) || 0;

      const delta =
        calculationType === "PERCENTAGE"
          ? Math.round(((basic * amount) / 100) * 100) / 100
          : Math.round(amount * 100) / 100;

      const isPerDiem = category === "PER_DIEM";
      const newAllowances = isPerDiem
        ? currentAllowances
        : Math.round((currentAllowances + delta) * 100) / 100;
      const newPerDiem = isPerDiem
        ? Math.round((currentPerDiem + delta) * 100) / 100
        : currentPerDiem;

      const loanDeduction = Number(rec.loanDeduction || 0);

      const isExemptRec =
        rec.isPensionExempt ||
        rec.employee.isPensionExempt ||
        (rec.employeePension !== null && Number(rec.employeePension) === 0);

      const exemptReasonRec =
        rec.pensionExemptReason ||
        rec.employee.pensionExemptReason;

      const calc = calculateUnifiedEthiopianPayroll({
        basicSalary: basic,
        allowances: newAllowances,
        perDiemAllowance: newPerDiem,
        perDiemDays: rec.perDiemDays || 1,
        perDiemControlMode: isPerDiem ? "ETHIOPIAN_FULL_EXEMPT" : rec.perDiemControlMode,
        loanDeduction,
        dateOfBirth: rec.employee.dateOfBirth,
        isPensionExempt: isExemptRec,
        pensionExemptReason: exemptReasonRec,
        hasOtherCompanyPension: rec.employee.hasOtherCompanyPension,
        salarySheetPensionZero: rec.employeePension !== null ? Number(rec.employeePension) === 0 : false,
      });

      await prisma.payrollRecord.update({
        where: { id: rec.id },
        data: {
          allowances: newAllowances,
          perDiemAllowance: newPerDiem,
          nonTaxablePerDiem: calc.nonTaxablePerDiem,
          taxablePerDiemExcess: calc.taxablePerDiemExcess,
          perDiemControlMode: calc.perDiemEvaluation.controlMode,
          deductions: calc.totalStatutoryDeductions,
          employeePension: calc.employeePension7,
          employerPension: calc.employerPension11,
          isPensionExempt: calc.isPensionExempt,
          pensionExemptReason: calc.pensionExemptReason,
          taxAmount: calc.incomeTax,
          netPay: calc.netPay,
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
      message: `Successfully applied ${category === "PER_DIEM" ? "Non-Taxable Ethiopian Standard Per Diem" : "additional payment"} (${amount.toLocaleString()}${calculationType === "PERCENTAGE" ? "%" : " ETB"}) to ${updatedCount} employees on the salary sheet!`,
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

// =========================================================================
// ETHIOPIAN STANDARD NON-TAXABLE PER DIEM CONTROLLING (ውሎ አበል ቁጥጥር)
// Proclamation No. 979/2016 Art. 12 & Regulation No. 410/2017 Art. 8
// =========================================================================

export async function createPerDiemClaim(formData: FormData): Promise<{
  success: boolean;
  message: string;
  claimId?: string;
}> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to record per diem claims." };
    }

    const employeeId = String(formData.get("employeeId") || "").trim();
    const projectId = String(formData.get("projectId") || "").trim() || null;
    const month = Number(formData.get("month"));
    const year = Number(formData.get("year"));
    const destination = String(formData.get("destination") || "").trim();
    const purpose = String(formData.get("purpose") || "").trim();
    const distanceKm = Number(formData.get("distanceKm") || 0);
    const departureStr = String(formData.get("departureDate") || "");
    const returnStr = String(formData.get("returnDate") || "");
    const dailyRate = Number(formData.get("dailyRate") || 0);
    const accommodationProvided = formData.get("accommodationProvided") === "true";
    const controlMode = String(formData.get("controlMode") || "ETHIOPIAN_FULL_EXEMPT");
    const settlementMethod = String(formData.get("settlementMethod") || "PAYROLL");

    if (!employeeId || !destination || !purpose || !departureStr || !returnStr) {
      return { success: false, message: "Employee, destination, mission purpose, and travel dates are required." };
    }

    if (isNaN(dailyRate) || dailyRate <= 0) {
      return { success: false, message: "Daily per diem rate must be greater than 0 ETB." };
    }

    const departureDate = new Date(departureStr);
    const returnDate = new Date(returnStr);
    if (isNaN(departureDate.getTime()) || isNaN(returnDate.getTime()) || returnDate < departureDate) {
      return { success: false, message: "Return date must be on or after the departure date." };
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { id: true, firstName: true, lastName: true, basicSalary: true, projectId: true, department: true },
    });
    if (!employee) {
      return { success: false, message: "Employee not found." };
    }

    if (employee.projectId && auth.userId) {
      const hasAccess = await checkUserProjectAccess(auth.userId, employee.projectId, "VIEW_FINANCIALS");
      if (!hasAccess) {
        return { success: false, message: "Unauthorized for this project's per diem controlling." };
      }
    }

    // Per Diem Controlling Guard 1: Prevent overlapping active travel dates for same employee
    const overlapping = await prisma.perDiemClaim.findFirst({
      where: {
        employeeId,
        status: { in: ["PENDING", "APPROVED", "SYNCED_TO_PAYROLL"] },
        AND: [
          { departureDate: { lte: returnDate } },
          { returnDate: { gte: departureDate } },
        ],
      },
      select: { claimNumber: true, departureDate: true, returnDate: true },
    });
    if (overlapping) {
      return {
        success: false,
        message: `Overlapping Per Diem Control Alert: ${overlapping.claimNumber} already covers travel dates (${overlapping.departureDate.toISOString().slice(0, 10)} to ${overlapping.returnDate.toISOString().slice(0, 10)}) for ${employee.firstName} ${employee.lastName}.`,
      };
    }

    const totalDays =
      Math.max(
        1,
        Math.round((returnDate.getTime() - departureDate.getTime()) / (1000 * 3600 * 24)) + 1
      );
    const grossAmount = Math.round(totalDays * dailyRate * 100) / 100;

    const evalRes = evaluateEthiopianPerDiem({
      perDiemAmount: grossAmount,
      basicSalary: Number(employee.basicSalary) || 0,
      days: totalDays,
      distanceKm,
      accommodationProvided,
      controlMode,
    });

    const count = await prisma.perDiemClaim.count();
    const claimNumber = `PD-${year}-${String(count + 1).padStart(4, "0")}`;

    const created = await prisma.perDiemClaim.create({
      data: {
        claimNumber,
        employeeId,
        projectId: projectId || employee.projectId,
        month,
        year,
        destination,
        purpose,
        distanceKm,
        departureDate,
        returnDate,
        totalDays,
        dailyRate,
        grossAmount,
        accommodationProvided,
        controlMode: evalRes.controlMode,
        nonTaxableAmount: evalRes.nonTaxablePerDiem,
        taxableExcessAmount: evalRes.taxablePerDiemExcess,
        isTaxExempt: evalRes.isTaxExempt,
        complianceNote: evalRes.complianceNote,
        settlementMethod,
        status: "PENDING",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_PER_DIEM_CLAIM",
        entity: "PerDiemClaim",
        entityId: created.id,
        userId: auth.userId || null,
        changes: {
          claimNumber,
          employee: `${employee.firstName} ${employee.lastName}`,
          destination,
          distanceKm,
          totalDays,
          dailyRate,
          grossAmount,
          nonTaxableAmount: evalRes.nonTaxablePerDiem,
          taxableExcessAmount: evalRes.taxablePerDiemExcess,
        },
      },
    });

    try {
      await startWorkflowForEntity({
        entityType: "PerDiemClaim",
        entityId: created.id,
        entityRef: claimNumber,
        entityTitle: `Per Diem Claim - ${employee.firstName} ${employee.lastName} (${destination})`,
        amount: grossAmount,
        projectId: created.projectId,
        projectName: null,
        department: employee.department || "Field Operations",
        documentCategory: distanceKm > 25 ? "FIELD_MISSION" : "IN_CITY_LOCAL",
        days: totalDays,
        submittedById: employeeId,
        submittedByName: `${employee.firstName} ${employee.lastName}`,
      });
    } catch (wfErr) {
      console.warn("Workflow auto-start skipped or not configured for PerDiemClaim:", wfErr);
    }

    safeRevalidate("/hr/payroll");
    safeRevalidate("/finance/declarations");
    return {
      success: true,
      message: `Per Diem Claim ${claimNumber} registered (${grossAmount.toLocaleString()} ETB • ${evalRes.nonTaxablePerDiem.toLocaleString()} ETB Non-Taxable).`,
      claimId: created.id,
    };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to create per diem claim." };
  }
}

export async function approvePerDiemClaim(
  claimId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "FIN_APPROVE_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to approve per diem." };
    }

    const claim = await prisma.perDiemClaim.findUnique({ where: { id: claimId } });
    if (!claim) return { success: false, message: "Per diem claim not found." };

    await prisma.perDiemClaim.update({
      where: { id: claimId },
      data: {
        status: "APPROVED",
        approvedBy: auth.username || "Authorized Controller",
        approvedAt: new Date(),
      },
    });

    safeRevalidate("/hr/payroll");
    return { success: true, message: `Per Diem ${claim.claimNumber} approved for payroll settlement.` };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to approve per diem." };
  }
}

export async function rejectPerDiemClaim(
  claimId: string,
  reason: string
): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "APPROVE", "FIN_APPROVE_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized to reject per diem." };
    }

    await prisma.perDiemClaim.update({
      where: { id: claimId },
      data: {
        status: "REJECTED",
        remarks: reason || "Declined during Per Diem audit check",
      },
    });

    safeRevalidate("/hr/payroll");
    return { success: true, message: "Per diem claim rejected." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to reject per diem." };
  }
}

export async function deletePerDiemClaim(
  claimId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "DELETE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return { success: false, message: auth.message || "Unauthorized." };
    }

    const claim = await prisma.perDiemClaim.findUnique({ where: { id: claimId } });
    if (!claim) return { success: false, message: "Per diem claim not found." };
    if (claim.syncedToPayroll) {
      return { success: false, message: "Cannot delete a Per Diem claim already synced to payroll." };
    }

    await prisma.perDiemClaim.delete({ where: { id: claimId } });
    safeRevalidate("/hr/payroll");
    return { success: true, message: "Per diem claim removed." };
  } catch (error: any) {
    return { success: false, message: error?.message || "Failed to delete per diem claim." };
  }
}

export async function syncApprovedPerDiemsToPayroll(
  month: number,
  year: number
): Promise<{ success: boolean; message: string; count: number; totalNonTaxable: number }> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "UPDATE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Unauthorized.",
        count: 0,
        totalNonTaxable: 0,
      };
    }

    const claims = await prisma.perDiemClaim.findMany({
      where: {
        month,
        year,
        status: "APPROVED",
        syncedToPayroll: false,
        settlementMethod: "PAYROLL",
      },
      include: { employee: true },
    });

    if (claims.length === 0) {
      return {
        success: false,
        message: "No approved unsynced Per Diem claims found for this period.",
        count: 0,
        totalNonTaxable: 0,
      };
    }

    // Aggregate per employee in case an employee had multiple field trips this month
    const byEmp = new Map<string, typeof claims>();
    for (const c of claims) {
      const list = byEmp.get(c.employeeId) || [];
      list.push(c);
      byEmp.set(c.employeeId, list);
    }

    let syncedClaims = 0;
    let totalNonTaxable = 0;

    for (const [employeeId, empClaims] of byEmp.entries()) {
      const emp = empClaims[0].employee;
      const basicSalary = Number(emp.basicSalary) || 0;

      const addedGross = empClaims.reduce((s, c) => s + Number(c.grossAmount), 0);
      const addedNonTaxable = empClaims.reduce((s, c) => s + Number(c.nonTaxableAmount), 0);
      const addedExcess = empClaims.reduce((s, c) => s + Number(c.taxableExcessAmount), 0);
      const addedDays = empClaims.reduce((s, c) => s + Number(c.totalDays), 0);

      const existingPayroll = await prisma.payrollRecord.findUnique({
        where: { employeeId_month_year: { employeeId, month, year } },
      });

      const currAllow = existingPayroll ? Number(existingPayroll.allowances) : 0;
      const currPd = existingPayroll ? Number(existingPayroll.perDiemAllowance) : 0;
      const currNonTax = existingPayroll ? Number(existingPayroll.nonTaxablePerDiem) : 0;
      const currExcess = existingPayroll ? Number(existingPayroll.taxablePerDiemExcess) : 0;
      const currDays = existingPayroll ? Number(existingPayroll.perDiemDays) : 0;
      const loanDeduction = existingPayroll ? Number(existingPayroll.loanDeduction || 0) : 0;

      const newPd = Math.round((currPd + addedGross) * 100) / 100;
      const newNonTax = Math.round((currNonTax + addedNonTaxable) * 100) / 100;
      const newExcess = Math.round((currExcess + addedExcess) * 100) / 100;
      const newDays = currDays + addedDays;
      const avgDailyRate = newDays > 0 ? Math.round((newPd / newDays) * 100) / 100 : 0;

      // Compute tax adding only taxable excess (non-taxable Per Diem stays 0 tax!)
      const isExemptPd =
        existingPayroll?.isPensionExempt ??
        emp.isPensionExempt ??
        (existingPayroll && existingPayroll.employeePension !== null && Number(existingPayroll.employeePension) === 0);

      const exemptReasonPd =
        existingPayroll?.pensionExemptReason ??
        emp.pensionExemptReason;

      const taxCalc = calculateUnifiedEthiopianPayroll({
        basicSalary,
        allowances: currAllow + newExcess,
        perDiemAllowance: 0,
        loanDeduction,
        dateOfBirth: emp.dateOfBirth,
        isPensionExempt: isExemptPd,
        pensionExemptReason: exemptReasonPd,
        hasOtherCompanyPension: emp.hasOtherCompanyPension,
        salarySheetPensionZero: existingPayroll ? Number(existingPayroll.employeePension) === 0 : false,
      });

      const netPay =
        Math.round(
          (basicSalary + currAllow + newPd - taxCalc.incomeTax - taxCalc.totalStatutoryDeductions) *
            100
        ) / 100;

      const record = existingPayroll
        ? await prisma.payrollRecord.update({
            where: { id: existingPayroll.id },
            data: {
              perDiemAllowance: newPd,
              nonTaxablePerDiem: newNonTax,
              taxablePerDiemExcess: newExcess,
              perDiemDays: newDays,
              perDiemDailyRate: avgDailyRate,
              perDiemControlMode: empClaims[0].controlMode,
              taxAmount: taxCalc.incomeTax,
              deductions: taxCalc.totalStatutoryDeductions,
              employeePension: taxCalc.employeePension7,
              employerPension: taxCalc.employerPension11,
              isPensionExempt: taxCalc.isPensionExempt,
              pensionExemptReason: taxCalc.pensionExemptReason,
              netPay,
            },
          })
        : await prisma.payrollRecord.create({
            data: {
              employeeId,
              month,
              year,
              basicSalary,
              allowances: 0,
              perDiemAllowance: newPd,
              nonTaxablePerDiem: newNonTax,
              taxablePerDiemExcess: newExcess,
              perDiemDays: newDays,
              perDiemDailyRate: avgDailyRate,
              perDiemControlMode: empClaims[0].controlMode,
              taxAmount: taxCalc.incomeTax,
              deductions: taxCalc.totalStatutoryDeductions,
              employeePension: taxCalc.employeePension7,
              employerPension: taxCalc.employerPension11,
              isPensionExempt: taxCalc.isPensionExempt,
              pensionExemptReason: taxCalc.pensionExemptReason,
              loanDeduction: 0,
              netPay,
              status: "DRAFT",
            },
          });

      await prisma.perDiemClaim.updateMany({
        where: { id: { in: empClaims.map((c) => c.id) } },
        data: {
          payrollRecordId: record.id,
          syncedToPayroll: true,
          status: "SYNCED_TO_PAYROLL",
        },
      });

      syncedClaims += empClaims.length;
      totalNonTaxable += addedNonTaxable;
    }

    safeRevalidate("/hr/payroll");
    safeRevalidate("/finance/declarations");
    return {
      success: true,
      message: `Synchronized ${syncedClaims} approved Per Diem claims (${totalNonTaxable.toLocaleString()} ETB Non-Taxable) into Period ${getEthiopianPayrollMonthName(month)} ${year} ዓ.ም payroll.`,
      count: syncedClaims,
      totalNonTaxable,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to synchronize Per Diem claims.",
      count: 0,
      totalNonTaxable: 0,
    };
  }
}

/**
 * Multi-Employee Batch & Single-Row Payroll Preparation Save / Process Action.
 * Computes Overtime (OT), Absenteeism Deductions, Allowances, Bonuses, Loans, Other Deductions,
 * Schedule 'A' Income Tax, and POEPA Pension (respecting age >= 60 auto-exemption & custom rates).
 */
export async function batchSavePreparedPayrolls(input: {
  month: number;
  year: number;
  rows: BatchPreparePayrollRowInput[];
  targetStatus?: "DRAFT" | "APPROVED";
}): Promise<{
  success: boolean;
  message: string;
  processedCount: number;
  skippedLockedCount: number;
  errors: string[];
}> {
  try {
    const auth = await requireModulePermission(undefined, "HR", "CREATE", "FIN_PROCESS_PAYROLL");
    if (!auth.allowed) {
      return {
        success: false,
        message: auth.message || "Permission denied.",
        processedCount: 0,
        skippedLockedCount: 0,
        errors: [],
      };
    }

    const { month, year, rows } = input;
    if (!month || !year || !rows?.length) {
      return {
        success: false,
        message: "Select at least one employee row to prepare payroll.",
        processedCount: 0,
        skippedLockedCount: 0,
        errors: [],
      };
    }

    if (input.targetStatus === "APPROVED") {
      const approveAuth = await requireModulePermission(
        undefined,
        "HR",
        "APPROVE",
        "FIN_APPROVE_PAYROLL"
      );
      if (!approveAuth.allowed) {
        return {
          success: false,
          message: approveAuth.message || "Approval permission denied.",
          processedCount: 0,
          skippedLockedCount: 0,
          errors: [],
        };
      }
    }

    const empIds = rows.map((r) => r.employeeId);
    const [employees, existingRecords, loanInstallments] = await Promise.all([
      prisma.employee.findMany({
        where: { id: { in: empIds } },
      }),
      prisma.payrollRecord.findMany({
        where: { month, year, employeeId: { in: empIds } },
      }),
      prisma.employeeLoanInstallment.findMany({
        where: {
          month,
          year,
          status: "PENDING",
          isPostponed: false,
          loan: { employeeId: { in: empIds }, status: "ACTIVE" },
        },
        include: { loan: { select: { employeeId: true } } },
      }),
    ]);

    const empById = new Map(employees.map((e) => [e.id, e]));
    const recByEmpId = new Map(existingRecords.map((r) => [r.employeeId, r]));
    const loansByEmpId = new Map<string, typeof loanInstallments>();
    for (const inst of loanInstallments) {
      const list = loansByEmpId.get(inst.loan.employeeId) || [];
      list.push(inst);
      loansByEmpId.set(inst.loan.employeeId, list);
    }

    let processedCount = 0;
    let skippedLockedCount = 0;
    const errors: string[] = [];

    for (const row of rows) {
      const emp = empById.get(row.employeeId);
      if (!emp) {
        errors.push(`Employee record ${row.employeeId} not found.`);
        continue;
      }

      if (emp.projectId && auth.userId) {
        const hasAccess = await checkUserProjectAccess(
          auth.userId,
          emp.projectId,
          "VIEW_FINANCIALS"
        );
        if (!hasAccess) {
          errors.push(`Unauthorized project scope for ${emp.firstName} ${emp.lastName}.`);
          continue;
        }
      }

      const existing = recByEmpId.get(emp.id);
      if (existing && existing.status === "PAID") {
        skippedLockedCount++;
        continue;
      }

      const basicSalary = Math.max(0, Number(row.basicSalary) || 0);
      const hasSplit =
        row.transportAllowance !== undefined || row.otherAllowances !== undefined;
      const transportAllowance = hasSplit
        ? Math.max(0, Number(row.transportAllowance) || 0)
        : undefined;
      const otherAllowances = hasSplit
        ? Math.max(0, Number(row.otherAllowances) || 0)
        : undefined;
      const allowances = hasSplit
        ? Math.round(((transportAllowance || 0) + (otherAllowances || 0)) * 100) / 100
        : Math.max(0, Number(row.allowances) || 0);
      const overtimeHours = Math.max(0, Number(row.overtimeHours) || 0);
      const overtimePay = Math.max(0, Number(row.overtimePay) || 0);
      const dayOtHours = Math.max(0, Number(row.dayOtHours) || 0);
      const nightOtHours = Math.max(0, Number(row.nightOtHours) || 0);
      const restDayOtHours = Math.max(0, Number(row.restDayOtHours) || 0);
      const holidayOtHours = Math.max(0, Number(row.holidayOtHours) || 0);
      const absenceDays = Math.max(0, Number(row.absenceDays) || 0);
      const absenceDeduction = Math.max(0, Number(row.absenceDeduction) || 0);
      const bonusAmount = Math.max(0, Number(row.bonusAmount) || 0);
      const otherDeductions = Math.max(0, Number(row.otherDeductions) || 0);
      const perDiemAllowance = Math.max(
        0,
        Number(row.perDiemAllowance ?? existing?.perDiemAllowance ?? 0)
      );
      const empInsts = loansByEmpId.get(emp.id) || [];
      const scheduledLoans = empInsts.reduce(
        (s, inst) => s + Number(inst.scheduledAmount || 0),
        0
      );
      const loanDeduction = Math.max(
        0,
        Number(row.loanDeduction ?? existing?.loanDeduction ?? scheduledLoans)
      );

      const empRatePercent =
        row.employeePensionRate !== undefined
          ? Number(row.employeePensionRate)
          : Number(existing?.employeePensionRate ?? emp.employeePensionRate ?? 7);
      const orgRatePercent =
        row.employerPensionRate !== undefined
          ? Number(row.employerPensionRate)
          : Number(existing?.employerPensionRate ?? emp.employerPensionRate ?? 11);

      const calc = calculateUnifiedEthiopianPayroll({
        basicSalary,
        allowances,
        transportAllowance,
        otherAllowances,
        overtimePay,
        bonusAmount,
        absenceDeduction,
        otherDeductions,
        perDiemAllowance,
        perDiemDays: existing?.perDiemDays || 1,
        perDiemControlMode: existing?.perDiemControlMode || "ETHIOPIAN_FULL_EXEMPT",
        loanDeduction,
        dateOfBirth: emp.dateOfBirth,
        retirementAge: emp.retirementAge || 60,
        isPensionExempt: Boolean(row.isPensionExempt ?? emp.isPensionExempt),
        pensionExemptReason: row.pensionExemptReason ?? emp.pensionExemptReason,
        hasOtherCompanyPension: emp.hasOtherCompanyPension,
        employeePensionRatePercent: empRatePercent,
        employerPensionRatePercent: orgRatePercent,
      });

      const nextStatus = input.targetStatus || existing?.status || "DRAFT";

      const saved = await prisma.payrollRecord.upsert({
        where: {
          employeeId_month_year: {
            employeeId: emp.id,
            month,
            year,
          },
        },
        update: {
          basicSalary,
          allowances: calc.allowances,
          transportAllowance: calc.transportAllowance,
          otherAllowances: calc.otherAllowances,
          overtimeHours,
          overtimePay,
          dayOtHours,
          nightOtHours,
          restDayOtHours,
          holidayOtHours,
          absenceDays,
          absenceDeduction,
          bonusAmount,
          otherDeductions,
          perDiemAllowance: calc.perDiemAllowance,
          nonTaxablePerDiem: calc.nonTaxablePerDiem,
          taxablePerDiemExcess: calc.taxablePerDiemExcess,
          isPensionExempt: calc.isPensionExempt,
          pensionExemptReason: calc.pensionExemptReason,
          employeePensionRate: calc.employeePensionRatePercent,
          employerPensionRate: calc.employerPensionRatePercent,
          employeePension: calc.employeePension7,
          employerPension: calc.employerPension11,
          deductions: calc.totalStatutoryDeductions,
          taxAmount: calc.incomeTax,
          loanDeduction,
          netPay: calc.netPay,
          status: nextStatus,
        },
        create: {
          employeeId: emp.id,
          month,
          year,
          basicSalary,
          allowances: calc.allowances,
          transportAllowance: calc.transportAllowance,
          otherAllowances: calc.otherAllowances,
          overtimeHours,
          overtimePay,
          dayOtHours,
          nightOtHours,
          restDayOtHours,
          holidayOtHours,
          absenceDays,
          absenceDeduction,
          bonusAmount,
          otherDeductions,
          perDiemAllowance: calc.perDiemAllowance,
          nonTaxablePerDiem: calc.nonTaxablePerDiem,
          taxablePerDiemExcess: calc.taxablePerDiemExcess,
          perDiemDays: 0,
          perDiemControlMode: "ETHIOPIAN_FULL_EXEMPT",
          isPensionExempt: calc.isPensionExempt,
          pensionExemptReason: calc.pensionExemptReason,
          employeePensionRate: calc.employeePensionRatePercent,
          employerPensionRate: calc.employerPensionRatePercent,
          employeePension: calc.employeePension7,
          employerPension: calc.employerPension11,
          deductions: calc.totalStatutoryDeductions,
          taxAmount: calc.incomeTax,
          loanDeduction,
          netPay: calc.netPay,
          status: nextStatus,
        },
      });

      if (empInsts.length > 0) {
        await prisma.employeeLoanInstallment.updateMany({
          where: { id: { in: empInsts.map((i) => i.id) } },
          data: { payrollRecordId: saved.id },
        });
      }

      processedCount++;
    }

    await prisma.auditLog.create({
      data: {
        action: "BATCH_PREPARE_PAYROLL",
        entity: "PayrollRecord",
        entityId: `${month}-${year}`,
        changes: {
          month,
          year,
          processedCount,
          skippedLockedCount,
          targetStatus: input.targetStatus || "DRAFT",
        },
      },
    });

    safeRevalidate("/hr/payroll");
    safeRevalidate("/finance/declarations");
    safeRevalidate("/hr/payroll/reports/of-014");

    return {
      success: processedCount > 0 || errors.length === 0,
      message: `Prepared & saved payroll for ${processedCount} employee(s)${
        skippedLockedCount > 0 ? ` (${skippedLockedCount} PAID record(s) locked)` : ""
      }${input.targetStatus === "APPROVED" ? " as APPROVED" : ""}.`,
      processedCount,
      skippedLockedCount,
      errors,
    };
  } catch (error: any) {
    console.error("batchSavePreparedPayrolls error:", error);
    return {
      success: false,
      message: error?.message || "Failed to save prepared payroll records.",
      processedCount: 0,
      skippedLockedCount: 0,
      errors: [],
    };
  }
}
