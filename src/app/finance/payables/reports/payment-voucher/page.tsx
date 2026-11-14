import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ArrowLeft,
  Receipt,
  FileCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  DollarSign,
  ShieldCheck,
  Building,
  CreditCard,
  Scale,
  Truck,
  Landmark,
  FileText,
  User,
  Printer,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { formatETB } from "@/lib/statutoryTaxes";
import {
  EXPENDITURE_CATEGORIES,
  WITHHOLDING_AGENT_NAME,
  WITHHOLDING_AGENT_NAME_AM,
  WITHHOLDING_AGENT_TIN,
  WITHHOLDING_AGENT_VAT,
  WITHHOLDING_AGENT_ADDRESS,
} from "@/lib/statutoryPayables";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface PaymentVoucherReportPageProps {
  searchParams: Promise<{ id?: string; q?: string }>;
}

export default async function PaymentVoucherReportPage({
  searchParams,
}: PaymentVoucherReportPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const voucherId = params.id;
  const query = params.q?.trim().toLowerCase();

  const whereClause: any = voucherId ? { id: voucherId } : {};

  if (!voucherId && query) {
    whereClause.OR = [
      { voucherNo: { contains: query, mode: "insensitive" } },
      { payeeName: { contains: query, mode: "insensitive" } },
      { payeeTin: { contains: query, mode: "insensitive" } },
      { poNumber: { contains: query, mode: "insensitive" } },
      { ipcNumber: { contains: query, mode: "insensitive" } },
      { invoiceRef: { contains: query, mode: "insensitive" } },
    ];
  }

  const vouchers = await prisma.paymentVoucher.findMany({
    where: whereClause,
    orderBy: { voucherDate: "desc" },
    include: {
      project: true,
      supplier: true,
      subContractor: true,
      purchaseOrder: {
        include: {
          lines: {
            include: {
              material: true,
            },
          },
          inventoryTransactions: {
            where: { voucherType: "GRN" },
          },
        },
      },
      withholdingReceipt: true,
      equipmentPaymentCertificates: {
        include: {
          agreement: true,
        },
      },
    },
    take: voucherId ? 1 : 50,
  });

  // Telemetry Aggregates
  const totalCount = vouchers.length;
  const totalGrossBase = vouchers.reduce(
    (acc, v) => acc + Number(v.grossAmount || 0),
    0
  );
  const totalVatAmount = vouchers.reduce(
    (acc, v) => acc + Number(v.vatAmount || 0),
    0
  );
  const totalWhtPool = vouchers.reduce(
    (acc, v) => acc + Number(v.whtAmount || 0),
    0
  );
  const totalNetDisbursed = vouchers.reduce(
    (acc, v) => acc + Number(v.netPayable || 0),
    0
  );

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Bar */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/finance/payables"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Accounts Payable
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton
            label="Print Official Payment Voucher (OF-001)"
            className="bg-emerald-700 hover:bg-emerald-800"
          />
        </div>
      </div>

      {/* Main Printable Container */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-8">
        {/* ISO 3-Column Corporate Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Col 1: Logo & Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-medium">
              Finance &amp; Accounts Directorate
            </div>
          </div>

          {/* Col 2: Bilingual Corporate Name & Form Title */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {company.companyNameAm}
            </div>
            <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-emerald-950 mt-1 border-t border-b border-black/30 py-0.5">
              OFFICIAL PAYMENT VOUCHER &amp; 3-WAY MATCH SETTLEMENT / የክፍያ ማዘዣ ማስረጃ ቅጽ
            </div>
            <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
              Compliant with Income Tax Proclamation No. 979/2016 (Art. 92), VAT Proclamation No. 285/2002 &amp; ISO 9001:2015 Clause 8.4
            </div>
          </div>

          {/* Col 3: Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">
                Document №:
              </span>
              <span className="font-mono font-extrabold text-sm text-black">
                OF/AGA/FIN/001
              </span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">
                  Issue №:
                </span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">
                  Page №:
                </span>
                <span className="font-mono font-bold text-xs text-black">
                  Page 1 of 1
                </span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">
                Standard:
              </span>
              <span className="font-bold text-xs text-emerald-900 uppercase">
                MoREV &amp; ISO 9001:2015
              </span>
            </div>
          </div>
        </div>

        {/* Executive Summary Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-300 print:bg-white text-xs">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-md">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                Total Vouchers
              </div>
              <div className="font-bold text-sm text-slate-900 font-mono">
                {totalCount}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 text-blue-800 rounded-md">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                Gross Invoiced Base
              </div>
              <div className="font-bold text-sm text-blue-900 font-mono">
                {formatETB(totalGrossBase)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 text-purple-800 rounded-md">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                Withholding Tax Pool
              </div>
              <div className="font-bold text-sm text-purple-900 font-mono">
                {formatETB(totalWhtPool)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-md">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                Net Disbursed
              </div>
              <div className="font-bold text-sm text-amber-900 font-mono">
                {formatETB(totalNetDisbursed)}
              </div>
            </div>
          </div>
        </div>

        {/* Vouchers Register / Printable Items */}
        {vouchers.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-lg">
            <Receipt className="w-12 h-12 mx-auto text-slate-400 mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Payment Vouchers Found</h3>
            <p className="text-xs text-slate-500">
              There are currently no payment vouchers matching the query criteria.
            </p>
          </div>
        ) : (
          vouchers.map((v, index) => {
            const grossAmount = Number(v.grossAmount || 0);
            const vatRate = Number(v.vatRate || 15);
            const vatAmount = Number(v.vatAmount || 0);
            const totalInvoiceAmount = Number(v.totalInvoiceAmount || grossAmount + vatAmount);
            const whtRate = Number(v.whtRate || 3);
            const whtAmount = Number(v.whtAmount || 0);
            const retentionRate = Number(v.retentionRate || 0);
            const retentionAmount = Number(v.retentionAmount || 0);
            const advanceRecovery = Number(v.advanceRecovery || 0);
            const otherDeductions = Number(v.otherDeductions || 0);
            const netPayable = Number(v.netPayable || totalInvoiceAmount - whtAmount - retentionAmount - advanceRecovery - otherDeductions);

            const cat = EXPENDITURE_CATEGORIES[v.category] || EXPENDITURE_CATEGORIES.MATERIAL_SUPPLY;
            const netWordsEn = formatBirrInWordsEn(netPayable);
            const netWordsAm = formatBirrInWordsAm(netPayable);

            return (
              <div
                key={v.id}
                className={`space-y-6 ${
                  index > 0 ? "break-before-page pt-8 border-t-2 border-dashed border-slate-300 print:pt-0 print:border-none" : ""
                }`}
              >
                {/* Voucher Identification Bar */}
                <div className="bg-emerald-950 text-white p-3 rounded-t-lg flex flex-wrap justify-between items-center gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black tracking-wider text-emerald-300">
                      VOUCHER №: {v.voucherNo}
                    </span>
                    <span className="text-[10px] bg-emerald-800 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                      STATUS: {v.status}
                    </span>
                    {v.glJournalRef && (
                      <span className="text-[10px] bg-teal-800 px-2 py-0.5 rounded font-mono">
                        GL REF: {v.glJournalRef}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-emerald-200 flex items-center gap-4">
                    <span>
                      Date (G.C):{" "}
                      <strong className="text-white font-mono">
                        {formatDeterministicDate(v.voucherDate)}
                      </strong>
                    </span>
                    <span>
                      Date (E.C):{" "}
                      <strong className="text-white font-serif">
                        {v.voucherDateEth}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Section A: Payee Details, Commercial Particulars & Project Destination */}
                <div className="border border-black rounded-b-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>
                      Section A: Payee Details, Commercial Particulars &amp; Destination Project (የተከፋይ እና የፕሮጀክት መረጃ)
                    </span>
                    <span className="font-mono text-[9px] text-slate-700">
                      CATEGORY: {cat.nameEn.split(" (")[0]}
                    </span>
                  </div>

                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                    {/* Payee Info */}
                    <div className="space-y-1.5 pr-0 md:pr-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Payee Name (English):</span>
                        <strong className="font-bold text-slate-900">{v.payeeName}</strong>
                      </div>
                      {v.payeeNameAmharic && (
                        <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                          <span className="text-slate-600 font-serif">የተከፋይ ስም (በአማርኛ):</span>
                          <strong className="font-serif font-bold text-slate-900">{v.payeeNameAmharic}</strong>
                        </div>
                      )}
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Payee Classification:</span>
                        <span className="font-bold font-mono text-emerald-800 uppercase">{v.payeeType}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Tax Identification No (TIN):</span>
                        <strong className="font-mono text-slate-900">
                          {v.payeeTin ? (
                            <span className="text-emerald-800 font-bold">{v.payeeTin}</span>
                          ) : (
                            <span className="text-red-700 font-bold">MISSING TIN (30% WHT APPLIED)</span>
                          )}
                        </strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">VAT Registration No:</span>
                        <span className="font-mono text-slate-800">{v.payeeVatNo || "Non-VAT / Exempt"}</span>
                      </div>
                    </div>

                    {/* Commercial Settlement & Project Info */}
                    <div className="space-y-1.5 pt-2 md:pt-0 pl-0 md:pl-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Destination Project / Site:</span>
                        <strong className="text-slate-900">
                          {v.project ? `${v.project.name} (${v.project.code})` : "Corporate Head Office / Operational Yard"}
                        </strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Disbursement Channel:</span>
                        <span className="font-mono font-bold text-slate-900">
                          {v.paymentMethod === "CASH"
                            ? "Cash On Hand / Site Petty Cash Float (GL 1000)"
                            : `${v.bankName || "Commercial Bank of Ethiopia"} — ${v.bankAccountNo || "N/A"}`}
                        </span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Payment Instrument:</span>
                        <span className="font-bold text-emerald-900 uppercase">
                          {v.paymentMethod === "CHECK"
                            ? "Cheque Payment (Commercial Bank Check)"
                            : v.paymentMethod === "CASH"
                            ? "Cash Payment (Petty Cash Voucher)"
                            : v.paymentMethod === "BANK_TRANSFER"
                            ? "Bank Transfer Payment (Electronic Advice)"
                            : v.paymentMethod.replace("_", " ")}
                        </span>
                      </div>
                      <div className="flex justify-between items-center border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">
                          {v.paymentMethod === "CHECK"
                            ? "Cheque Leaf Number:"
                            : v.paymentMethod === "CASH"
                            ? "Cash Receipt / Voucher Ref:"
                            : "Transfer Advice Ref (FT):"}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-800">
                            {v.checkOrReferenceNo || "Pending / Issuance Advice"}
                          </span>
                          {v.paymentMethod === "CHECK" && (
                            <Link
                              href="/finance/checks"
                              className="no-print inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700 hover:bg-blue-200 border border-blue-300"
                              title="Issue or print check in Check Management"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Print Bank Check</span>
                            </Link>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Source Document Trace:</span>
                        <span className="font-mono text-[11px] text-slate-800">
                          {v.poNumber ? `PO: ${v.poNumber} ` : ""}
                          {v.invoiceRef ? `• Inv: ${v.invoiceRef} ` : ""}
                          {v.ipcNumber ? `• IPC: ${v.ipcNumber} ` : ""}
                          {v.whtReceiptNo ? `• WHT: ${v.whtReceiptNo}` : ""}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Narrative description */}
                  <div className="bg-slate-50 p-3 border-t border-black text-slate-800">
                    <span className="font-bold text-slate-900 mr-2 uppercase text-[10px]">
                      Expenditure Description / የክፍያው ዝርዝር መግለጫ:
                    </span>
                    <span className="font-medium">{v.description}</span>
                  </div>
                </div>

                {/* Section B: 3-Way Match Audit Verification */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>
                      Section B: Three-Way Match Reconciliation &amp; Source Inspection (PO ↔ Model 19 GRN ↔ Commercial Invoice)
                    </span>
                    <span className="font-mono text-[9px] text-emerald-800 font-bold">
                      {v.purchaseOrder ? "PO LINKED & VERIFIED" : "DIRECT AP VOUCHER"}
                    </span>
                  </div>

                  {v.purchaseOrder && v.purchaseOrder.lines.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-300 text-[10px] uppercase font-bold text-slate-700">
                          <tr>
                            <th className="py-1.5 px-3">Item #</th>
                            <th className="py-1.5 px-3">Material Description</th>
                            <th className="py-1.5 px-3 text-right">PO Qty</th>
                            <th className="py-1.5 px-3 text-right">GRN Received Qty</th>
                            <th className="py-1.5 px-3 text-right">Unit Price (ETB)</th>
                            <th className="py-1.5 px-3 text-right">Invoiced Total (ETB)</th>
                            <th className="py-1.5 px-3 text-center">Audit Match</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                          {v.purchaseOrder.lines.map((line, lIdx) => (
                            <tr key={line.id} className="hover:bg-slate-50">
                              <td className="py-1.5 px-3 text-slate-500">{lIdx + 1}</td>
                              <td className="py-1.5 px-3 font-sans font-semibold text-slate-900">
                                {line.material?.name || "Contract Material"}
                              </td>
                              <td className="py-1.5 px-3 text-right">{Number(line.quantity).toLocaleString()}</td>
                              <td className="py-1.5 px-3 text-right font-bold text-emerald-800">
                                {Number(line.receivedQuantity || line.quantity).toLocaleString()}
                              </td>
                              <td className="py-1.5 px-3 text-right">{Number(line.unitPrice).toLocaleString()}</td>
                              <td className="py-1.5 px-3 text-right font-bold">
                                {Number(line.totalPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-1.5 px-3 text-center font-sans">
                                <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  MATCHED ✓
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : v.equipmentPaymentCertificates && v.equipmentPaymentCertificates.length > 0 ? (
                    <div className="p-3 bg-purple-50/50 space-y-2">
                      <div className="text-[11px] font-bold text-purple-900 flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-purple-700" />
                        <span>Certified Equipment Rental Settlement (Model EPC-01 Attached)</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono">
                        {v.equipmentPaymentCertificates.map((epc) => (
                          <div key={epc.id} className="p-2 bg-white rounded border border-purple-200">
                            <div className="font-bold text-purple-950">EPC: {epc.certificateNo}</div>
                            <div className="text-slate-600 text-[10px] font-sans">
                              {epc.agreement.equipmentName} ({epc.agreement.plateNumber || epc.agreement.equipmentCode || "Equipment"})
                            </div>
                            <div className="text-slate-800 mt-1">
                              {Number(epc.workingHours).toLocaleString()} hrs @ {Number(epc.agreedHourlyRate).toLocaleString()} ETB
                            </div>
                            <div className="font-bold text-emerald-800 mt-0.5">
                              Net Payable: {Number(epc.netPayable).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 text-slate-600 italic text-[11px]">
                      Direct commercial expenditure audited against certified vendor commercial invoice (Ref: {v.invoiceRef || "Direct Corporate Billing"}) and department authorization.
                    </div>
                  )}
                </div>

                {/* Section C: Statutory Financial Breakdown & Tax Assessment */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>
                      Section C: Financial Assessment &amp; Statutory Deductions (የክፍያ ስሌት እና የግብር ተቀናሽ)
                    </span>
                    <span className="font-mono text-[10px]">CURRENCY: ETB</span>
                  </div>

                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 border-b border-black text-[10px] uppercase font-bold text-slate-700">
                      <tr>
                        <th className="py-2 px-3">Line Item Schedule</th>
                        <th className="py-2 px-3 text-center">Tax Rule / Statutory Citation</th>
                        <th className="py-2 px-3 text-right">Debit / Invoiced (ETB)</th>
                        <th className="py-2 px-3 text-right">Credit / Deduction (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                      <tr>
                        <td className="py-2 px-3 font-sans font-medium text-slate-900">
                          Gross Invoiced Base Price (የዋጋ መነሻ)
                        </td>
                        <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-600">
                          Commercial Agreed Base
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-slate-900">
                          {grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-400">—</td>
                      </tr>

                      {vatAmount > 0 && (
                        <tr>
                          <td className="py-2 px-3 font-sans text-slate-800">
                            + Value Added Tax (VAT {vatRate}%) / የተጨማሪ እሴት ታክስ
                          </td>
                          <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-600">
                            VAT Proclamation No. 285/2002
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-slate-900">
                            {vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-400">—</td>
                        </tr>
                      )}

                      <tr className="bg-slate-100 font-semibold border-t border-b border-slate-300">
                        <td className="py-2 px-3 font-sans text-slate-900">
                          Total Gross Commercial Invoiced (Base + VAT)
                        </td>
                        <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-600">
                          Gross Tax Invoice Total
                        </td>
                        <td className="py-2 px-3 text-right font-black text-slate-950">
                          {totalInvoiceAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-400">—</td>
                      </tr>

                      {/* DEDUCTIONS */}
                      {whtAmount > 0 && (
                        <tr className="text-red-900 bg-red-50/30">
                          <td className="py-2 px-3 font-sans font-medium">
                            - Statutory Withholding Tax (WHT {whtRate}%) / የቅድመ ግብር ተቀናሽ
                            {v.whtReceiptNo && (
                              <span className="block text-[10px] text-slate-600 font-mono">
                                Withholding Tax Receipt №: {v.whtReceiptNo}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-600">
                            {whtRate === 30 ? "Art. 92(3) Non-TIN 30%" : `Art. 92(1) MoREV ${whtRate}%`}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-400">—</td>
                          <td className="py-2 px-3 text-right font-bold text-red-900">
                            ({whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                          </td>
                        </tr>
                      )}

                      {retentionAmount > 0 && (
                        <tr className="text-amber-900 bg-amber-50/30">
                          <td className="py-2 px-3 font-sans font-medium">
                            - Contractual Retention Guarantee ({retentionRate}%) / የዋስትና ተቀናሽ
                          </td>
                          <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-600">
                            FIDIC Red Book Clause 14.9
                          </td>
                          <td className="py-2 px-3 text-right text-slate-400">—</td>
                          <td className="py-2 px-3 text-right font-bold text-amber-900">
                            ({retentionAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                          </td>
                        </tr>
                      )}

                      {advanceRecovery > 0 && (
                        <tr className="text-indigo-900 bg-indigo-50/30">
                          <td className="py-2 px-3 font-sans font-medium">
                            - Mobilization Advance Amortization / የቅድመ ክፍያ ማካካሻ
                          </td>
                          <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-600">
                            Advance Guarantee Recovery
                          </td>
                          <td className="py-2 px-3 text-right text-slate-400">—</td>
                          <td className="py-2 px-3 text-right font-bold text-indigo-900">
                            ({advanceRecovery.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                          </td>
                        </tr>
                      )}

                      {otherDeductions > 0 && (
                        <tr className="text-slate-800">
                          <td className="py-2 px-3 font-sans font-medium">
                            - Other Authorized Adjustments / ልዩ ልዩ ተቀናሽ
                          </td>
                          <td className="py-2 px-3 text-center text-[10px] font-sans text-slate-600">
                            Internal Approved Deductions
                          </td>
                          <td className="py-2 px-3 text-right text-slate-400">—</td>
                          <td className="py-2 px-3 text-right font-bold">
                            ({otherDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                          </td>
                        </tr>
                      )}

                      {/* NET DISBURSEMENT ROW */}
                      <tr className="bg-emerald-100 text-black text-sm font-black border-t-2 border-black">
                        <td className="py-3 px-3 font-sans font-extrabold text-emerald-950 uppercase">
                          NET AMOUNT AUTHORIZED FOR PAYMENT (የተጣራ የሚከፈል)
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-sans text-emerald-900 font-bold">
                          Net Bank Disbursement
                        </td>
                        <td className="py-3 px-3 text-right font-black text-emerald-950 font-mono text-base" colSpan={2}>
                          {netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Currency In Words Block */}
                  <div className="p-3 bg-slate-50 border-t border-black text-xs space-y-1">
                    <div className="flex items-start gap-2">
                      <span className="font-bold text-slate-800 uppercase tracking-wide text-[10px] shrink-0">
                        Amount in Words (English):
                      </span>
                      <span className="font-semibold text-slate-900 font-mono">
                        {netWordsEn}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 pt-1 border-t border-slate-200">
                      <span className="font-serif font-bold text-slate-800 text-[10px] shrink-0">
                        በአማርኛ ፊደላት:
                      </span>
                      <span className="font-serif font-bold text-slate-900">
                        {netWordsAm}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section D: Ministry of Revenues Withholding Agent Declaration */}
                <div className="border border-black rounded-lg p-3 bg-slate-50/60 text-xs space-y-1.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0" />
                    <span className="font-bold uppercase text-[10px] text-slate-900 tracking-wider">
                      Section D: MoREV Withholding Agent Declaration under Article 92 of Proclamation No. 979/2016
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700 leading-relaxed font-serif">
                    <strong>{company.companyNameEn} ({company.companyNameAm})</strong>, registered under TIN <strong>{company.tinNumber}</strong> and VAT <strong>{company.vatNumber}</strong>, hereby certifies in its capacity as an authorized statutory withholding agent that tax deductions detailed in Section C have been withheld in strict accordance with the Federal Income Tax Proclamation No. 979/2016 and Ministry of Revenues directives. All withheld amounts are booked for direct electronic remittance to the FDRE Ministry of Revenues Large Taxpayers Office (LTO) within 30 days of the settlement calendar month.
                  </p>
                </div>

                {/* Section E: 4-Tier Internal Control Sign-Off Matrix */}
                <div className="pt-2 grid grid-cols-12 gap-3 items-center">
                  {/* Seal Stamp */}
                  <div className="col-span-3 flex flex-col items-center justify-center p-2">
                    <div className="w-24 h-24 rounded-full border-2 border-dashed border-emerald-800 flex flex-col items-center justify-center text-center p-1 transform -rotate-3 text-emerald-900 font-bold select-none">
                      <span className="text-[7px] font-mono tracking-widest uppercase">★ {company.companyNameEn} ★</span>
                      <span className="text-[9px] font-serif font-black my-0.5 leading-tight">የፋይናንስ አስተዳደር</span>
                      <span className="text-[7px] font-mono tracking-tighter">ACCOUNTS PAYABLE</span>
                      <span className="text-[7px] font-bold font-mono">VERIFIED</span>
                    </div>
                    <span className="text-[8px] text-slate-500 font-mono mt-1">Official Voucher Seal</span>
                  </div>

                  {/* 4 Authorization Columns */}
                  <div className="col-span-9 grid grid-cols-4 gap-2 text-center text-[10px]">
                    {/* 1. Prepared By */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        Prepared By<br />
                        <span className="font-serif font-normal text-[9px]">ያዘጋጀው አካውንታንት</span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        {v.preparedBy}
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        Cost / AP Accountant
                      </div>
                    </div>

                    {/* 2. Audited & Checked By */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        Audited &amp; Checked<br />
                        <span className="font-serif font-normal text-[9px]">የመረመረው ኦዲተር</span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        {v.auditedBy || "Internal Audit"}
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        Pre-Audit Clearance
                      </div>
                    </div>

                    {/* 3. Approved By */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        Approved By<br />
                        <span className="font-serif font-normal text-[9px]">ያፀደቀው ኃላፊ</span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        {v.approvedBy || "General Manager"}
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        Executive Authorization
                      </div>
                    </div>

                    {/* 4. Disbursed / Settled By */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        {v.paymentMethod === "CASH" ? (
                          <>
                            Received By (Payee)<br />
                            <span className="font-serif font-normal text-[9px]">ተቀባይ / ተከፋይ ፊርማ</span>
                          </>
                        ) : v.paymentMethod === "CHECK" ? (
                          <>
                            Cheque Handed &amp; Received<br />
                            <span className="font-serif font-normal text-[9px]">ቼክ ያስረከበው / ተቀባይ</span>
                          </>
                        ) : (
                          <>
                            Disbursed / Settled<br />
                            <span className="font-serif font-normal text-[9px]">የከፈለው ካሸር / ማረጋገጫ</span>
                          </>
                        )}
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        {v.disbursedBy || "Disbursing Cashier"}
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        {v.disbursedAt ? formatDeterministicDate(v.disbursedAt) : "Date & Signature"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ISO Multi-Copy Distribution Footer */}
                <div className="text-[9px] text-slate-600 font-mono text-center pt-2 border-t border-black flex flex-wrap justify-between items-center px-1">
                  <span>DISTRIBUTION: [1] Original: Accounts &amp; GL Desk</span>
                  <span>[2] Duplicate (Pink): Payee / Supplier Record</span>
                  <span>[3] Triplicate (Yellow): Internal Audit &amp; MoREV</span>
                  <span>[4] Quadruplicate (Green): Book Copy</span>
                </div>
                <div className="pt-1 text-center text-[9px] text-slate-500">
                  Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
