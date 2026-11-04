import { prisma } from "@/lib/prisma";
import { ReceivablesClientView } from "./ReceivablesClientView";
import { ContractOption, ProjectOption } from "./ReceivableModals";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function AccountsReceivablePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const invoiceWhere = accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : undefined;
  const receiptWhere = accessibleProjectIds !== null ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] } : undefined;
  const contractWhere = accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : undefined;
  const projectWhere = accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined;

  const [invoicesRaw, receiptsRaw, contractsRaw, projectsRaw] = await Promise.all([
    prisma.clientInvoice.findMany({
      where: invoiceWhere,
      include: {
        contract: {
          select: {
            id: true,
            contractNo: true,
            title: true,
            clientName: true,
          },
        },
        project: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        receipts: {
          select: {
            id: true,
            receiptNo: true,
            receiptDate: true,
            amount: true,
            clientWhtDeducted: true,
            totalCreditSettled: true,
            paymentMethod: true,
            bankName: true,
            transactionRef: true,
          },
        },
      },
      orderBy: { issueDate: "desc" },
    }),
    prisma.cashReceiptVoucher.findMany({
      where: receiptWhere,
      include: {
        clientInvoice: {
          select: {
            id: true,
            invoiceNo: true,
            title: true,
          },
        },
        contract: {
          select: {
            id: true,
            contractNo: true,
            title: true,
          },
        },
        project: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
      orderBy: { receiptDate: "desc" },
    }),
    prisma.contract.findMany({
      where: contractWhere,
      select: {
        id: true,
        contractNo: true,
        title: true,
        clientName: true,
        clientTin: true,
        projectId: true,
        project: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
      orderBy: { contractNo: "asc" },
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

  // Serialize Invoices
  const invoices = invoicesRaw.map((inv) => ({
    id: inv.id,
    invoiceNo: inv.invoiceNo,
    formCode: inv.formCode,
    docRef: inv.docRef,
    issueNo: inv.issueNo,
    contractId: inv.contractId,
    projectId: inv.projectId,
    clientName: inv.clientName,
    clientTin: inv.clientTin,
    clientVatNo: inv.clientVatNo,
    billingPeriod: inv.billingPeriod,
    ipcNumber: inv.ipcNumber,
    title: inv.title,
    description: inv.description,
    grossValuation: Number(inv.grossValuation),
    advanceAmortization: Number(inv.advanceAmortization),
    retentionWithheld: Number(inv.retentionWithheld),
    otherDeductions: Number(inv.otherDeductions),
    vatRate: Number(inv.vatRate),
    vatAmount: Number(inv.vatAmount),
    whtRate: Number(inv.whtRate),
    whtAmount: Number(inv.whtAmount),
    totalInvoiceAmount: Number(inv.totalInvoiceAmount),
    netAmountBilled: Number(inv.netAmountBilled),
    paidAmount: Number(inv.paidAmount),
    balanceDue: Number(inv.balanceDue),
    issueDate: inv.issueDate.toISOString(),
    issueDateEth: inv.issueDateEth,
    dueDate: inv.dueDate ? inv.dueDate.toISOString() : null,
    status: inv.status,
    certifiedByClient: inv.certifiedByClient,
    clientCertDate: inv.clientCertDate ? inv.clientCertDate.toISOString() : null,
    clientCertRef: inv.clientCertRef,
    remarks: inv.remarks,
    preparedBy: inv.preparedBy,
    approvedBy: inv.approvedBy,
    createdAt: inv.createdAt.toISOString(),
    updatedAt: inv.updatedAt.toISOString(),
    contract: inv.contract,
    project: inv.project,
    receipts: inv.receipts.map((r) => ({
      ...r,
      receiptDate: r.receiptDate.toISOString(),
      amount: Number(r.amount),
      clientWhtDeducted: Number(r.clientWhtDeducted),
      totalCreditSettled: Number(r.totalCreditSettled),
    })),
  }));

  // Serialize Receipts
  const receipts = receiptsRaw.map((rec) => ({
    id: rec.id,
    receiptNo: rec.receiptNo,
    formCode: rec.formCode,
    docRef: rec.docRef,
    receiptDate: rec.receiptDate.toISOString(),
    receiptDateEth: rec.receiptDateEth,
    clientInvoiceId: rec.clientInvoiceId,
    contractId: rec.contractId,
    projectId: rec.projectId,
    receivedFrom: rec.receivedFrom,
    payerTin: rec.payerTin,
    amount: Number(rec.amount),
    clientWhtDeducted: Number(rec.clientWhtDeducted),
    whtReceiptNo: rec.whtReceiptNo,
    totalCreditSettled: Number(rec.totalCreditSettled),
    paymentMethod: rec.paymentMethod,
    bankName: rec.bankName,
    bankBranch: rec.bankBranch,
    accountNumber: rec.accountNumber,
    transactionRef: rec.transactionRef,
    description: rec.description,
    status: rec.status,
    glJournalPosted: rec.glJournalPosted,
    glJournalRef: rec.glJournalRef,
    cashier: rec.cashier,
    auditedBy: rec.auditedBy,
    approvedBy: rec.approvedBy,
    createdAt: rec.createdAt.toISOString(),
    updatedAt: rec.updatedAt.toISOString(),
    clientInvoice: rec.clientInvoice,
    contract: rec.contract,
    project: rec.project,
  }));

  const contracts: ContractOption[] = contractsRaw.map((c) => ({
    id: c.id,
    contractNo: c.contractNo,
    title: c.title,
    clientName: c.clientName,
    clientTin: c.clientTin,
    projectId: c.projectId,
    project: c.project,
  }));

  const projects: ProjectOption[] = projectsRaw.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <ReceivablesClientView
        invoices={invoices}
        receipts={receipts}
        contracts={contracts}
        projects={projects}
      />
    </div>
  );
}
