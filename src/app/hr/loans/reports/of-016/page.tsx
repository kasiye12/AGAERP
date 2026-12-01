import { prisma } from "@/lib/prisma";
import { requireModulePermission } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { seedLoansIfEmpty } from "@/lib/loanManager";
import {
  OF016LoanClientView,
  SerializedLoanDossier,
} from "./OF016LoanClientView";

export const dynamic = "force-dynamic";

export default async function OF016EmployeeLoanReportPage() {
  const auth = await requireModulePermission(undefined, "HR", "READ");
  if (!auth.allowed) {
    redirect("/unauthorized");
  }

  await seedLoansIfEmpty();

  const [rawLoans, rawProjects] = await Promise.all([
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
            code: true,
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
    prisma.project.findMany({
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const loans: SerializedLoanDossier[] = rawLoans.map((l) => {
    const basicSalary = l.employee.basicSalary
      ? Number(l.employee.basicSalary)
      : 0;
    const monthlyInstallment = Number(l.monthlyInstallment);
    const dtiPct =
      basicSalary > 0 ? (monthlyInstallment / basicSalary) * 100 : 0;

    return {
      id: l.id,
      loanNo: l.loanNo,
      employeeId: l.employeeId,
      employeeCode: l.employee.employeeCode,
      employeeName: `${l.employee.firstName} ${l.employee.lastName}`,
      employeeNameAm: l.employee.nameAmharic || "",
      department: l.employee.department,
      basicSalary,
      projectId: l.projectId,
      projectCode: l.project?.code || "HO",
      projectName: l.project?.name || "Head Office Pool",
      loanType: l.loanType,
      purpose: l.purpose,
      principalAmount: Number(l.principalAmount),
      repaymentPeriod: l.repaymentPeriod,
      monthlyInstallment,
      totalPaid: Number(l.totalPaid),
      outstandingBalance: Number(l.outstandingBalance),
      dtiPct,
      startMonth: l.startMonth,
      startYear: l.startYear,
      status: l.status,
      requestedAt: l.requestedAt.toISOString(),
      reviewedBy: l.reviewedBy,
      approvedBy: l.approvedBy,
      disbursedBy: l.disbursedBy,
      disbursedAt: l.disbursedAt ? l.disbursedAt.toISOString() : null,
      disbursementMode: l.disbursementMode,
      disbursementRef: l.disbursementRef,
      postponedCount: l.postponedCount,
      suspensionReason: l.suspensionReason,
      notes: l.notes,
      installments: l.installments.map((inst) => ({
        id: inst.id,
        installmentNo: inst.installmentNo,
        month: inst.month,
        year: inst.year,
        scheduledAmount: Number(inst.scheduledAmount),
        paidAmount: Number(inst.paidAmount),
        status: inst.status,
        isPostponed: inst.isPostponed,
        postponedToMonth: inst.postponedToMonth,
        postponedToYear: inst.postponedToYear,
        postponementReason: inst.postponementReason,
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
      })),
    };
  });

  return <OF016LoanClientView loans={loans} projects={rawProjects} />;
}
