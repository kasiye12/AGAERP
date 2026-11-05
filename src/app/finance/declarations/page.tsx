import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { DeclarationsClientView } from "./DeclarationsClientView";

export const dynamic = "force-dynamic";

export default async function TaxDeclarationsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const invoiceWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : undefined;

  const voucherWhere =
    accessibleProjectIds !== null
      ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
      : undefined;

  const [invoicesRaw, vouchersRaw, whtReceiptsRaw, companySetting, fiscalPeriods] =
    await Promise.all([
      prisma.clientInvoice.findMany({
        where: invoiceWhere,
        include: {
          project: { select: { id: true, code: true, name: true } },
          contract: { select: { id: true, contractNo: true, title: true } },
        },
        orderBy: { issueDate: "desc" },
      }),
      prisma.paymentVoucher.findMany({
        where: voucherWhere,
        include: {
          project: { select: { id: true, code: true, name: true } },
          supplier: { select: { id: true, name: true, tinNumber: true } },
        },
        orderBy: { voucherDate: "desc" },
      }),
      prisma.withholdingTaxReceipt.findMany({
        include: {
          paymentVoucher: {
            include: {
              project: { select: { id: true, code: true, name: true } },
              supplier: { select: { id: true, name: true, tinNumber: true } },
            },
          },
        },
        orderBy: { receiptDate: "desc" },
      }),
      prisma.companySetting.findFirst(),
      prisma.fiscalPeriod.findMany({
        orderBy: { periodNumber: "asc" },
      }),
    ]);

  const serializedInvoices = invoicesRaw.map((inv) => ({
    id: inv.id,
    invoiceNo: inv.invoiceNo,
    issueDate: inv.issueDate.toISOString(),
    clientName: inv.clientName,
    clientTin: inv.clientTin,
    clientVatNo: inv.clientVatNo,
    billingPeriod: inv.billingPeriod,
    title: inv.title,
    projectName: inv.project?.name,
    contractNo: inv.contract?.contractNo,
    grossValuation: Number(inv.grossValuation),
    advanceAmortization: Number(inv.advanceAmortization),
    retentionWithheld: Number(inv.retentionWithheld),
    vatAmount: Number(inv.vatAmount),
    whtAmount: Number(inv.whtAmount),
    totalInvoiceAmount: Number(inv.totalInvoiceAmount),
    netAmountBilled: Number(inv.netAmountBilled),
    status: inv.status,
  }));

  const serializedVouchers = vouchersRaw.map((pv) => ({
    id: pv.id,
    voucherNo: pv.voucherNo,
    voucherDate: pv.voucherDate.toISOString(),
    payeeName: pv.payeeName,
    payeeTin: pv.payeeTin,
    payeeVatNo: pv.payeeVatNo,
    category: pv.category,
    projectName: pv.project?.name,
    supplierName: pv.supplier?.name,
    grossAmount: Number(pv.grossAmount),
    vatAmount: Number(pv.vatAmount),
    whtAmount: Number(pv.whtAmount),
    totalInvoiceAmount: Number(pv.totalInvoiceAmount),
    netPayable: Number(pv.netPayable),
    status: pv.status,
  }));

  const serializedWhtReceipts = whtReceiptsRaw.map((w) => ({
    id: w.id,
    receiptNo: w.receiptNo,
    receiptDate: w.receiptDate.toISOString(),
    receiptDateEth: w.receiptDateEth,
    payeeName: w.payeeName,
    payeeTin: w.payeeTin,
    taxReason: w.taxReason,
    grossBase: Number(w.grossBase),
    taxRate: Number(w.taxRate),
    taxWithheld: Number(w.taxWithheld),
    remittedToMoREV: w.remittedToMoREV,
    remittanceDate: w.remittanceDate ? w.remittanceDate.toISOString() : null,
    morevBatchRef: w.morevBatchRef,
    voucherNo: w.paymentVoucher?.voucherNo,
    projectName: w.paymentVoucher?.project?.name,
  }));

  const serializedCompanySetting = companySetting
    ? {
        companyNameEn: companySetting.companyNameEn,
        companyNameAm: companySetting.companyNameAm,
        tinNumber: companySetting.tinNumber,
        vatNumber: companySetting.vatNumber,
        address: companySetting.address,
        phone: companySetting.phone,
      }
    : null;

  return (
    <div className="max-w-7xl mx-auto pb-16">
      <DeclarationsClientView
        invoices={serializedInvoices}
        vouchers={serializedVouchers}
        whtReceipts={serializedWhtReceipts}
        companySetting={serializedCompanySetting}
        fiscalPeriods={fiscalPeriods.map((fp) => ({
          id: fp.id,
          periodNumber: fp.periodNumber,
          periodNameAm: fp.periodNameAm,
          periodNameEn: fp.periodNameEn,
          fiscalYear: fp.fiscalYear,
          status: fp.status,
        }))}
      />
    </div>
  );
}
