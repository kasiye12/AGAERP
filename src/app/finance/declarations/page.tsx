import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";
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

  const [
    invoicesRaw,
    vouchersRaw,
    whtReceiptsRaw,
    companySetting,
    fiscalPeriods,
    payrollRecordsRaw,
    remittanceLogsRaw,
  ] = await Promise.all([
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
    getCompanySettings(),
    prisma.fiscalPeriod.findMany({
      orderBy: { periodNumber: "asc" },
    }),
    prisma.payrollRecord.findMany({
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            nameAmharic: true,
            tinNumber: true,
            pensionId: true,
            department: true,
            position: true,
            employmentType: true,
            bankAccount: true,
          },
        },
      },
      orderBy: [{ year: "desc" }, { month: "desc" }],
    }),
    prisma.auditLog.findMany({
      where: {
        entity: "TAX_DECLARATION",
      },
      orderBy: { timestamp: "desc" },
      take: 50,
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

  const serializedPayrollRecords = payrollRecordsRaw.map((pr) => {
    const basic = Number(pr.basicSalary);
    const allow = Number(pr.allowances);
    const perDiemAllowance = Number((pr as any).perDiemAllowance || 0);
    const nonTaxablePerDiem = Number((pr as any).nonTaxablePerDiem ?? perDiemAllowance);
    const taxablePerDiemExcess = Number((pr as any).taxablePerDiemExcess || 0);
    // Under MoREV Directive No. 1018/2024, transport allowance is exempt up to 2,200 ETB,
    // and qualifying Per Diem (>25 km) is Non-Taxable under Reg. No. 410/2017 Art. 8
    const taxExemptTransport = Math.min(allow, 2200) + nonTaxablePerDiem;
    const taxableIncome = basic + Math.max(0, allow - Math.min(allow, 2200)) + taxablePerDiemExcess;
    const employeePension = Math.round(basic * 0.07 * 100) / 100;
    const employerPension = Math.round(basic * 0.11 * 100) / 100;
    const totalPension = Math.round((employeePension + employerPension) * 100) / 100;

    return {
      id: pr.id,
      month: pr.month,
      year: pr.year,
      employeeId: pr.employeeId,
      employeeCode: pr.employee.employeeCode,
      employeeName: `${pr.employee.firstName} ${pr.employee.lastName}`,
      employeeNameAmharic: pr.employee.nameAmharic,
      tinNumber: pr.employee.tinNumber,
      pensionId: pr.employee.pensionId,
      department: pr.employee.department,
      position: pr.employee.position,
      employmentType: pr.employee.employmentType,
      bankAccount: pr.employee.bankAccount,
      basicSalary: basic,
      allowances: allow + perDiemAllowance,
      taxExemptTransport,
      taxableIncome,
      deductions: Number(pr.deductions),
      taxAmount: Number(pr.taxAmount),
      employeePension,
      employerPension,
      totalPension,
      loanDeduction: Number(pr.loanDeduction || 0),
      netPay: Number(pr.netPay),
      status: pr.status,
    };
  });

  const serializedRemittanceAudits = remittanceLogsRaw.map((log) => {
    const changes = (log.changes as any) || {};
    return {
      id: log.id,
      timestamp: log.timestamp.toISOString(),
      action: log.action,
      entityId: log.entityId,
      declarationType: changes.declarationType || "UNKNOWN",
      taxPeriod: changes.taxPeriod || "",
      month: changes.month || 0,
      year: changes.year || 0,
      amount: changes.amount || 0,
      remittanceDate: changes.remittanceDate || log.timestamp.toISOString(),
      remittanceDateEth: changes.remittanceDateEth || "",
      eTaxBatchRef: changes.eTaxBatchRef || "",
      bankSlipNo: changes.bankSlipNo || "",
      bankName: changes.bankName || "",
      jvReference: changes.jvReference || null,
      recordedBy: changes.recordedBy || "Finance Officer",
      notes: changes.notes || "",
    };
  });

  const serializedCompanySetting = {
    companyNameEn: companySetting.companyNameEn,
    companyNameAm: companySetting.companyNameAm,
    tinNumber: companySetting.tinNumber,
    vatNumber: companySetting.vatNumber,
    address: companySetting.address,
    phone: companySetting.phone,
    email: companySetting.email,
    headerImageUrl: companySetting.headerImageUrl,
    footerImageUrl: companySetting.footerImageUrl,
    letterheadStyle: companySetting.letterheadStyle,
    showIsoBadges: companySetting.showIsoBadges,
  };

  return (
    <div className="max-w-7xl mx-auto pb-16">
      <DeclarationsClientView
        invoices={serializedInvoices}
        vouchers={serializedVouchers}
        whtReceipts={serializedWhtReceipts}
        payrollRecords={serializedPayrollRecords}
        remittanceAudits={serializedRemittanceAudits}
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
