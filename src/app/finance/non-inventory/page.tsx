import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import NonInventoryClientView, {
  SerializedNonInventoryPayment,
} from "./NonInventoryClientView";

export const dynamic = "force-dynamic";

export default async function NonInventoryPaymentsPage({
  searchParams,
}: {
  searchParams?: Promise<{ category?: string }> | { category?: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const resolvedParams = searchParams ? await Promise.resolve(searchParams) : undefined;
  const initialCategory = resolvedParams?.category;

  const [payments, projects, bankAccounts] = await Promise.all([
    prisma.nonInventoryPayment.findMany({
      include: {
        project: {
          select: { id: true, name: true, code: true },
        },
        settlements: {
          orderBy: { settlementDate: "desc" },
        },
      },
      orderBy: { requestDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.bankAccount.findMany({
      select: { id: true, accountNumber: true, bankName: true, branchName: true },
      orderBy: { bankName: "asc" },
    }),
  ]);

  const serializedPayments: SerializedNonInventoryPayment[] = payments.map((p) => ({
    id: p.id,
    requestNo: p.requestNo,
    requestDate: p.requestDate.toISOString(),
    category: p.category,
    title: p.title,
    description: p.description,
    payeeType: p.payeeType,
    payeeName: p.payeeName,
    payeePhone: p.payeePhone,
    payeeDepartment: p.payeeDepartment,
    projectId: p.projectId,
    projectName: p.project?.name || null,
    projectCode: p.project?.code || null,
    department: p.department,
    amount: Number(p.amount),
    vatAmount: Number(p.vatAmount),
    whtAmount: Number(p.whtAmount),
    netPayable: Number(p.netPayable),
    paymentMethod: p.paymentMethod,
    bankName: p.bankName,
    bankAccountNo: p.bankAccountNo,
    chequeNo: p.chequeNo,
    referenceNo: p.referenceNo,
    status: p.status,
    approvalLevel: p.approvalLevel,
    requestedBy: p.requestedBy,
    auditedBy: p.auditedBy,
    auditedAt: p.auditedAt ? p.auditedAt.toISOString() : null,
    approvedBy: p.approvedBy,
    approvedAt: p.approvedAt ? p.approvedAt.toISOString() : null,
    disbursedBy: p.disbursedBy,
    disbursedAt: p.disbursedAt ? p.disbursedAt.toISOString() : null,
    isWorkAdvance: p.isWorkAdvance,
    advanceSettledAmount: Number(p.advanceSettledAmount),
    advanceBalance: Number(p.advanceBalance),
    settlementStatus: p.settlementStatus,
    settlementDueDate: p.settlementDueDate ? p.settlementDueDate.toISOString() : null,
    glJournalPosted: p.glJournalPosted,
    glJournalRef: p.glJournalRef,
    settlements: p.settlements.map((s) => ({
      id: s.id,
      settlementNo: s.settlementNo,
      settlementDate: s.settlementDate.toISOString(),
      spentAmount: Number(s.spentAmount),
      returnedAmount: Number(s.returnedAmount),
      receiptNumbers: s.receiptNumbers,
      expenseDetails: s.expenseDetails,
      verifiedBy: s.verifiedBy,
      status: s.status,
    })),
  }));

  return (
    <NonInventoryClientView
      initialPayments={serializedPayments}
      projects={projects}
      bankAccounts={bankAccounts}
      initialCategory={initialCategory}
    />
  );
}
