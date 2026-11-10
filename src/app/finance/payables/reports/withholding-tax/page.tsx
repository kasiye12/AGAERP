import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ArrowLeft,
  FileCheck,
  Receipt,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  DollarSign,
  ShieldCheck,
  Building,
  Scale,
  Landmark,
  FileText,
  User,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { formatETB } from "@/lib/statutoryTaxes";
import {
  WITHHOLDING_AGENT_NAME,
  WITHHOLDING_AGENT_NAME_AM,
  WITHHOLDING_AGENT_TIN,
  WITHHOLDING_AGENT_VAT,
  WITHHOLDING_AGENT_ADDRESS,
} from "@/lib/statutoryPayables";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface WithholdingTaxReportPageProps {
  searchParams: Promise<{ id?: string; q?: string; status?: string }>;
}

export default async function WithholdingTaxReportPage({
  searchParams,
}: WithholdingTaxReportPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const receiptId = params.id;
  const query = params.q?.trim().toLowerCase();
  const statusParam = params.status;

  const whereClause: any = receiptId ? { id: receiptId } : {};

  if (!receiptId) {
    if (statusParam === "REMITTED") {
      whereClause.remittedToMoREV = true;
    } else if (statusParam === "PENDING") {
      whereClause.remittedToMoREV = false;
    }

    if (query) {
      whereClause.OR = [
        { receiptNo: { contains: query, mode: "insensitive" } },
        { payeeName: { contains: query, mode: "insensitive" } },
        { payeeTin: { contains: query, mode: "insensitive" } },
        { morevBatchRef: { contains: query, mode: "insensitive" } },
        {
          paymentVoucher: {
            voucherNo: { contains: query, mode: "insensitive" },
          },
        },
      ];
    }
  }

  const receipts = await prisma.withholdingTaxReceipt.findMany({
    where: whereClause,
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
    take: receiptId ? 1 : 50,
  });

  // Telemetry Aggregates
  const totalCount = receipts.length;
  const totalGrossBase = receipts.reduce(
    (acc, r) => acc + Number(r.grossBase || 0),
    0
  );
  const totalTaxWithheld = receipts.reduce(
    (acc, r) => acc + Number(r.taxWithheld || 0),
    0
  );
  const totalRemitted = receipts
    .filter((r) => r.remittedToMoREV)
    .reduce((acc, r) => acc + Number(r.taxWithheld || 0), 0);
  const remittanceComplianceRate =
    totalTaxWithheld > 0 ? Math.round((totalRemitted / totalTaxWithheld) * 100) : 100;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Bar */}
      <div className="max-w-5xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/finance/payables?tab=withholding"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Withholding Tax Desk
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton
            label="Print Withholding Tax Receipt (OF-002)"
            className="bg-blue-700 hover:bg-blue-800"
          />
        </div>
      </div>

      {/* Main Printable Container */}
      <div className="max-w-5xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-8">
        {/* ISO 3-Column Corporate Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Col 1: Logo & Company Credentials */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-medium">
              Tax &amp; Regulatory Compliance Desk
            </div>
          </div>

          {/* Col 2: Bilingual Corporate Title & Statutory Heading */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {company.companyNameAm}
            </div>
            <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
              STATUTORY WITHHOLDING TAX RECEIPT / የተቀነሰ ግብር ማስረጃ ደረሰኝ
            </div>
            <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
              Compliant with Income Tax Proclamation No. 979/2016 (Articles 92 &amp; 95) &amp; ISO 9001:2015 Clause 8.4
            </div>
          </div>

          {/* Col 3: Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">
                Document №:
              </span>
              <span className="font-mono font-extrabold text-sm text-black">
                OF/AGA/FIN/002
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
                  Model Ref:
                </span>
                <span className="font-mono font-bold text-xs text-black">
                  Model WHT-01
                </span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">
                Standard:
              </span>
              <span className="font-bold text-xs text-blue-900 uppercase">
                MoREV &amp; ISO 9001:2015
              </span>
            </div>
          </div>
        </div>

        {/* Executive Summary Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-300 print:bg-white text-xs">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 text-blue-800 rounded-md">
              <FileCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                WHT Receipts Issued
              </div>
              <div className="font-bold text-sm text-slate-900 font-mono">
                {totalCount}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-800 rounded-md">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                Gross Taxable Base
              </div>
              <div className="font-bold text-sm text-indigo-900 font-mono">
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
                Total Tax Withheld
              </div>
              <div className="font-bold text-sm text-purple-900 font-mono">
                {formatETB(totalTaxWithheld)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-md">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase font-semibold">
                MoREV Remittance Rate
              </div>
              <div className="font-bold text-sm text-emerald-900 font-mono">
                {remittanceComplianceRate}% ({formatETB(totalRemitted)})
              </div>
            </div>
          </div>
        </div>

        {/* Withholding Receipts Register / Printable Items */}
        {receipts.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-lg">
            <FileCheck className="w-12 h-12 mx-auto text-slate-400 mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Withholding Tax Receipts Found</h3>
            <p className="text-xs text-slate-500">
              There are currently no statutory withholding receipts matching your filter criteria.
            </p>
          </div>
        ) : (
          receipts.map((r, index) => {
            const grossBase = Number(r.grossBase || 0);
            const taxRate = Number(r.taxRate || 2);
            const taxWithheld = Number(r.taxWithheld || 0);
            const taxWordsEn = formatBirrInWordsEn(taxWithheld);
            const taxWordsAm = formatBirrInWordsAm(taxWithheld);

            return (
              <div
                key={r.id}
                className={`space-y-6 ${
                  index > 0
                    ? "break-before-page pt-8 border-t-2 border-dashed border-slate-300 print:pt-0 print:border-none"
                    : ""
                }`}
              >
                {/* Identification Banner */}
                <div className="bg-blue-950 text-white p-3 rounded-t-lg flex flex-wrap justify-between items-center gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black tracking-wider text-blue-300">
                      RECEIPT №: {r.receiptNo}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                        r.remittedToMoREV
                          ? "bg-emerald-700 text-white"
                          : "bg-amber-600 text-white"
                      }`}
                    >
                      {r.remittedToMoREV ? "REMITTED TO MoREV" : "PENDING REMITTANCE"}
                    </span>
                    <span className="text-[10px] bg-blue-800 px-2 py-0.5 rounded font-mono">
                      PV REF: {r.paymentVoucher.voucherNo}
                    </span>
                  </div>
                  <div className="text-xs text-blue-200 flex items-center gap-4">
                    <span>
                      Date (G.C):{" "}
                      <strong className="text-white font-mono">
                        {formatDeterministicDate(r.receiptDate)}
                      </strong>
                    </span>
                    <span>
                      Date (E.C):{" "}
                      <strong className="text-white font-serif">
                        {r.receiptDateEth}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Section A: Designated Withholding Agent Particulars */}
                <div className="border border-black rounded-b-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>
                      Part I: Withholding Agent Particulars (የግብር ቀንሶ አስቀሪው አሠሪ መረጃ)
                    </span>
                    <span className="font-mono text-[9px] text-slate-700">
                      TAX CENTER: ADDIS ABABA LTO
                    </span>
                  </div>

                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                    <div className="space-y-1.5 pr-0 md:pr-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Company Legal Name:</span>
                        <strong className="font-bold text-slate-900">{(!r.withholdingAgentName || r.withholdingAgentName === WITHHOLDING_AGENT_NAME) ? company.companyNameEn : r.withholdingAgentName}</strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600 font-serif">የድርጅቱ ህጋዊ ስም:</span>
                        <strong className="font-serif font-bold text-slate-900">{company.companyNameAm}</strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Designation / Mandate:</span>
                        <span className="font-semibold text-blue-900 uppercase">
                          Authorized Withholding Agent (አስገዳጅ የግብር ተቀናሽ ወኪል)
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-2 md:pt-0 pl-0 md:pl-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Agent TIN (ግብር ከፋይ መለያ):</span>
                        <strong className="font-mono text-blue-900 text-sm font-bold">
                          {(!r.withholdingAgentTin || r.withholdingAgentTin === WITHHOLDING_AGENT_TIN) ? company.tinNumber : r.withholdingAgentTin}
                        </strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">VAT Registration No:</span>
                        <span className="font-mono font-bold text-slate-800">{company.vatNumber}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Registered Office:</span>
                        <span className="text-[11px] text-slate-800">{company.address}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section B: Payee / Taxpayer Identification */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>
                      Part II: Payee / Taxpayer Identification (የተከፋይ / የግብር ከፋይ መረጃ)
                    </span>
                    <span className="font-mono text-[9px] text-slate-700">
                      PAYEE TYPE: {r.paymentVoucher.payeeType}
                    </span>
                  </div>

                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                    <div className="space-y-1.5 pr-0 md:pr-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Payee Legal Name:</span>
                        <strong className="font-bold text-slate-900">{r.payeeName}</strong>
                      </div>
                      {r.payeeNameAmharic && (
                        <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                          <span className="text-slate-600 font-serif">የተከፋይ ስም (በአማርኛ):</span>
                          <strong className="font-serif font-bold text-slate-900">{r.payeeNameAmharic}</strong>
                        </div>
                      )}
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Tax Identification No (TIN):</span>
                        <strong className="font-mono text-slate-900">
                          {r.payeeTin ? (
                            <span className="text-blue-900 font-bold">{r.payeeTin}</span>
                          ) : (
                            <span className="text-red-700 font-bold">NON-TIN (Art. 92(3) 30% Penalty)</span>
                          )}
                        </strong>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-2 md:pt-0 pl-0 md:pl-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Linked Commercial Voucher:</span>
                        <span className="font-mono font-bold text-slate-900">{r.paymentVoucher.voucherNo}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Destination Project / Site:</span>
                        <strong className="text-slate-900">
                          {r.paymentVoucher.project
                            ? `${r.paymentVoucher.project.name} (${r.paymentVoucher.project.code})`
                            : "Corporate Head Office / Operational Yard"}
                        </strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Commercial Invoice Ref:</span>
                        <span className="font-mono text-slate-800">
                          {r.paymentVoucher.invoiceRef || "Direct Tax Billing"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section C: Statutory Tax Computation & Base */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>
                      Part III: Statutory Tax Deduction Computation (የተቀነሰ ግብር ስሌት ዝርዝር)
                    </span>
                    <span className="font-mono text-[10px]">CURRENCY: ETB</span>
                  </div>

                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 border-b border-black text-[10px] uppercase font-bold text-slate-700">
                      <tr>
                        <th className="py-2 px-3">Statutory Component</th>
                        <th className="py-2 px-3">Transaction Description &amp; Rule</th>
                        <th className="py-2 px-3 text-center">Tax Rate</th>
                        <th className="py-2 px-3 text-right">Tax Base Amount (ETB)</th>
                        <th className="py-2 px-3 text-right">Tax Withheld (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                      <tr>
                        <td className="py-2.5 px-3 font-sans font-medium text-slate-900">
                          Gross Commercial Invoiced Base
                        </td>
                        <td className="py-2.5 px-3 font-sans text-slate-600">
                          {r.taxReason.replace(/_/g, " ")} • {r.statutoryArticle}
                        </td>
                        <td className="py-2.5 px-3 text-center font-sans font-bold text-slate-500">—</td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                          {grossBase.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-400">—</td>
                      </tr>

                      <tr className="bg-blue-50/50">
                        <td className="py-2.5 px-3 font-sans font-medium text-blue-950">
                          Withholding Tax at Source (የቅድመ ግብር ተቀናሽ)
                        </td>
                        <td className="py-2.5 px-3 font-sans text-blue-900">
                          {taxRate === 30
                            ? "FDRE Income Tax Proclamation 979/2016 Art. 92(3) Non-TIN 30% Penalty"
                            : `FDRE Income Tax Proclamation 979/2016 Art. 92(1) Standard ${taxRate}% Withholding`}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-blue-900">
                          <span className="inline-block px-1.5 py-0.5 rounded bg-blue-100 text-blue-900 border border-blue-300">
                            {taxRate.toFixed(2)}%
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-500">
                          {grossBase.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-blue-950 text-sm">
                          {taxWithheld.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>

                      {/* Total Row */}
                      <tr className="bg-blue-100 text-black text-sm font-black border-t-2 border-black">
                        <td className="py-3 px-3 font-sans font-extrabold text-blue-950 uppercase" colSpan={3}>
                          TOTAL STATUTORY TAX DEDUCTED AT SOURCE (በአሠሪው የተቀነሰ ጠቅላላ ግብር)
                        </td>
                        <td className="py-3 px-3 text-center text-xs font-sans text-blue-900 font-bold">
                          Net Remittance Base
                        </td>
                        <td className="py-3 px-3 text-right font-black text-blue-950 font-mono text-base">
                          {taxWithheld.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Currency In Words */}
                  <div className="p-3 bg-slate-50 border-t border-black text-xs space-y-1">
                    <div className="flex items-start gap-2">
                      <span className="font-bold text-slate-800 uppercase tracking-wide text-[10px] shrink-0">
                        Tax Amount in Words (English):
                      </span>
                      <span className="font-semibold text-slate-900 font-mono">
                        {taxWordsEn}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 pt-1 border-t border-slate-200">
                      <span className="font-serif font-bold text-slate-800 text-[10px] shrink-0">
                        በአማርኛ ፊደላት:
                      </span>
                      <span className="font-serif font-bold text-slate-900">
                        {taxWordsAm}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section D: MoREV Remittance Warranty & Statutory Notice */}
                <div className="border border-black rounded-lg p-3 bg-slate-50/60 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-blue-800 shrink-0" />
                      <span className="font-bold uppercase text-[10px] text-slate-900 tracking-wider">
                        Part IV: MoREV Electronic Remittance Warranty &amp; Taxpayer Credit Rights
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-600">
                      e-Tax Batch: {r.morevBatchRef || "BATCH-LTO-SCHEDULED"}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-700 leading-relaxed font-serif">
                    በኢትዮጵያ ፌዴራላዊ ዴሞክራሲያዊ ሪፐብሊክ የገቢ ግብር አዋጅ ቁጥር 979/2016 አንቀጽ 95 መሠረት፤ ይህ ደረሰኝ የተሰጠው ግብር ከፋይ ከላይ የተመለከተው ግብር በህጉ መሠረት ተቀንሶ በቀጥታ ለገቢዎች ሚኒስቴር ገቢ የሚደረግ መሆኑን ያረጋግጣል። ግብር ከፋዩ ይህንን ህጋዊ ደረሰኝ በማቅረብ በዓመታዊ የንግድ ገቢ ግብር ግምገማ ወቅት እንደ ቅድመ-ክፍያ (Tax Credit) የመጠቀም ሙሉ መብት አለው።
                  </p>
                  <p className="text-[10px] text-slate-600 italic">
                    Under Article 95 of Proclamation No. 979/2016, this official certificate serves as irrevocable proof that the tax specified above has been withheld at source for electronic transmission to the Ministry of Revenues Large Taxpayers Office (LTO). The payee is entitled to offset this withheld sum against their annual business income tax liability.
                  </p>
                </div>

                {/* Section E: 4-Tier Internal Control & Tax Officer Sign-Off Matrix */}
                <div className="pt-2 grid grid-cols-12 gap-3 items-center">
                  {/* Circular Seal Stamp */}
                  <div className="col-span-3 flex flex-col items-center justify-center p-2">
                    <div className="w-24 h-24 rounded-full border-2 border-dashed border-blue-800 flex flex-col items-center justify-center text-center p-1 transform -rotate-3 text-blue-900 font-bold select-none">
                      <span className="text-[7px] font-mono tracking-widest uppercase">★ AGA ERP AUDIT ★</span>
                      <span className="text-[9px] font-serif font-black my-0.5 leading-tight">የግብር ተቀናሽ ማረጋገጫ</span>
                      <span className="text-[7px] font-mono tracking-tighter">TAX COMPLIANCE</span>
                      <span className="text-[7px] font-bold font-mono">VERIFIED</span>
                    </div>
                    <span className="text-[8px] text-slate-500 font-mono mt-1">Official Tax Stamp</span>
                  </div>

                  {/* 4 Sign-Off Columns */}
                  <div className="col-span-9 grid grid-cols-4 gap-2 text-center text-[10px]">
                    {/* 1. Prepared By */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        Prepared By<br />
                        <span className="font-serif font-normal text-[9px]">ያዘጋጀው አካውንታንት</span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        {r.certifiedBy}
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        Tax &amp; AP Accountant
                      </div>
                    </div>

                    {/* 2. Audited & Checked */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        Audited &amp; Checked<br />
                        <span className="font-serif font-normal text-[9px]">የመረመረው ኦዲተር</span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        Internal Tax Audit
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        Compliance Officer
                      </div>
                    </div>

                    {/* 3. Approved By */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        Approved By<br />
                        <span className="font-serif font-normal text-[9px]">ያፀደቀው ኃላፊ</span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        Finance Director
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        Authorizing Officer
                      </div>
                    </div>

                    {/* 4. MoREV Remittance Desk */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        MoREV Clearance<br />
                        <span className="font-serif font-normal text-[9px]">የገቢዎች ማረጋገጫ</span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        {r.remittanceDate
                          ? formatDeterministicDate(r.remittanceDate)
                          : "Scheduled Batch"}
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        e-Tax Declaration
                      </div>
                    </div>
                  </div>
                </div>

                {/* ISO Multi-Copy Distribution Footer */}
                <div className="text-[9px] text-slate-600 font-mono text-center pt-2 border-t border-black flex flex-wrap justify-between items-center px-1">
                  <span>DISTRIBUTION: [1] Original: Payee Copy for Annual Tax Credit</span>
                  <span>[2] Duplicate (Pink): MoREV Remittance Return</span>
                  <span>[3] Triplicate (Yellow): Internal Audit Archive</span>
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
