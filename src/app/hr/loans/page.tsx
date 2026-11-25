import React from "react";
import { prisma } from "@/lib/prisma";
import { requireModulePermission } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { LoanClientView, SerializedLoan } from "./LoanClientView";
import { seedLoansIfEmpty } from "@/lib/loanManager";

export const dynamic = "force-dynamic";

export default async function EmployeeLoansPage() {
  const auth = await requireModulePermission(undefined, "HR", "READ");
  if (!auth.allowed) {
    redirect("/unauthorized");
  }

  // Ensure initial Ethiopian loans exist
  await seedLoansIfEmpty();

  const [rawLoans, rawEmployees, rawProjects, companySetting] = await Promise.all([
    prisma.employeeLoan.findMany({
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            nameAmharic: true,
            department: true,
            basicSalary: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
        installments: {
          orderBy: { installmentNo: "asc" },
        },
        repayments: {
          orderBy: { repaymentDate: "desc" },
        },
      },
      orderBy: { requestedAt: "desc" },
    }),
    prisma.employee.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        nameAmharic: true,
        department: true,
        basicSalary: true,
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { firstName: "asc" },
    }),
    prisma.project.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.companySetting.findFirst(),
  ]);

  // Serialize loans for Client Component
  const loans: SerializedLoan[] = rawLoans.map((l) => ({
    id: l.id,
    loanNo: l.loanNo,
    employeeId: l.employeeId,
    employee: {
      id: l.employee.id,
      employeeCode: l.employee.employeeCode,
      firstName: l.employee.firstName,
      lastName: l.employee.lastName,
      nameAmharic: l.employee.nameAmharic,
      department: l.employee.department,
      basicSalary: l.employee.basicSalary ? Number(l.employee.basicSalary) : null,
    },
    projectId: l.projectId,
    project: l.project ? { id: l.project.id, name: l.project.name } : null,
    loanType: l.loanType as any,
    purpose: l.purpose,
    principalAmount: Number(l.principalAmount),
    repaymentPeriod: l.repaymentPeriod,
    monthlyInstallment: Number(l.monthlyInstallment),
    totalPaid: Number(l.totalPaid),
    outstandingBalance: Number(l.outstandingBalance),
    startMonth: l.startMonth,
    startYear: l.startYear,
    status: l.status as any,
    requestedAt: l.requestedAt.toISOString(),
    reviewedBy: l.reviewedBy,
    reviewedAt: l.reviewedAt ? l.reviewedAt.toISOString() : null,
    approvedBy: l.approvedBy,
    approvedAt: l.approvedAt ? l.approvedAt.toISOString() : null,
    rejectionReason: l.rejectionReason,
    disbursedBy: l.disbursedBy,
    disbursedAt: l.disbursedAt ? l.disbursedAt.toISOString() : null,
    disbursementMode: l.disbursementMode,
    disbursementRef: l.disbursementRef,
    disbursementAccount: l.disbursementAccount,
    postponedCount: l.postponedCount,
    suspensionReason: l.suspensionReason,
    suspendedAt: l.suspendedAt ? l.suspendedAt.toISOString() : null,
    suspendedBy: l.suspendedBy,
    notes: l.notes,
    installments: l.installments.map((inst) => ({
      id: inst.id,
      installmentNo: inst.installmentNo,
      month: inst.month,
      year: inst.year,
      scheduledAmount: Number(inst.scheduledAmount),
      paidAmount: Number(inst.paidAmount),
      status: inst.status as any,
      isPostponed: inst.isPostponed,
      postponedToMonth: inst.postponedToMonth,
      postponedToYear: inst.postponedToYear,
      postponementReason: inst.postponementReason,
      postponedBy: inst.postponedBy,
      postponedAt: inst.postponedAt ? inst.postponedAt.toISOString() : null,
      originalInstallmentNo: inst.originalInstallmentNo,
      paidAt: inst.paidAt ? inst.paidAt.toISOString() : null,
    })),
    repayments: l.repayments.map((rep) => ({
      id: rep.id,
      repaymentNo: rep.repaymentNo,
      amount: Number(rep.amount),
      repaymentDate: rep.repaymentDate.toISOString(),
      repaymentType: rep.repaymentType,
      paymentReference: rep.paymentReference,
      month: rep.month,
      year: rep.year,
      recordedBy: rep.recordedBy,
      notes: rep.notes,
    })),
  }));

  const employees = rawEmployees.map((e) => ({
    id: e.id,
    employeeCode: e.employeeCode,
    firstName: e.firstName,
    lastName: e.lastName,
    nameAmharic: e.nameAmharic,
    department: e.department,
    basicSalary: e.basicSalary ? Number(e.basicSalary) : null,
    project: e.project ? { name: e.project.name } : null,
  }));

  return (
    <LoanClientView
      loans={loans}
      employees={employees}
      projects={rawProjects}
      companySetting={companySetting}
    />
  );
}
