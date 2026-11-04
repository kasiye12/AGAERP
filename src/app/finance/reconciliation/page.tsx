import { prisma } from "@/lib/prisma";
import { ReconciliationClientView } from "./ReconciliationClientView";
import { BankAccountOption, ProjectOption } from "./ReconciliationModals";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function BankReconciliationPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const projectWhere = accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined;
  const bankAccountWhere = accessibleProjectIds !== null
    ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
    : undefined;
  const reconWhere = accessibleProjectIds !== null
    ? {
        bankAccount: {
          OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }],
        },
      }
    : undefined;

  const [reconciliationsRaw, bankAccountsRaw, projectsRaw] = await Promise.all([
    prisma.bankReconciliation.findMany({
      where: reconWhere,
      include: {
        bankAccount: {
          select: {
            id: true,
            accountNumber: true,
            bankName: true,
            branchName: true,
            glAccountCode: true,
            currency: true,
            currentBankBalance: true,
            currentBookBalance: true,
          },
        },
        items: {
          orderBy: { itemDate: "desc" },
        },
      },
      orderBy: { periodEnd: "desc" },
    }),
    prisma.bankAccount.findMany({
      where: bankAccountWhere,
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
      orderBy: { bankName: "asc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

  // Serialize Reconciliations
  const reconciliations = reconciliationsRaw.map((r) => ({
    id: r.id,
    reconciliationNo: r.reconciliationNo,
    formCode: r.formCode,
    docRef: r.docRef,
    issueNo: r.issueNo,
    bankAccountId: r.bankAccountId,
    periodStart: r.periodStart.toISOString(),
    periodEnd: r.periodEnd.toISOString(),
    periodNameEth: r.periodNameEth,
    fiscalYear: r.fiscalYear,
    statementEndingBalance: Number(r.statementEndingBalance),
    depositsInTransit: Number(r.depositsInTransit),
    outstandingChecks: Number(r.outstandingChecks),
    bankDirectCredits: Number(r.bankDirectCredits),
    bankDirectDebits: Number(r.bankDirectDebits),
    bookEndingBalance: Number(r.bookEndingBalance),
    adjustedBankBalance: Number(r.adjustedBankBalance),
    adjustedBookBalance: Number(r.adjustedBookBalance),
    discrepancy: Number(r.discrepancy),
    status: r.status,
    notes: r.notes,
    preparedBy: r.preparedBy,
    verifiedBy: r.verifiedBy,
    approvedBy: r.approvedBy,
    approvedDate: r.approvedDate ? r.approvedDate.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    bankAccount: r.bankAccount
      ? {
          ...r.bankAccount,
          currentBankBalance: Number(r.bankAccount.currentBankBalance),
          currentBookBalance: Number(r.bankAccount.currentBookBalance),
        }
      : null,
    items: r.items.map((i) => ({
      id: i.id,
      reconciliationId: i.reconciliationId,
      itemType: i.itemType,
      itemDate: i.itemDate.toISOString(),
      itemDateEth: i.itemDateEth,
      reference: i.reference,
      payeeOrPayer: i.payeeOrPayer,
      amount: Number(i.amount),
      status: i.status,
      clearedDate: i.clearedDate ? i.clearedDate.toISOString() : null,
      notes: i.notes,
      createdAt: i.createdAt.toISOString(),
      updatedAt: i.updatedAt.toISOString(),
    })),
  }));

  // Serialize Bank Accounts
  const bankAccounts: BankAccountOption[] = bankAccountsRaw.map((a) => ({
    id: a.id,
    accountNumber: a.accountNumber,
    bankName: a.bankName,
    branchName: a.branchName,
    accountType: a.accountType,
    currency: a.currency,
    glAccountCode: a.glAccountCode,
    currentBookBalance: Number(a.currentBookBalance),
    currentBankBalance: Number(a.currentBankBalance),
    status: a.status,
    signatories: a.signatories,
    projectId: a.projectId,
    project: a.project,
  }));

  const projects: ProjectOption[] = projectsRaw.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <ReconciliationClientView
        reconciliations={reconciliations}
        bankAccounts={bankAccounts}
        projects={projects}
      />
    </div>
  );
}
