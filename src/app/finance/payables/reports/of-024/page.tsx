import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getCompanySettings } from "@/lib/companySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/statutoryTaxes";
import { OF024ClientView, SerializedOF024WHTReceipt } from "./OF024ClientView";

export const dynamic = "force-dynamic";

interface OF024PageProps {
  searchParams: Promise<{ id?: string; project?: string; status?: string; reason?: string }>;
}

export default async function OF024WithholdingTaxReportPage({ searchParams }: OF024PageProps) {
  const company = await getCompanySettings();
  const params = (await searchParams) || {};

  const [rawReceipts, rawVouchersWithWht, projects] = await Promise.all([
    prisma.withholdingTaxReceipt.findMany({
      orderBy: { receiptDate: "desc" },
      include: {
        paymentVoucher: {
          include: {
            project: true,
            supplier: true,
            subContractor: true,
            purchaseOrder: true,
          },
        },
      },
    }),
    prisma.paymentVoucher.findMany({
      where: {
        whtAmount: { gt: 0 },
        withholdingReceipt: null,
      },
      include: {
        project: true,
        supplier: true,
        subContractor: true,
        purchaseOrder: true,
      },
      orderBy: { voucherDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, code: true, name: true, location: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const existingVoucherIds = new Set(rawReceipts.map((r) => r.paymentVoucherId));

  const receipts: SerializedOF024WHTReceipt[] = rawReceipts.map((r) => {
    const gross = Number(r.grossBase) || 0;
    const rate = Number(r.taxRate) || 2;
    const withheld = Number(r.taxWithheld) || 0;
    const pv = r.paymentVoucher;

    return {
      id: r.id,
      receiptNo: r.receiptNo,
      receiptDate: formatDeterministicDate(r.receiptDate),
      receiptDateEth: r.receiptDateEth || formatEthiopianDate(r.receiptDate),
      paymentVoucherId: r.paymentVoucherId,
      paymentVoucherNo: pv.voucherNo,
      invoiceRef: pv.invoiceRef || null,
      poNumber: pv.poNumber || pv.purchaseOrder?.poNumber || null,
      ipcNumber: pv.ipcNumber || null,
      withholdingAgentName: r.withholdingAgentName || company.companyNameEn || "TNT Construction & Trading",
      withholdingAgentTin: r.withholdingAgentTin || company.tinNumber || "0004589211",
      payeeName: r.payeeName,
      payeeNameAmharic: r.payeeNameAmharic || null,
      payeeTin: r.payeeTin || pv.payeeTin || "N/A",
      payeeType: pv.payeeType || "SUPPLIER",
      taxReason: r.taxReason || "SUPPLY_OF_GOODS",
      statutoryArticle: r.statutoryArticle || "Proclamation No. 979/2016 Art. 92",
      grossBase: gross,
      taxRate: rate,
      taxWithheld: withheld,
      remittedToMoREV: r.remittedToMoREV,
      remittanceDate: r.remittanceDate ? formatDeterministicDate(r.remittanceDate) : null,
      morevBatchRef: r.morevBatchRef || null,
      certifiedBy: r.certifiedBy || "Chief Tax Accountant",
      projectId: pv.projectId || null,
      projectName: pv.project?.name || "Head Office / Central Operations",
      projectCode: pv.project?.code || "HO-00",
      paymentMethod: pv.paymentMethod,
      bankName: pv.bankName || null,
      bankAccountNo: pv.bankAccountNo || null,
      checkOrReferenceNo: pv.checkOrReferenceNo || null,
    };
  });

  // Synthesize receipts for vouchers with withholding tax where receipt record was not explicitly generated
  for (const pv of rawVouchersWithWht) {
    if (existingVoucherIds.has(pv.id)) continue;

    const gross = Number(pv.grossAmount) || 0;
    const rate = Number(pv.whtRate) || 2;
    const withheld = Number(pv.whtAmount) || 0;

    receipts.push({
      id: `syn-${pv.id}`,
      receiptNo: pv.whtReceiptNo || `WHT-PND-${pv.voucherNo}`,
      receiptDate: formatDeterministicDate(pv.voucherDate),
      receiptDateEth: pv.voucherDateEth || formatEthiopianDate(pv.voucherDate),
      paymentVoucherId: pv.id,
      paymentVoucherNo: pv.voucherNo,
      invoiceRef: pv.invoiceRef || null,
      poNumber: pv.poNumber || pv.purchaseOrder?.poNumber || null,
      ipcNumber: pv.ipcNumber || null,
      withholdingAgentName: company.companyNameEn || "TNT Construction & Trading",
      withholdingAgentTin: company.tinNumber || "0004589211",
      payeeName: pv.payeeName,
      payeeNameAmharic: pv.payeeNameAmharic || null,
      payeeTin: pv.payeeTin || "N/A",
      payeeType: pv.payeeType || "SUPPLIER",
      taxReason: pv.category === "SUBCONTRACT_WORK" ? "SUPPLY_OF_SERVICES" : "SUPPLY_OF_GOODS",
      statutoryArticle: "Proclamation No. 979/2016 Art. 92",
      grossBase: gross,
      taxRate: rate,
      taxWithheld: withheld,
      remittedToMoREV: false,
      remittanceDate: null,
      morevBatchRef: null,
      certifiedBy: pv.auditedBy || "Pending Final Certification",
      projectId: pv.projectId || null,
      projectName: pv.project?.name || "Head Office / Central Operations",
      projectCode: pv.project?.code || "HO-00",
      paymentMethod: pv.paymentMethod,
      bankName: pv.bankName || null,
      bankAccountNo: pv.bankAccountNo || null,
      checkOrReferenceNo: pv.checkOrReferenceNo || null,
    });
  }

  // Sort receipts by receiptDate descending
  receipts.sort((a, b) => (b.receiptDate > a.receiptDate ? 1 : -1));

  return (
    <OF024ClientView
      company={{
        name: company.companyNameEn || "TNT Construction & Trading",
        nameAmharic: company.companyNameAm || "ቲ ኤን ቲ ኮንስትራክሽንና ትሬዲንግ",
        address: company.address || "Bole Sub-City, Kebele 03/05, Addis Ababa, Ethiopia",
        tin: company.tinNumber || "0004589211",
        vat: company.vatNumber || "1234567890",
        phone: company.phone || "+251-116-63-45-78",
        email: company.email || "finance@tntconstruction.et",
        website: "www.tntconstruction.et",
      }}
      initialData={receipts}
      projects={projects}
      selectedReceiptId={params.id || null}
    />
  );
}
