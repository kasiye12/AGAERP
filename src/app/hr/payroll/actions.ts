"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

function calculateEthiopianTax(taxableIncome: number): number {
  if (taxableIncome <= 600) return 0;
  if (taxableIncome <= 1650) return taxableIncome * 0.10 - 60;
  if (taxableIncome <= 3200) return taxableIncome * 0.15 - 142.5;
  if (taxableIncome <= 5250) return taxableIncome * 0.20 - 302.5;
  if (taxableIncome <= 7800) return taxableIncome * 0.25 - 565;
  if (taxableIncome <= 10900) return taxableIncome * 0.30 - 955;
  return taxableIncome * 0.35 - 1500;
}

export async function generateMonthlyPayroll(month: number, year: number): Promise<void> {
  const activeEmployees = await prisma.employee.findMany({
    where: { status: "ACTIVE" }
  });

  for (const emp of activeEmployees) {
    const basic = Number(emp.basicSalary) || 0;
    // Standard transport/site allowance based on grade or role (estimated ~10% of basic, min 500)
    const allowance = basic > 15000 ? 2500 : basic > 8000 ? 1500 : 800;
    
    // Employee Pension (7% of Basic Salary)
    const employeePension = basic * 0.07;
    
    // Income Tax calculated on (Basic + taxable allowance, e.g. allowance over 600 is taxable)
    const taxableAllowance = Math.max(0, allowance - 600);
    const taxableGross = basic + taxableAllowance;
    const tax = Math.max(0, calculateEthiopianTax(taxableGross));
    
    const totalDeductions = employeePension; // Recorded under deductions in schema
    const netPay = (basic + allowance) - (tax + totalDeductions);

    await prisma.payrollRecord.upsert({
      where: {
        employeeId_month_year: {
          employeeId: emp.id,
          month,
          year
        }
      },
      update: {
        basicSalary: basic,
        allowances: allowance,
        deductions: totalDeductions,
        taxAmount: tax,
        netPay: netPay
      },
      create: {
        employeeId: emp.id,
        month,
        year,
        basicSalary: basic,
        allowances: allowance,
        deductions: totalDeductions,
        taxAmount: tax,
        netPay: netPay,
        status: "DRAFT"
      }
    });
  }

  revalidatePath("/hr/payroll");
}

export async function updatePayrollStatus(id: string, status: "APPROVED" | "PAID"): Promise<void> {
  await prisma.payrollRecord.update({
    where: { id },
    data: { status }
  });
  revalidatePath("/hr/payroll");
}

export async function batchUpdatePayrollStatus(month: number, year: number, status: "APPROVED" | "PAID"): Promise<void> {
  await prisma.payrollRecord.updateMany({
    where: { month, year },
    data: { status }
  });
  revalidatePath("/hr/payroll");
}
