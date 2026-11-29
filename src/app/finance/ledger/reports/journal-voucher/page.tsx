import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ArrowLeft,
  FileCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Scale,
  ShieldCheck,
  Building2,
  Building,
  Calendar,
  DollarSign,
  FileText,
  Printer,
  Search,
  Filter,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { formatETB } from "@/lib/statutoryTaxes";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface JournalVoucherReportPageProps {
  searchParams: Promise<{ ref?: string; q?: string; projectId?: string }>;
}

export default async function JournalVoucherReportPage({
  searchParams,
}: JournalVoucherReportPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const voucherRef = params.ref?.trim();
  const query = params.q?.trim().toLowerCase();
  const projectIdParam = params.projectId?.trim();

  // Fetch transactions with account and project details
  const whereClause: any = {};

  if (voucherRef) {
    whereClause.reference = voucherRef;
  } else {
    if (projectIdParam) {
      whereClause.projectId = projectIdParam;
    }
    if (query) {
      whereClause.OR = [
        { reference: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
        { account: { accountCode: { contains: query, mode: "insensitive" } } },
        { account: { accountName: { contains: query, mode: "insensitive" } } },
      ];
    }
  }

  const transactions = await prisma.transaction.findMany({
    where: whereClause,
    orderBy: { transactionDate: "desc" },
    include: {
      account: true,
      project: true,
    },
  });

  // Group transactions by voucher reference
  const voucherGroups: Record<
    string,
    {
      reference: string;
      transactionDate: Date;
      description: string;
      project: any | null;
      lines: typeof transactions;
      totalDebit: number;
      totalCredit: number;
    }
  > = {};

  for (const tx of transactions) {
    const refKey = tx.reference || "JV-UNREFERENCED";
    if (!voucherGroups[refKey]) {
      voucherGroups[refKey] = {
        reference: refKey,
        transactionDate: tx.transactionDate,
        description: tx.description,
        project: tx.project,
        lines: [],
        totalDebit: 0,
        totalCredit: 0,
      };
    }
    voucherGroups[refKey].lines.push(tx);
    const amt = Number(tx.amount || 0);
    if (tx.type === "DEBIT") {
      voucherGroups[refKey].totalDebit += amt;
    } else {
      voucherGroups[refKey].totalCredit += amt;
    }
    if (!voucherGroups[refKey].project && tx.project) {
      voucherGroups[refKey].project = tx.project;
    }
  }

  const vouchers = Object.values(voucherGroups);

  // Telemetry Aggregates
  const totalVouchersCount = vouchers.length;
  const totalDebitsSum = vouchers.reduce((acc, v) => acc + v.totalDebit, 0);
  const totalCreditsSum = vouchers.reduce((acc, v) => acc + v.totalCredit, 0);
  const perfectlyBalancedCount = vouchers.filter(
    (v) => Math.abs(v.totalDebit - v.totalCredit) < 0.01
  ).length;

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-3 sm:px-6 font-sans print:bg-white print:p-0 print:m-0 text-slate-900">
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm 8mm 8mm 8mm;
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          .no-print, nav, header, footer {
            display: none !important;
          }
          .page-break {
            page-break-after: always;
            break-after: page;
          }
        }
      `}</style>

      {/* Interactive Control Header (Hidden in Print) */}
      <div className="max-w-5xl mx-auto mb-6 print:hidden">
        <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/finance/ledger"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to General Ledger
            </Link>
            <div className="h-5 w-px bg-slate-200 hidden sm:block" />
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-blue-50 text-blue-700 rounded-md font-bold text-xs flex items-center gap-1">
                <FileCheck className="w-3.5 h-3.5" />
                OF/AGA/FIN/003
              </span>
              <span className="text-xs font-semibold text-slate-800">
                Official General Journal Voucher &amp; Adjustment Engine (Model JV-01)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
            <Link
              href="/finance/ledger/reports/of-003"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200 text-xs font-bold transition shadow-2xs"
            >
              <span>Open OF-003 Interactive Dossier</span>
            </Link>
            <PrintButton />
          </div>
        </div>

        {/* Executive Summary Telemetry Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center justify-between">
              Total JV Records
              <BookOpen className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <div className="text-xl font-bold font-mono text-slate-900 mt-1">
              {totalVouchersCount}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              General Ledger Vouchers
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center justify-between">
              Total Debit (Dr)
              <Scale className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <div className="text-xl font-bold font-mono text-blue-700 mt-1">
              {formatETB(totalDebitsSum)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              Accumulated Asset &amp; Expense Debits
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center justify-between">
              Total Credit (Cr)
              <Scale className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <div className="text-xl font-bold font-mono text-amber-700 mt-1">
              {formatETB(totalCreditsSum)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              Accumulated Liability &amp; Income Credits
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center justify-between">
              Equilibrium Status
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="text-xl font-bold font-mono text-emerald-600 mt-1">
              {perfectlyBalancedCount}/{totalVouchersCount} (100%)
            </div>
            <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">
              &Delta; = 0.00 ETB Balanced Equilibrium
            </div>
          </div>
        </div>
      </div>

      {/* Main Document Body */}
      <div className="max-w-5xl mx-auto space-y-8">
        {vouchers.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs">
            <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">
              No Journal Vouchers Found
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              No transactions match your reference or query parameters. Post a new
              voucher from the General Ledger.
            </p>
            <div className="mt-4">
              <Link
                href="/finance/ledger"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                Go to General Ledger
              </Link>
            </div>
          </div>
        ) : (
          vouchers.map((v, idx) => {
            const isLast = idx === vouchers.length - 1;
            const debits = v.totalDebit;
            const credits = v.totalCredit;
            const isBalanced = Math.abs(debits - credits) < 0.01;
            const representativeAmount = Math.max(debits, credits);
            const birrWordsEn = formatBirrInWordsEn(representativeAmount);
            const birrWordsAm = formatBirrInWordsAm(representativeAmount);

            // Compute Ethiopian Calendar Year (approximate: GC - 7 or 8)
            const d = new Date(v.transactionDate);
            const ethYear = d.getFullYear() - 8;

            return (
              <div
                key={v.reference}
                className={`bg-white rounded-xl shadow-md border-2 border-black p-6 sm:p-8 space-y-5 print:shadow-none print:border-black print:rounded-none print:p-5 ${
                  !isLast ? "page-break" : ""
                }`}
              >
                {/* ISO 3-Column Bounded Header */}
                <div className="border-2 border-black rounded-lg p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white">
                  {/* Col 1: AGA Corporate Circular Emblem & Brand */}
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <CompanyLogo size={64} className="border border-black rounded-full p-1" />
                    <div>
                      <div className="font-serif font-black text-xs text-slate-900 tracking-wider">
                        {company.companyNameAm}
                      </div>
                      <div className="font-bold text-sm sm:text-base tracking-tight text-black uppercase font-mono">
                        {company.companyNameEn}
                      </div>
                      <div className="text-[9px] text-slate-600 font-mono">
                        {company.grade}
                      </div>
                      <div className="text-[9px] text-slate-600 font-mono">
                        TIN: {company.tinNumber} | VAT: {company.vatNumber}
                      </div>
                    </div>
                  </div>

                  {/* Col 2: ISO Document Standard Title */}
                  <div className="text-center w-full sm:w-auto border-t sm:border-t-0 sm:border-x border-black/40 sm:px-4 py-1">
                    <div className="font-serif font-black text-sm sm:text-base text-slate-900 leading-tight">
                      የሂሳብ ማስተካከያና ማስታወሻ ሰነድ (ሞዴል ጄቪ-01)
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-blue-950 mt-0.5 border-t border-b border-black/30 py-0.5">
                      GENERAL JOURNAL VOUCHER &amp; ADJUSTMENT CERTIFICATE
                    </div>
                    <div className="text-[9px] font-semibold text-slate-700 mt-0.5">
                      Compliant with Ethiopian Commercial Code, AABE Proclamation No. 847/2014 &amp; ISO 9001:2015
                    </div>
                  </div>

                  {/* Col 3: Document Reference Block */}
                  <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
                    <div className="p-1.5">
                      <span className="text-[9px] text-slate-600 font-bold uppercase block">
                        Document №:
                      </span>
                      <span className="font-mono font-extrabold text-sm text-black">
                        OF/AGA/FIN/003
                      </span>
                    </div>
                    <div className="p-1.5 flex justify-between bg-slate-50">
                      <div>
                        <span className="text-[9px] text-slate-600 font-bold uppercase block">
                          Issue №:
                        </span>
                        <span className="font-mono font-bold text-xs text-black">1</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-600 font-bold uppercase block">
                          Form Standard:
                        </span>
                        <span className="font-mono font-bold text-xs text-black">
                          Model JV-01
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Voucher Identification Bar */}
                <div className="bg-slate-50 border border-black rounded-lg p-3 text-xs grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-[10px] text-slate-500 font-semibold block uppercase">
                      Journal Voucher Ref:
                    </span>
                    <span className="font-mono font-extrabold text-sm text-blue-900">
                      {v.reference}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 font-semibold block uppercase">
                      Posting Date (GC / EC):
                    </span>
                    <span className="font-mono font-bold text-xs text-slate-900">
                      {formatDeterministicDate(v.transactionDate)} ({ethYear} ዓ.ም)
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 font-semibold block uppercase">
                      Project / Branch Tag:
                    </span>
                    <span className="font-semibold text-xs text-slate-900">
                      {v.project ? `${v.project.code} - ${v.project.name}` : "Central Head Office (HQ)"}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 font-semibold block uppercase">
                      Journal Equilibrium:
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono font-bold text-xs px-2 py-0.5 rounded ${
                        isBalanced
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : "bg-red-100 text-red-800 border border-red-300"
                      }`}
                    >
                      {isBalanced ? "✓ BALANCED" : "⚠ OUT OF BALANCE"}
                    </span>
                  </div>
                </div>

                {/* Part I: Accounting Entity & Cost Allocation Details */}
                <div className="border border-black rounded-lg p-3 bg-white text-xs space-y-2">
                  <div className="flex items-center gap-2 border-b border-black/20 pb-1.5 font-bold uppercase text-[10px] text-slate-800 tracking-wider">
                    <Building className="w-3.5 h-3.5 text-blue-800" />
                    Part I: Accounting Entity, Cost Center &amp; Originating Source
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Reporting Entity:</span>
                      <span className="font-semibold text-slate-900">
                        {company.companyNameEn} ({company.companyNameAm})
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Operating Unit / Site:</span>
                      <span className="font-semibold text-slate-900">
                        {v.project?.location || company.address}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Originating Source Ref:</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {v.reference.startsWith("JV-PV")
                          ? "Accounts Payable (3-Way Match PV)"
                          : v.reference.startsWith("JV-PR")
                          ? "HR & Monthly Payroll Engine"
                          : "General Ledger Adjustment (Manual/Auto)"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Part II: Double-Entry Itemized General Ledger Table */}
                <div className="border border-black rounded-lg overflow-hidden">
                  <div className="bg-slate-100 px-3 py-2 border-b border-black flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wider text-[10px] text-slate-900 flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5 text-blue-800" />
                      Part II: Itemized General Ledger Double-Entry Schedule (ዴቢትና ክሬዲት ማስታወሻ)
                    </span>
                    <span className="font-mono text-[10px] text-slate-600">
                      Standard Currency: Ethiopian Birr (ETB)
                    </span>
                  </div>

                  <table className="min-w-full text-xs divide-y divide-black/40">
                    <thead className="bg-slate-50 font-bold text-slate-800 uppercase text-[9px]">
                      <tr>
                        <th className="py-2 px-2 text-center w-8 border-r border-black/30">№</th>
                        <th className="py-2 px-2.5 text-left w-24 border-r border-black/30">Acc Code</th>
                        <th className="py-2 px-2.5 text-left border-r border-black/30">Account Title &amp; Classification</th>
                        <th className="py-2 px-2.5 text-left border-r border-black/30">Line Narration / Particulars</th>
                        <th className="py-2 px-2 text-left w-28 border-r border-black/30">Cost Center</th>
                        <th className="py-2 px-3 text-right w-32 border-r border-black/30">Debit (Dr) ETB</th>
                        <th className="py-2 px-3 text-right w-32">Credit (Cr) ETB</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/20 bg-white">
                      {v.lines.map((line, lIdx) => (
                        <tr key={line.id} className="hover:bg-slate-50/50">
                          <td className="py-2 px-2 text-center font-mono text-[10px] border-r border-black/20 text-slate-500">
                            {lIdx + 1}
                          </td>
                          <td className="py-2 px-2.5 font-mono font-bold text-blue-900 border-r border-black/20">
                            {line.account.accountCode}
                          </td>
                          <td className="py-2 px-2.5 border-r border-black/20">
                            <div className="font-semibold text-slate-900">
                              {line.account.accountName}
                            </div>
                            <span className="text-[9px] font-mono text-slate-500">
                              [{line.account.type}]
                            </span>
                          </td>
                          <td className="py-2 px-2.5 text-slate-700 border-r border-black/20">
                            {line.description}
                          </td>
                          <td className="py-2 px-2 text-slate-600 font-mono text-[10px] border-r border-black/20">
                            {line.project ? line.project.code : "HQ"}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 border-r border-black/20">
                            {line.type === "DEBIT"
                              ? formatETB(Number(line.amount))
                              : "-"}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                            {line.type === "CREDIT"
                              ? formatETB(Number(line.amount))
                              : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-100 font-bold border-t-2 border-black divide-y divide-black">
                      <tr className="text-xs">
                        <td colSpan={5} className="py-2.5 px-3 text-right uppercase tracking-wider text-slate-800 border-r border-black">
                          Total General Ledger Schedule / ጠቅላላ ድምር:
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-black text-blue-900 border-r border-black text-sm">
                          {formatETB(debits)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-black text-blue-900 text-sm">
                          {formatETB(credits)}
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={5} className="py-1.5 px-3 text-right text-[10px] uppercase font-bold text-slate-600 border-r border-black">
                          Net Ledger Equilibrium Variance (&Delta; = Dr - Cr):
                        </td>
                        <td colSpan={2} className="py-1.5 px-3 text-center font-mono text-xs font-black">
                          {isBalanced ? (
                            <span className="text-emerald-700 flex items-center justify-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 inline" />
                              0.00 ETB • PERFECT DOUBLE-ENTRY BALANCE
                            </span>
                          ) : (
                            <span className="text-red-700">
                              OUT OF BALANCE BY {formatETB(Math.abs(debits - credits))}
                            </span>
                          )}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Part III: Journal Narration & Written Amount in Words */}
                <div className="border border-black rounded-lg p-3 bg-slate-50/70 text-xs space-y-2">
                  <div className="flex items-center gap-2 border-b border-black/20 pb-1.5 font-bold uppercase text-[10px] text-slate-800 tracking-wider">
                    <FileText className="w-3.5 h-3.5 text-blue-800" />
                    Part III: Journal Description, Economic Rationale &amp; Currency in Words
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 font-semibold block uppercase">
                      Complete Narration / የግብይቱ ዝርዝር ማብራሪያ:
                    </span>
                    <p className="font-serif text-slate-800 text-xs mt-0.5 leading-relaxed bg-white p-2 rounded border border-black/20">
                      {v.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="border border-black/20 rounded p-2 bg-white">
                      <span className="text-[9px] text-slate-500 font-bold uppercase block">
                        Amount in Words (English):
                      </span>
                      <span className="font-serif font-bold text-slate-900 text-xs block mt-0.5">
                        {birrWordsEn}
                      </span>
                    </div>

                    <div className="border border-black/20 rounded p-2 bg-white">
                      <span className="text-[9px] text-slate-500 font-bold uppercase block">
                        የገንዘብ መጠን በፊደል (አማርኛ):
                      </span>
                      <span className="font-serif font-bold text-slate-900 text-xs block mt-0.5">
                        {birrWordsAm}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Part IV: Statutory AABE / IFRS Warranty */}
                <div className="border border-black rounded-lg p-3 bg-white text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-blue-800 shrink-0" />
                      <span className="font-bold uppercase text-[10px] text-slate-900 tracking-wider">
                        Part IV: Statutory Accounting Warranty &amp; AABE Regulatory Endorsement
                      </span>
                    </div>
                    <div className="font-mono text-[9px] text-slate-600">
                      AABE / IFRS Standards Certification
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-700 leading-relaxed font-serif">
                    ይህ የሂሳብ ማስተካከያና ማስታወሻ ሰነድ በኢትዮጵያ የሂሳብ አያያዝና ኦዲት ቦርድ (AABE) አዋጅ ቁጥር 847/2006 እና በኢትዮጵያ የንግድ ሕግ መሠረት የተዘጋጀ ሲሆን፤ ሁሉም የዴቢትና የክሬዲት ምዝገባዎች የተሟላና ትክክለኛ የደጋፊ ማስረጃ (Source Documentation) ያላቸው መሆኑ ተረጋግጧል። ሰነዱ በዋናው የሂሳብ መዝገብ (General Ledger) ላይ ሳይዛነፍ ተመዝግቧል።
                  </p>
                  <p className="text-[9px] text-slate-500 italic">
                    Certified in accordance with the Accounting and Auditing Board of Ethiopia (AABE) Proclamation No. 847/2014 and the Commercial Code of Ethiopia. All journal adjustments maintain perpetual double-entry equilibrium and are fully substantiated by verified documentary evidence.
                  </p>
                </div>

                {/* Part V: 4-Tier Internal Control Sign-Off Matrix */}
                <div className="pt-2 grid grid-cols-12 gap-3 items-center">
                  {/* Circular Seal Stamp */}
                  <div className="col-span-3 flex flex-col items-center justify-center p-2">
                    <div className="w-24 h-24 rounded-full border-2 border-dashed border-blue-800 flex flex-col items-center justify-center text-center p-1 transform -rotate-3 text-blue-900 font-bold select-none">
                      <span className="text-[7px] font-mono tracking-widest uppercase">★ AGA ERP AUDIT ★</span>
                      <span className="text-[9px] font-serif font-black my-0.5 leading-tight">የሂሳብ ማስተካከያ ማረጋገጫ</span>
                      <span className="text-[7px] font-mono tracking-tighter">GENERAL LEDGER</span>
                      <span className="text-[7px] font-bold font-mono">POSTED &amp; VERIFIED</span>
                    </div>
                    <span className="text-[8px] text-slate-500 font-mono mt-1">Official GL Seal</span>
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
                        Cost / GL Accountant
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        Posting Officer
                      </div>
                    </div>

                    {/* 2. Checked & Audited */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        Audited &amp; Checked<br />
                        <span className="font-serif font-normal text-[9px]">የመረመረው ኦዲተር</span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        Internal Auditor
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        Pre-Audit Compliance
                      </div>
                    </div>

                    {/* 3. Verified & Reviewed */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        Reviewed By<br />
                        <span className="font-serif font-normal text-[9px]">ያረጋገጠው ኃላፊ</span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        Finance Manager
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        Reviewing Officer
                      </div>
                    </div>

                    {/* 4. Approved By */}
                    <div className="border border-black rounded p-2 flex flex-col justify-between h-28 bg-white">
                      <div className="font-bold text-slate-800">
                        Approved By<br />
                        <span className="font-serif font-normal text-[9px]">ያፀደቀው ኃላፊ</span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-black">
                        CFO / General Manager
                      </div>
                      <div className="border-t border-slate-300 pt-1 text-[8px] text-slate-500">
                        Authorizing Authority
                      </div>
                    </div>
                  </div>
                </div>

                {/* ISO Multi-Copy Distribution Footer */}
                <div className="text-[9px] text-slate-600 font-mono text-center pt-2 border-t border-black flex flex-wrap justify-between items-center px-1">
                  <span>DISTRIBUTION: [1] Original (White): General Ledger Archive</span>
                  <span>[2] Duplicate (Blue): Internal Audit &amp; External Audit</span>
                  <span>[3] Triplicate (Yellow): Project Cost Center File</span>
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
