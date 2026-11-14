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
  Landmark,
  User,
  Printer,
  Calendar,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { formatETB } from "@/lib/statutoryTaxes";
import { getCompanySettings } from "@/lib/companySettings";
import { NON_INVENTORY_CATEGORIES } from "../../constants";

export const dynamic = "force-dynamic";

interface NonInventoryPaymentVoucherReportPageProps {
  searchParams: Promise<{ id?: string; q?: string; category?: string }>;
}

export default async function NonInventoryPaymentVoucherReportPage({
  searchParams,
}: NonInventoryPaymentVoucherReportPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const paymentId = params.id;
  const query = params.q?.trim().toLowerCase();
  const categoryFilter = params.category;

  const whereClause: any = paymentId ? { id: paymentId } : {};

  if (!paymentId) {
    if (categoryFilter) {
      whereClause.category = categoryFilter;
    }
    if (query) {
      whereClause.OR = [
        { requestNo: { contains: query, mode: "insensitive" } },
        { payeeName: { contains: query, mode: "insensitive" } },
        { title: { contains: query, mode: "insensitive" } },
        { referenceNo: { contains: query, mode: "insensitive" } },
        { chequeNo: { contains: query, mode: "insensitive" } },
      ];
    }
  }

  const payments = await prisma.nonInventoryPayment.findMany({
    where: whereClause,
    orderBy: { requestDate: "desc" },
    include: {
      project: true,
      settlements: {
        orderBy: { settlementDate: "desc" },
      },
    },
    take: paymentId ? 1 : 50,
  });

  const totalCount = payments.length;
  const totalAmount = payments.reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const totalVat = payments.reduce((acc, p) => acc + Number(p.vatAmount || 0), 0);
  const totalWht = payments.reduce((acc, p) => acc + Number(p.whtAmount || 0), 0);
  const totalNet = payments.reduce((acc, p) => acc + Number(p.netPayable || 0), 0);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Bar */}
      <div className="max-w-5xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/finance/non-inventory"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Non-Inventory Payments
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton
            label="Print Payment Voucher (Model NIP-01)"
            className="bg-blue-700 hover:bg-blue-800"
          />
        </div>
      </div>

      {/* Main Printable Document Container */}
      <div className="max-w-5xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-8">
        {/* ISO 3-Column Corporate Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Col 1: Logo & Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-medium">
              Finance &amp; Treasury Operations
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
            <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
              NON-INVENTORY PAYMENT VOUCHER &amp; ADVANCE SETTLEMENT / ኢንቬንቶሪ ያልሆነ ክፍያ እና የስራ ማስኬጃ ማዘዣ
            </div>
            <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
              Compliant with Ethiopian Accounting Standards &amp; MoREV Financial Directives (Model NIP-01)
            </div>
          </div>

          {/* Col 3: Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">
                Form Model №:
              </span>
              <span className="font-mono font-extrabold text-sm text-black">
                OF/AGA/FIN/NIP-001
              </span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">
                  Issue №:
                </span>
                <span className="font-mono font-bold text-xs text-black">1.0</span>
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
              <span className="font-bold text-xs text-blue-900 uppercase">
                GAAP &amp; MoREV Compliant
              </span>
            </div>
          </div>
        </div>

        {/* Executive Summary Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-300 print:bg-white text-xs">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 text-blue-800 rounded-md">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                Total Requests
              </div>
              <div className="font-bold text-sm text-slate-900 font-mono">
                {totalCount}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-slate-200 text-slate-800 rounded-md">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                Gross Amount Base
              </div>
              <div className="font-bold text-sm text-slate-900 font-mono">
                {formatETB(totalAmount)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 text-purple-800 rounded-md">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                Taxes (VAT - WHT)
              </div>
              <div className="font-bold text-sm text-purple-900 font-mono">
                {formatETB(totalVat - totalWht)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-md">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                Net Disbursed
              </div>
              <div className="font-bold text-sm text-emerald-900 font-mono">
                {formatETB(totalNet)}
              </div>
            </div>
          </div>
        </div>

        {/* Payments Register / Printable Items */}
        {payments.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-lg">
            <Receipt className="w-12 h-12 mx-auto text-slate-400 mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Non-Inventory Payment Requests Found</h3>
            <p className="text-xs text-slate-500">
              There are currently no payment records matching the query criteria.
            </p>
          </div>
        ) : (
          payments.map((p, index) => {
            const catInfo = NON_INVENTORY_CATEGORIES[p.category as keyof typeof NON_INVENTORY_CATEGORIES] || {
              nameEn: p.category,
              nameAm: p.category,
              description: "",
            };
            const netAmount = Number(p.netPayable);
            const netWordsEn = formatBirrInWordsEn(netAmount);
            const netWordsAm = formatBirrInWordsAm(netAmount);

            return (
              <div
                key={p.id}
                className={`space-y-6 ${
                  index > 0
                    ? "break-before-page pt-8 border-t-2 border-dashed border-slate-300 print:pt-0 print:border-none"
                    : ""
                }`}
              >
                {/* Voucher Identification Bar */}
                <div className="bg-blue-950 text-white p-3 rounded-t-lg flex flex-wrap justify-between items-center gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black tracking-wider text-blue-300">
                      VOUCHER №: {p.requestNo}
                    </span>
                    <span className="text-[10px] bg-blue-800 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                      STATUS: {p.status}
                    </span>
                    {p.approvalLevel && (
                      <span className="text-[10px] bg-indigo-800 px-2 py-0.5 rounded font-mono font-semibold">
                        LEVEL: {p.approvalLevel}
                      </span>
                    )}
                    {p.glJournalRef && (
                      <span className="text-[10px] bg-teal-800 px-2 py-0.5 rounded font-mono">
                        GL REF: {p.glJournalRef}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-blue-200 flex items-center gap-4">
                    <span>
                      Date (G.C):{" "}
                      <strong className="text-white font-mono">
                        {formatDeterministicDate(p.requestDate)}
                      </strong>
                    </span>
                    {p.requestDateEth && (
                      <span>
                        Date (E.C):{" "}
                        <strong className="text-white font-serif">
                          {p.requestDateEth}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>

                {/* Section A: Payee Particulars & Disbursement Instrument */}
                <div className="border border-black rounded-b-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>
                      Section A: Beneficiary Particulars &amp; Disbursement Instrument (የተከፋይ እና የክፍያ ስልት መረጃ)
                    </span>
                    <span className="font-mono text-[9px] text-slate-700">
                      CATEGORY: {catInfo.nameEn} ({catInfo.nameAm})
                    </span>
                  </div>

                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                    {/* Payee Info */}
                    <div className="space-y-1.5 pr-0 md:pr-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Beneficiary / Payee Name:</span>
                        <strong className="font-bold text-slate-900">{p.payeeName}</strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Payee Classification:</span>
                        <span className="font-semibold text-slate-800">{p.payeeType}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Phone Contact:</span>
                        <span className="font-mono text-slate-800">{p.payeePhone || "N/A"}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Operating Department:</span>
                        <span className="text-slate-800 font-medium">
                          {p.department || p.payeeDepartment || "Head Office / General Operations"}
                        </span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Cost Center / Project:</span>
                        <strong className="text-slate-900">
                          {p.project ? `${p.project.name} (${p.project.code})` : "Central Overhead Float"}
                        </strong>
                      </div>
                    </div>

                    {/* Payment Method Details */}
                    <div className="space-y-1.5 pt-2 md:pt-0 pl-0 md:pl-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Payment Method:</span>
                        <strong className="text-blue-900 uppercase font-black">
                          {p.paymentMethod === "CHEQUE"
                            ? "Cheque Payment (Commercial Bank Check)"
                            : p.paymentMethod === "CASH"
                            ? "Cash Payment (Petty Cash Voucher / Imprest)"
                            : "Bank Transfer Payment (Direct Wire Advice)"}
                        </strong>
                      </div>

                      {p.paymentMethod === "CHEQUE" && (
                        <>
                          <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                            <span className="text-slate-600">Issuing Commercial Bank:</span>
                            <span className="font-semibold text-slate-900">
                              {p.bankName || "Commercial Bank of Ethiopia"}
                            </span>
                          </div>
                          <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                            <span className="text-slate-600">Company Bank Account No:</span>
                            <span className="font-mono font-bold text-slate-900">
                              {p.bankAccountNo || "N/A"}
                            </span>
                          </div>
                          <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                            <span className="text-slate-600">Cheque Leaf Number:</span>
                            <span className="font-mono font-bold text-amber-800">
                              {p.chequeNo || "Pending Print / Issuance"}
                            </span>
                          </div>
                          {p.chequeDate && (
                            <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                              <span className="text-slate-600">Cheque Value Date:</span>
                              <span className="font-mono text-slate-900">
                                {formatDeterministicDate(p.chequeDate)}
                              </span>
                            </div>
                          )}
                        </>
                      )}

                      {p.paymentMethod === "CASH" && (
                        <>
                          <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                            <span className="text-slate-600">Disbursement Channel:</span>
                            <span className="font-semibold text-emerald-800">
                              Site Petty Cash Float / Authorized Imprest Box
                            </span>
                          </div>
                          <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                            <span className="text-slate-600">Cash Voucher / CRV Ref No:</span>
                            <span className="font-mono font-bold text-slate-900">
                              {p.referenceNo || "Pending Cashier Receipt"}
                            </span>
                          </div>
                          <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                            <span className="text-slate-600">General Ledger Debit/Credit:</span>
                            <span className="font-mono text-[10px] text-slate-600">
                              DR: Expense/Advance • CR: Cash On Hand (GL 1000)
                            </span>
                          </div>
                        </>
                      )}

                      {p.paymentMethod === "BANK_TRANSFER" && (
                        <>
                          <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                            <span className="text-slate-600">Beneficiary Bank:</span>
                            <span className="font-semibold text-slate-900">
                              {p.bankName || "Commercial Bank of Ethiopia"}
                            </span>
                          </div>
                          <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                            <span className="text-slate-600">Beneficiary Account No:</span>
                            <span className="font-mono font-bold text-slate-900">
                              {p.bankAccountNo || "N/A"}
                            </span>
                          </div>
                          <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                            <span className="text-slate-600">Transfer Advice / Ref (FT):</span>
                            <span className="font-mono font-bold text-slate-900">
                              {p.referenceNo || "Direct Electronic Transfer"}
                            </span>
                          </div>
                        </>
                      )}

                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Requested By Officer:</span>
                        <span className="font-semibold text-slate-800">{p.requestedBy}</span>
                      </div>
                    </div>
                  </div>

                  {/* Purpose Narrative */}
                  <div className="bg-slate-50 p-3 border-t border-black text-slate-800">
                    <span className="font-bold text-slate-900 mr-2 uppercase text-[10px]">
                      Title &amp; Expenditure Purpose / የክፍያው ዝርዝር ምክንያት:
                    </span>
                    <strong className="text-slate-900 block mb-0.5">{p.title}</strong>
                    <span className="font-medium text-slate-700 leading-relaxed block">{p.description}</span>
                  </div>
                </div>

                {/* Section B: Financial Breakdown & Statutory Deductions */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>
                      Section B: Financial Computation &amp; Tax Deductions (የገንዘብ ስሌት እና የግብር ተቀናሽ)
                    </span>
                    <span className="font-mono text-[9px] text-emerald-800 font-bold">
                      CURRENCY: {p.currency}
                    </span>
                  </div>

                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-300 text-[10px] uppercase font-bold text-slate-700">
                      <tr>
                        <th className="py-2 px-3">Description</th>
                        <th className="py-2 px-3 text-right">Base Amount (ETB)</th>
                        <th className="py-2 px-3 text-right">VAT (15%)</th>
                        <th className="py-2 px-3 text-right">Withholding (WHT)</th>
                        <th className="py-2 px-3 text-right font-black">Net Disbursement (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono">
                      <tr>
                        <td className="py-2.5 px-3 font-sans">
                          <span className="font-bold text-slate-900 block">{p.title}</span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            Category: {p.category} • Beneficiary: {p.payeeName}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-900">
                          {Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right text-blue-700">
                          +{Number(p.vatAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right text-amber-700">
                          -{Number(p.whtAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-emerald-800 text-sm">
                          {Number(p.netPayable).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Amount in words */}
                  <div className="p-3 bg-slate-50 border-t border-slate-300 space-y-1">
                    <div className="flex flex-col sm:flex-row gap-1 text-slate-800">
                      <span className="font-bold text-slate-900 shrink-0">Amount in Words (En):</span>
                      <span className="font-serif italic capitalize">{netWordsEn}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-1 text-slate-800">
                      <span className="font-bold text-slate-900 font-serif shrink-0">የገንዘቡ መጠን በፊደል (አማ):</span>
                      <span className="font-serif font-bold text-slate-900">{netWordsAm}</span>
                    </div>
                  </div>
                </div>

                {/* Section C: Work Advance Tracking (If applicable) */}
                {p.isWorkAdvance && (
                  <div className="border border-black rounded-lg overflow-hidden text-xs">
                    <div className="bg-amber-100 text-amber-950 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                      <span>
                        Section C: Work Advance Controlling &amp; Settlement Accountability (የስራ ማስኬጃ ቁጥጥር)
                      </span>
                      <span className="font-mono text-[9px] font-bold">
                        SETTLEMENT STATUS: {p.settlementStatus}
                      </span>
                    </div>

                    <div className="p-3 grid grid-cols-1 sm:grid-cols-4 gap-3 bg-amber-50/50">
                      <div>
                        <span className="text-[10px] text-amber-800 font-bold block">TOTAL ADVANCE DISBURSED</span>
                        <span className="font-mono font-black text-sm text-slate-900">
                          {Number(p.netPayable).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-amber-800 font-bold block">SETTLED BY RECEIPTS</span>
                        <span className="font-mono font-bold text-sm text-emerald-800">
                          {Number(p.advanceSettledAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-amber-800 font-bold block">OUTSTANDING BALANCE DUE</span>
                        <span className="font-mono font-black text-sm text-red-700">
                          {Number(p.advanceBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-amber-800 font-bold block">SETTLEMENT DUE DATE</span>
                        <span className="font-mono font-bold text-sm text-slate-900">
                          {p.settlementDueDate ? formatDeterministicDate(p.settlementDueDate) : "14 Days from Disbursement"}
                        </span>
                      </div>
                    </div>

                    {p.settlements && p.settlements.length > 0 && (
                      <div className="p-3 border-t border-amber-200">
                        <span className="text-[10px] font-bold text-slate-700 uppercase block mb-1">
                          Settlement Receipt Log:
                        </span>
                        <table className="w-full text-left text-[11px] border-collapse">
                          <thead className="bg-amber-100/60 font-semibold text-slate-700">
                            <tr>
                              <th className="py-1 px-2">Settlement No</th>
                              <th className="py-1 px-2">Date</th>
                              <th className="py-1 px-2 text-right">Actual Spent</th>
                              <th className="py-1 px-2 text-right">Cash Refunded</th>
                              <th className="py-1 px-2 text-right">Balance After</th>
                              <th className="py-1 px-2">Receipts / Evidence</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-amber-100 font-mono">
                            {p.settlements.map((s) => {
                              const remaining = Math.max(0, Number(p.amount) - (Number(s.spentAmount) + Number(s.returnedAmount)));
                              return (
                                <tr key={s.id}>
                                  <td className="py-1 px-2 font-bold">{s.settlementNo}</td>
                                  <td className="py-1 px-2">{formatDeterministicDate(s.settlementDate)}</td>
                                  <td className="py-1 px-2 text-right font-bold text-emerald-800">
                                    {Number(s.spentAmount).toLocaleString()} ETB
                                  </td>
                                  <td className="py-1 px-2 text-right font-bold text-blue-800">
                                    {Number(s.returnedAmount).toLocaleString()} ETB
                                  </td>
                                  <td className="py-1 px-2 text-right font-bold text-slate-900">
                                    {remaining.toLocaleString()} ETB
                                  </td>
                                  <td className="py-1 px-2 font-sans text-[10px] text-slate-600">
                                    {s.receiptNumbers || s.expenseDetails || "Audited receipts attached"}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* Section D: Statutory Authorization & Disbursement Signatures */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black">
                    Section D: Authorization &amp; Disbursement Signatures (የፈቃጅ፣ የኦዲተር እና የገንዘብ ተቀባይ ፊርማ)
                  </div>

                  <div className="p-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-[10px] divide-x divide-slate-200">
                    {/* Prepared By */}
                    <div className="space-y-1">
                      <span className="text-slate-500 uppercase font-bold block">1. Prepared By</span>
                      <strong className="text-slate-900 block text-xs">{p.requestedBy}</strong>
                      <span className="text-slate-400 block">Initiating Officer</span>
                      <div className="h-9 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1 font-mono">
                        {formatDeterministicDate(p.requestDate)}
                      </span>
                    </div>

                    {/* Department Head / PM */}
                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">2. Reviewed By</span>
                      <strong className="text-slate-900 block text-xs">
                        {p.project ? "Project Manager" : "Department Head"}
                      </strong>
                      <span className="text-slate-400 block">Operating Unit</span>
                      <div className="h-9 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Signature &amp; Date</span>
                    </div>

                    {/* Internal Audit */}
                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">3. Audited By</span>
                      <strong className="text-slate-900 block text-xs">
                        {p.auditedBy || "Internal Auditor"}
                      </strong>
                      <span className="text-slate-400 block">Internal Control</span>
                      <div className="h-9 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1 font-mono">
                        {p.auditedAt ? formatDeterministicDate(p.auditedAt) : "Pending"}
                      </span>
                    </div>

                    {/* Approved By */}
                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">4. Approved By</span>
                      <strong className="text-slate-900 block text-xs">
                        {p.approvedBy || (p.approvalLevel === "LEVEL_3" ? "General Manager" : "Finance Director")}
                      </strong>
                      <span className="text-slate-400 block">Authorized Signatory</span>
                      <div className="h-9 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1 font-mono">
                        {p.approvedAt ? formatDeterministicDate(p.approvedAt) : "Pending"}
                      </span>
                    </div>

                    {/* Disbursed / Received By */}
                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">5. Disbursed / Received</span>
                      <strong className="text-slate-900 block text-xs">{p.payeeName}</strong>
                      <span className="text-slate-400 block">Cashier / Beneficiary</span>
                      <div className="h-9 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Receiver Signature</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
