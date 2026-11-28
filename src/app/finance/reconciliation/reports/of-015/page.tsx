import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF015ClientView,
  SerializedBankRecon,
  SerializedReconItem,
} from "./OF015ClientView";

export const dynamic = "force-dynamic";

export default async function OF015BankReconciliationReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const bankAccountWhere =
    accessibleProjectIds !== null
      ? {
          OR: [
            { projectId: null },
            { projectId: { in: accessibleProjectIds } },
          ],
        }
      : {};

  const reconWhere =
    accessibleProjectIds !== null
      ? {
          bankAccount: {
            OR: [
              { projectId: null },
              { projectId: { in: accessibleProjectIds } },
            ],
          },
        }
      : {};

  const [rawReconciliations, rawBankAccounts] = await Promise.all([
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
      select: {
        id: true,
        bankName: true,
        accountNumber: true,
      },
      orderBy: { bankName: "asc" },
    }),
  ]);

  const reconciliations: SerializedBankRecon[] = rawReconciliations.map((r) => ({
    id: r.id,
    reconciliationNo: r.reconciliationNo,
    formCode: r.formCode,
    docRef: r.docRef,
    issueNo: r.issueNo,
    bankAccountId: r.bankAccountId,
    bankName: r.bankAccount?.bankName || "Unknown Bank",
    accountNumber: r.bankAccount?.accountNumber || "N/A",
    branchName: r.bankAccount?.branchName || null,
    glAccountCode: r.bankAccount?.glAccountCode || "1000",
    currency: r.bankAccount?.currency || "ETB",
    periodStart: r.periodStart.toISOString(),
    periodEnd: r.periodEnd.toISOString(),
    periodNameEth: r.periodNameEth,
    fiscalYear: r.fiscalYear,
    statementEndingBalance: Number(r.statementEndingBalance || 0),
    depositsInTransit: Number(r.depositsInTransit || 0),
    outstandingChecks: Number(r.outstandingChecks || 0),
    bankDirectCredits: Number(r.bankDirectCredits || 0),
    bankDirectDebits: Number(r.bankDirectDebits || 0),
    bookEndingBalance: Number(r.bookEndingBalance || 0),
    adjustedBankBalance: Number(r.adjustedBankBalance || 0),
    adjustedBookBalance: Number(r.adjustedBookBalance || 0),
    discrepancy: Number(r.discrepancy || 0),
    status: r.status,
    notes: r.notes,
    preparedBy: r.preparedBy,
    verifiedBy: r.verifiedBy,
    approvedBy: r.approvedBy,
    approvedDate: r.approvedDate ? r.approvedDate.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
    items: (r.items || []).map(
      (item): SerializedReconItem => ({
        id: item.id,
        reconciliationId: item.reconciliationId,
        itemType: item.itemType,
        itemDate: item.itemDate.toISOString(),
        itemDateEth: item.itemDateEth,
        reference: item.reference,
        payeeOrPayer: item.payeeOrPayer,
        amount: Number(item.amount || 0),
        status: item.status,
        clearedDate: item.clearedDate ? item.clearedDate.toISOString() : null,
        notes: item.notes,
      })
    ),
  }));

  const bankAccounts = rawBankAccounts.map((b) => ({
    id: b.id,
    bankName: b.bankName,
    accountNumber: b.accountNumber,
  }));

  return (
    <OF015ClientView
      reconciliations={reconciliations}
      bankAccounts={bankAccounts}
    />
  );
}
