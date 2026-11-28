import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF012ClientView,
  SerializedClientInvoice,
  SerializedCashReceipt,
} from "./OF012ClientView";

export const dynamic = "force-dynamic";

export default async function OF012ReceivablesReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const projectFilter =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : {};

  const [rawInvoices, rawReceipts, projects] = await Promise.all([
    prisma.clientInvoice.findMany({
      where: projectFilter,
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        contract: {
          select: {
            id: true,
            contractNo: true,
          },
        },
        receipts: {
          select: {
            id: true,
          },
        },
      },
      orderBy: { issueDate: "desc" },
    }),
    prisma.cashReceiptVoucher.findMany({
      where: projectFilter,
      include: {
        clientInvoice: {
          select: {
            invoiceNo: true,
          },
        },
        project: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: { receiptDate: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: { code: "asc" },
    }),
  ]);

  const invoices: SerializedClientInvoice[] = rawInvoices.map((inv) => ({
    id: inv.id,
    invoiceNo: inv.invoiceNo,
    formCode: inv.formCode,
    docRef: inv.docRef,
    issueNo: inv.issueNo,
    contractId: inv.contractId,
    contractNo: inv.contract?.contractNo || "N/A",
    projectId: inv.projectId,
    projectName: inv.project?.name || "Unknown Project",
    projectCode: inv.project?.code || "N/A",
    clientName: inv.clientName,
    clientTin: inv.clientTin,
    clientVatNo: inv.clientVatNo,
    billingPeriod: inv.billingPeriod,
    ipcNumber: inv.ipcNumber,
    title: inv.title,
    description: inv.description,
    grossValuation: Number(inv.grossValuation || 0),
    advanceAmortization: Number(inv.advanceAmortization || 0),
    retentionWithheld: Number(inv.retentionWithheld || 0),
    otherDeductions: Number(inv.otherDeductions || 0),
    vatRate: Number(inv.vatRate || 15),
    vatAmount: Number(inv.vatAmount || 0),
    whtRate: Number(inv.whtRate || 2),
    whtAmount: Number(inv.whtAmount || 0),
    totalInvoiceAmount: Number(inv.totalInvoiceAmount || 0),
    netAmountBilled: Number(inv.netAmountBilled || 0),
    paidAmount: Number(inv.paidAmount || 0),
    balanceDue: Number(inv.balanceDue || 0),
    issueDate: inv.issueDate.toISOString(),
    issueDateEth: inv.issueDateEth,
    dueDate: inv.dueDate.toISOString(),
    status: inv.status,
    certifiedByClient: Boolean(inv.certifiedByClient),
    clientCertDate: inv.clientCertDate ? inv.clientCertDate.toISOString() : null,
    clientCertRef: inv.clientCertRef,
    remarks: inv.remarks,
    preparedBy: inv.preparedBy,
    approvedBy: inv.approvedBy,
    receiptsCount: inv.receipts?.length || 0,
  }));

  const receipts: SerializedCashReceipt[] = rawReceipts.map((r) => ({
    id: r.id,
    receiptNo: r.receiptNo,
    formCode: r.formCode,
    docRef: r.docRef,
    receiptDate: r.receiptDate.toISOString(),
    receiptDateEth: r.receiptDateEth,
    clientInvoiceId: r.clientInvoiceId,
    clientInvoiceNo: r.clientInvoice?.invoiceNo || null,
    projectId: r.projectId,
    projectCode: r.project?.code || null,
    projectName: r.project?.name || null,
    receivedFrom: r.receivedFrom,
    payerTin: r.payerTin,
    amount: Number(r.amount || 0),
    clientWhtDeducted: Number(r.clientWhtDeducted || 0),
    whtReceiptNo: r.whtReceiptNo,
    totalCreditSettled: Number(r.totalCreditSettled || 0),
    paymentMethod: r.paymentMethod,
    bankName: r.bankName,
    bankBranch: r.bankBranch,
    accountNumber: r.accountNumber,
    transactionRef: r.transactionRef,
    description: r.description,
    status: r.status,
    glJournalPosted: Boolean(r.glJournalPosted),
    glJournalRef: r.glJournalRef,
    cashier: r.cashier,
    auditedBy: r.auditedBy,
    approvedBy: r.approvedBy,
  }));

  return (
    <OF012ClientView
      invoices={invoices}
      receipts={receipts}
      projects={projects}
    />
  );
}
