import { prisma } from "@/lib/prisma";
import PayablesClientView, { SerializedPaymentVoucher } from "./PayablesClientView";
import {
  PayableSupplierOption,
  PayableSubcontractorOption,
  PayableProjectOption,
  PayablePOOption,
  PayableEPCOption,
  PayableIPCOption,
} from "./PayableModals";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

interface AccountsPayablePageProps {
  searchParams: Promise<{ method?: string; q?: string; search?: string; tab?: string }>;
}

export default async function AccountsPayablePage({ searchParams }: AccountsPayablePageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const params = await searchParams;

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const voucherWhere = accessibleProjectIds !== null ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] } : undefined;
  const subWhere = accessibleProjectIds !== null ? { status: "ACTIVE" as const, projectId: { in: accessibleProjectIds } } : { status: "ACTIVE" as const };
  const projectWhere = accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined;
  const poWhere = accessibleProjectIds !== null
    ? {
        status: { in: ["APPROVED", "PARTIALLY_RECEIVED", "RECEIVED"] },
        projectId: { in: accessibleProjectIds },
      }
    : {
        status: { in: ["APPROVED", "PARTIALLY_RECEIVED", "RECEIVED"] },
      };

  const [vouchers, suppliers, subcontractors, projects, purchaseOrders, unsettledEPCs, unsettledIPCs] = await Promise.all([
    prisma.paymentVoucher.findMany({
      where: voucherWhere,
      include: {
        project: true,
        supplier: true,
        subContractor: true,
        withholdingReceipt: true,
        equipmentPaymentCertificates: {
          include: {
            agreement: {
              select: {
                agreementNo: true,
                equipmentName: true,
                equipmentCode: true,
                plateNumber: true,
                agreedHourlyRate: true,
              },
            },
          },
        },
      },
      orderBy: { voucherDate: "desc" },
    }),
    prisma.supplier.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        name: true,
        tinNumber: true,
        category: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.subContractor.findMany({
      where: subWhere,
      include: { project: true },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.purchaseOrder.findMany({
      where: poWhere,
      include: {
        supplier: true,
        project: true,
        lines: { include: { material: true } },
        inventoryTransactions: { where: { voucherType: "GRN" } },
      },
      orderBy: { orderDate: "desc" },
    }),
    prisma.equipmentPaymentCertificate.findMany({
      where: {
        paymentVoucherId: null,
      },
      include: {
        agreement: {
          include: {
            project: { select: { id: true, name: true, code: true } },
          },
        },
      },
      orderBy: { certificateDate: "desc" },
    }),
    prisma.paymentCertificate.findMany({
      where: {
        paymentVoucherId: null,
        ...(accessibleProjectIds !== null ? { subContractor: { projectId: { in: accessibleProjectIds } } } : {}),
      },
      include: {
        subContractor: {
          include: {
            project: { select: { id: true, name: true, code: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const payablePOs: PayablePOOption[] = purchaseOrders.map((po) => ({
    id: po.id,
    poNumber: po.poNumber,
    orderDate: po.orderDate.toISOString(),
    supplierId: po.supplierId,
    supplierName: po.supplier.name,
    supplierTin: po.supplier.tinNumber,
    projectId: po.projectId,
    projectName: po.project?.name || null,
    subtotal: Number(po.subtotal),
    taxRate: Number(po.taxRate),
    taxAmount: Number(po.taxAmount),
    totalAmount: Number(po.totalAmount),
    whtRate: Number(po.whtRate),
    whtAmount: Number(po.whtAmount),
    netPayable: Number(po.netPayable || 0),
    status: po.status,
    lines: po.lines.map((l) => ({
      id: l.id,
      materialName: l.material.name,
      quantity: Number(l.quantity),
      receivedQuantity: Number(l.receivedQuantity),
      unitPrice: Number(l.unitPrice),
      totalPrice: Number(l.totalPrice),
    })),
    inventoryTransactions: po.inventoryTransactions.map((t) => ({
      voucherNo: t.voucherNo,
      deliveryNoteNo: t.deliveryNoteNo,
      quantity: Number(t.quantity),
      inspectionStatus: t.inspectionStatus,
    })),
  }));

  const payableSuppliers: PayableSupplierOption[] = suppliers.map((s) => ({
    id: s.id,
    name: s.name,
    tinNumber: s.tinNumber,
    category: s.category,
  }));

  const payableSubcontractors: PayableSubcontractorOption[] = subcontractors.map((sub) => ({
    id: sub.id,
    name: sub.name,
    trade: sub.trade,
    tinNumber: sub.tinNumber,
    projectId: sub.projectId,
    projectName: sub.project?.name,
  }));

  const payableProjects: PayableProjectOption[] = projects.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
  }));

  const serializedVouchers: SerializedPaymentVoucher[] = vouchers.map((v) => ({
    id: v.id,
    voucherNo: v.voucherNo,
    voucherDate: v.voucherDate.toISOString(),
    voucherDateEth: v.voucherDateEth,
    payeeType: v.payeeType,
    payeeName: v.payeeName,
    payeeNameAmharic: v.payeeNameAmharic,
    payeeTin: v.payeeTin,
    payeeVatNo: v.payeeVatNo,
    bankName: v.bankName,
    bankAccountNo: v.bankAccountNo,
    paymentMethod: v.paymentMethod,
    checkOrReferenceNo: v.checkOrReferenceNo,
    projectName: v.project?.name || null,
    projectCode: v.project?.code || null,
    supplierName: v.supplier?.name || null,
    subContractorName: v.subContractor?.name || null,
    invoiceRef: v.invoiceRef,
    poNumber: v.poNumber,
    ipcNumber: v.ipcNumber,
    description: v.description,
    category: v.category,
    grossAmount: Number(v.grossAmount),
    vatRate: Number(v.vatRate),
    vatAmount: Number(v.vatAmount),
    totalInvoiceAmount: Number(v.totalInvoiceAmount),
    whtRate: Number(v.whtRate),
    whtAmount: Number(v.whtAmount),
    whtReceiptNo: v.whtReceiptNo,
    retentionRate: Number(v.retentionRate),
    retentionAmount: Number(v.retentionAmount),
    advanceRecovery: Number(v.advanceRecovery),
    otherDeductions: Number(v.otherDeductions),
    netPayable: Number(v.netPayable),
    currency: v.currency,
    status: v.status,
    preparedBy: v.preparedBy,
    auditedBy: v.auditedBy,
    approvedBy: v.approvedBy,
    disbursedBy: v.disbursedBy,
    disbursedAt: v.disbursedAt ? v.disbursedAt.toISOString() : null,
    glJournalPosted: v.glJournalPosted,
    glJournalRef: v.glJournalRef,
    remarks: v.remarks,
    createdAt: v.createdAt.toISOString(),
    withholdingReceipt: v.withholdingReceipt
      ? {
          id: v.withholdingReceipt.id,
          receiptNo: v.withholdingReceipt.receiptNo,
          receiptDate: v.withholdingReceipt.receiptDate.toISOString(),
          receiptDateEth: v.withholdingReceipt.receiptDateEth,
          taxReason: v.withholdingReceipt.taxReason,
          statutoryArticle: v.withholdingReceipt.statutoryArticle,
          grossBase: Number(v.withholdingReceipt.grossBase),
          taxRate: Number(v.withholdingReceipt.taxRate),
          taxWithheld: Number(v.withholdingReceipt.taxWithheld),
          remittedToMoREV: v.withholdingReceipt.remittedToMoREV,
          remittanceDate: v.withholdingReceipt.remittanceDate
            ? v.withholdingReceipt.remittanceDate.toISOString()
            : null,
          morevBatchRef: v.withholdingReceipt.morevBatchRef,
          certifiedBy: v.withholdingReceipt.certifiedBy,
        }
      : null,
    equipmentPaymentCertificates: v.equipmentPaymentCertificates.map((epc) => ({
      id: epc.id,
      certificateNo: epc.certificateNo,
      certificateDateEth: epc.certificateDateEth,
      agreementNo: epc.agreement.agreementNo,
      equipmentName: epc.agreement.equipmentName,
      equipmentCode: epc.agreement.equipmentCode,
      plateNumber: epc.agreement.plateNumber,
      workingHours: Number(epc.workingHours),
      agreedHourlyRate: Number(epc.agreedHourlyRate),
      advanceRecoveryAmount: Number(epc.advanceRecoveryAmount),
      netPayable: Number(epc.netPayable),
    })),
  }));

  const payableEPCs: PayableEPCOption[] = unsettledEPCs.map((epc) => ({
    id: epc.id,
    certificateNo: epc.certificateNo,
    certificateDateEth: epc.certificateDateEth,
    agreementId: epc.agreementId,
    agreementNo: epc.agreement.agreementNo,
    lessorName: epc.agreement.vendorOrCustomerName,
    lessorTin: epc.agreement.vendorOrCustomerTin,
    equipmentName: epc.agreement.equipmentName,
    equipmentCode: epc.agreement.equipmentCode,
    plateNumber: epc.agreement.plateNumber,
    projectId: epc.agreement.projectId,
    projectName: epc.agreement.project?.name || null,
    workingHours: Number(epc.workingHours),
    agreedHourlyRate: Number(epc.agreedHourlyRate),
    grossAmount: Number(epc.grossAmount),
    advanceRecoveryAmount: Number(epc.advanceRecoveryAmount),
    fuelDeductions: Number(epc.fuelDeductions),
    otherDeductions: Number(epc.otherDeductions),
    netBeforeTax: Number(epc.netBeforeTax),
    vatRate: Number(epc.vatRate),
    vatAmount: Number(epc.vatAmount),
    whtRate: Number(epc.whtRate),
    whtAmount: Number(epc.whtAmount),
    netPayable: Number(epc.netPayable),
    status: epc.status,
  }));

  const payableIPCs: PayableIPCOption[] = unsettledIPCs.map((c) => ({
    id: c.id,
    certificateNo: c.certificateNo,
    description: c.description,
    subContractorId: c.subContractorId,
    subContractorName: c.subContractor.name,
    subContractorTrade: c.subContractor.trade,
    subContractorTin: c.subContractor.tinNumber,
    subContractorVat: c.subContractor.vatNumber,
    projectId: c.subContractor.projectId,
    projectName: c.subContractor.project?.name || null,
    grossAmount: Number(c.grossAmount || c.amount || 0),
    advanceDeduction: Number(c.advanceDeduction || 0),
    retentionDeduction: Number(c.retentionDeduction || 0),
    materialFuelDeduction: Number(c.materialFuelDeduction || 0),
    otherDeductions: Number(c.otherDeductions || 0),
    vatRate: Number(c.vatRate || 15.0),
    vatAmount: Number(c.vatAmount || 0),
    whtRate: Number(c.whtRate || 2.0),
    whtAmount: Number(c.whtAmount || 0),
    netPayable: Number(c.netPayable || 0),
    status: c.status,
    createdAt: c.createdAt.toISOString(),
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <PayablesClientView
        vouchers={serializedVouchers}
        suppliers={payableSuppliers}
        subcontractors={payableSubcontractors}
        projects={payableProjects}
        purchaseOrders={payablePOs}
        equipmentPaymentCertificates={payableEPCs}
        subcontractorPaymentCertificates={payableIPCs}
        initialPaymentMethod={params.method}
        initialSearch={params.search || params.q}
      />
    </div>
  );
}
