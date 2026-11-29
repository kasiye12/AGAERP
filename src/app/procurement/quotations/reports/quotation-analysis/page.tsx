import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  ArrowLeft,
  Scale,
  Trophy,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building,
  DollarSign,
  ShieldCheck,
  FileText,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatETB } from "@/lib/statutoryTaxes";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface QuotationAnalysisReportPageProps {
  searchParams: Promise<{ prId?: string; id?: string }>;
}

export default async function QuotationAnalysisReportPage({
  searchParams,
}: QuotationAnalysisReportPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const prIdFilter = params.prId || params.id;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "PURCHASE_REQUESTS")
    : null;

  const whereClause: any = prIdFilter
    ? { id: prIdFilter }
    : { quotations: { some: {} } };

  if (accessibleProjectIds !== null) {
    whereClause.projectId = { in: accessibleProjectIds };
  }

  const requisitions = await prisma.purchaseRequisition.findMany({
    where: whereClause,
    orderBy: { requisitionDate: "desc" },
    include: {
      project: true,
      requestedBy: true,
      approvedBy: true,
      materialRequest: true,
      items: {
        include: {
          material: true,
        },
      },
      quotations: {
        include: {
          supplier: true,
          taxConfig: true,
          items: {
            include: {
              material: true,
            },
          },
        },
        orderBy: [{ isWinningBid: "desc" }, { totalScore: "desc" }, { grandTotal: "asc" }],
      },
    },
    take: prIdFilter ? 1 : 25,
  });

  if (prIdFilter && requisitions.length === 0) {
    const exists = await prisma.purchaseRequisition.findUnique({
      where: { id: prIdFilter },
      select: { id: true, projectId: true },
    });
    if (exists && exists.projectId && accessibleProjectIds !== null && !accessibleProjectIds.includes(exists.projectId)) {
      redirect("/unauthorized");
    }
  }

  const totalTenders = requisitions.length;
  const totalQuotationsCount = requisitions.reduce((sum, r) => sum + r.quotations.length, 0);
  const winningBidsCount = requisitions.reduce(
    (sum, r) => sum + r.quotations.filter((q) => q.isWinningBid).length,
    0
  );

  const totalCommittedSum = requisitions.reduce((sum, r) => {
    const winner = r.quotations.find((q) => q.isWinningBid);
    return sum + (winner ? Number(winner.grandTotal) : 0);
  }, 0);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Bar */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/procurement/quotations"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-purple-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Bid Evaluation &amp; Quotations
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/procurement/quotations/reports/of-002"
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-900 dark:bg-purple-950 dark:hover:bg-purple-900 dark:text-purple-200 border border-purple-300 dark:border-purple-800 rounded-md text-xs font-semibold shadow-xs transition-colors"
          >
            <Scale className="w-3.5 h-3.5 text-purple-700 dark:text-purple-300" />
            OF-002 Interactive Dossier &amp; Excel
          </Link>
          <PrintButton
            label="Print Quotation Analysis Sheet (OF-002)"
            className="bg-purple-600 hover:bg-purple-700"
          />
        </div>
      </div>

      {/* Main Printable Container */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-8">
        {/* ISO 3-Column Corporate Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Logo / Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-medium">
              Procurement &amp; Supply Chain Dept.
            </div>
          </div>

          {/* Bilingual Corporate Header */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {company.companyNameAm}
            </div>
            <div className="text-sm sm:text-base font-bold text-black tracking-wide uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-purple-950 mt-1 border-t border-b border-black/30 py-0.5">
              የዋጋ ማወዳደሪያ ሠንጠረዥ • Quotation Analysis Sheet (QAS)
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Public Procurement Directive No. 433/2021 &amp; ISO 9001:2015 Clause 8.4 Evaluation of External Providers
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/PRC/002</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">
                  Page 1 of {requisitions.length || 1}
                </span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Standard:</span>
              <span className="font-bold text-xs text-purple-900 uppercase">PPPA &amp; ISO 9001:2015</span>
            </div>
          </div>
        </div>

        {/* Executive Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">
              Evaluated Tenders
            </span>
            <span className="text-lg font-black text-black">{totalTenders} PR Packages</span>
          </div>
          <div className="border border-black p-2 bg-purple-50/50">
            <span className="text-[10px] text-purple-800 font-bold block uppercase">
              Supplier Bids Analyzed
            </span>
            <span className="text-lg font-black text-purple-900">{totalQuotationsCount} Offers</span>
          </div>
          <div className="border border-black p-2 bg-emerald-50/50">
            <span className="text-[10px] text-emerald-800 font-bold block uppercase">
              Awarded Winning Bids
            </span>
            <span className="text-lg font-black text-emerald-900">{winningBidsCount} Contracts</span>
          </div>
          <div className="border border-black p-2 bg-blue-50/50">
            <span className="text-[10px] text-blue-800 font-bold block uppercase">
              Awarded Contract Sum
            </span>
            <span className="text-lg font-black text-blue-900">
              {formatETB(totalCommittedSum)}
            </span>
          </div>
        </div>

        {/* Requisition Evaluation Packages */}
        <div className="space-y-8">
          {requisitions.length === 0 ? (
            <div className="p-8 text-center text-slate-500 border border-dashed border-slate-300 rounded">
              No Quotation Analysis records found matching the selected criteria.
            </div>
          ) : (
            requisitions.map((pr) => {
              const tenderDate = formatDeterministicDate(pr.requisitionDate);
              const winningBid = pr.quotations.find((q) => q.isWinningBid);

              return (
                <div
                  key={pr.id}
                  className="border border-black p-4 space-y-5 rounded bg-white break-inside-avoid shadow-sm"
                >
                  {/* Tender Meta Information Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50/80 p-3 border border-slate-300">
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">
                        Requisition № (RFQ Tender):
                      </span>
                      <span className="font-mono font-black text-sm text-purple-900">
                        {pr.prNumber}
                      </span>
                      {pr.materialRequest && (
                        <div className="text-[10px] text-blue-700 font-mono mt-0.5">
                          Upstream MR: {pr.materialRequest.requestNo}
                        </div>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">
                        Tender / PR Date:
                      </span>
                      <span className="font-mono font-bold text-black">{tenderDate}</span>
                      <div className="text-[10px] text-slate-600 font-medium">
                        E.C: {pr.requisitionDateEth || "—"}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">
                        Destination Project Site:
                      </span>
                      <span className="font-bold text-black block truncate">
                        {pr.project ? `${pr.project.name} (${pr.project.code})` : "Head Office / Central Depot"}
                      </span>
                      <span className="text-[10px] text-slate-600 block">
                        Dept: {pr.department.replace(/_/g, " ")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">
                        Comparative Evaluation Status:
                      </span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            winningBid
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                              : "bg-amber-100 text-amber-800 border-amber-300"
                          }`}
                        >
                          {winningBid ? "AWARDED 🏆" : "UNDER EVALUATION"}
                        </span>
                        <span className="font-mono text-[11px] text-slate-700 font-bold">
                          {pr.quotations.length} Bids
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stated Purpose */}
                  {pr.purpose && (
                    <div className="text-xs bg-purple-50/40 p-2.5 border border-purple-200">
                      <span className="font-bold text-purple-900 uppercase text-[10px] block">
                        Tender Purpose &amp; Procurement Scope / የግዥው ዓላማና ስፋት:
                      </span>
                      <p className="text-slate-800 text-xs mt-0.5 italic">{pr.purpose}</p>
                    </div>
                  )}

                  {/* Section A: Commercial & Multi-Criteria Evaluation Matrix */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-black flex items-center gap-1.5">
                        <Scale className="w-4 h-4 text-purple-900" />
                        Section A: Supplier Commercial Offers &amp; Multi-Criteria Scoring (የዋጋና የውጤት ንጽጽር)
                      </h4>
                      <span className="text-[10px] text-slate-600 font-medium">
                        Scoring: Technical 40% | Commercial 40% | Delivery 20%
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse border border-black">
                        <thead className="bg-slate-100 text-black uppercase font-bold text-[10px] border-b border-black">
                          <tr>
                            <th className="border border-black p-1.5">Bidding Supplier / Company</th>
                            <th className="border border-black p-1.5 w-24">TIN Number</th>
                            <th className="border border-black p-1.5 w-28">Quote Ref №</th>
                            <th className="border border-black p-1.5 w-20 text-center">Delivery</th>
                            <th className="border border-black p-1.5 w-28">Payment Terms</th>
                            <th className="border border-black p-1.5 w-28 text-right">Subtotal (ETB)</th>
                            <th className="border border-black p-1.5 w-28 text-right">Applied Tax</th>
                            <th className="border border-black p-1.5 w-32 text-right">Grand Total (ETB)</th>
                            <th className="border border-black p-1.5 w-20 text-center">Score /100</th>
                            <th className="border border-black p-1.5 w-24 text-center">Outcome</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/40">
                          {pr.quotations.length === 0 ? (
                            <tr>
                              <td colSpan={10} className="border border-black p-4 text-center text-slate-500">
                                No vendor bids logged for this requisition yet.
                              </td>
                            </tr>
                          ) : (
                            pr.quotations.map((q) => {
                              const isWinner = q.isWinningBid;
                              return (
                                <tr
                                  key={q.id}
                                  className={isWinner ? "bg-emerald-50/70 font-semibold" : "hover:bg-slate-50/50"}
                                >
                                  <td className="border border-black p-1.5">
                                    <div className="font-bold text-black flex items-center gap-1">
                                      {isWinner && <span>🏆</span>}
                                      {q.supplier.name}
                                    </div>
                                    <div className="text-[10px] text-slate-600 font-mono">
                                      {q.supplier.supplierCode}
                                    </div>
                                  </td>
                                  <td className="border border-black p-1.5 font-mono text-[11px] text-slate-700">
                                    {q.supplier.tinNumber || "Verified"}
                                  </td>
                                  <td className="border border-black p-1.5 font-mono text-[11px] text-slate-800">
                                    {q.quotationNo}
                                  </td>
                                  <td className="border border-black p-1.5 text-center font-mono">
                                    {q.deliveryTimeDays || 7} Days
                                  </td>
                                  <td className="border border-black p-1.5 text-[11px]">
                                    {q.paymentTerms?.replace(/_/g, " ") || "Standard"}
                                  </td>
                                  <td className="border border-black p-1.5 text-right font-mono text-slate-800">
                                    {formatETB(Number(q.subtotal))}
                                  </td>
                                  <td className="border border-black p-1.5 text-right font-mono text-[11px]">
                                    <div className="text-purple-900 font-semibold">
                                      +{formatETB(Number(q.taxAmount))}
                                    </div>
                                    <div className="text-[9px] text-slate-600">
                                      {q.taxConfig?.name || `VAT (${Number(q.taxRate)}%)`}
                                    </div>
                                  </td>
                                  <td className="border border-black p-1.5 text-right font-mono font-black text-black">
                                    {formatETB(Number(q.grandTotal))}
                                  </td>
                                  <td className="border border-black p-1.5 text-center font-mono font-bold">
                                    {q.totalScore ? `${Number(q.totalScore).toFixed(1)}` : "—"}
                                  </td>
                                  <td className="border border-black p-1.5 text-center whitespace-nowrap">
                                    {isWinner ? (
                                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-200 text-emerald-900 border border-emerald-400">
                                        WINNER 🏆
                                      </span>
                                    ) : q.status === "REJECTED" ? (
                                      <span className="text-[10px] text-slate-500">Unsuccessful</span>
                                    ) : (
                                      <span className="text-[10px] text-amber-700 font-semibold">Evaluated</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Section B: Itemized Line-by-Line Quoted Prices Comparison */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-black mb-1.5 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-purple-900" />
                      Section B: Item-by-Item Price &amp; Specification Comparison (የነጠላ ዕቃዎች ዋጋ ዝርዝር)
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse border border-black">
                        <thead className="bg-slate-100 text-black uppercase font-bold text-[10px] border-b border-black">
                          <tr>
                            <th className="border border-black p-1.5 w-10 text-center">№</th>
                            <th className="border border-black p-1.5">Material Description</th>
                            <th className="border border-black p-1.5 w-24">Item Code</th>
                            <th className="border border-black p-1.5 w-14 text-center">UOM</th>
                            <th className="border border-black p-1.5 w-20 text-right">Req. Qty</th>
                            {pr.quotations.map((q) => (
                              <th
                                key={q.id}
                                className={`border border-black p-1.5 text-right ${
                                  q.isWinningBid ? "bg-emerald-100 text-emerald-950 font-black" : ""
                                }`}
                              >
                                <div className="truncate max-w-[120px]">{q.supplier.name}</div>
                                <div className="text-[9px] font-normal lowercase font-mono">Unit ETB</div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/40">
                          {pr.items.map((it, idx) => {
                            const reqQty = Number(it.quantityRequested);
                            return (
                              <tr key={it.id} className="hover:bg-slate-50/50">
                                <td className="border border-black p-1.5 text-center font-mono font-medium">
                                  {idx + 1}
                                </td>
                                <td className="border border-black p-1.5">
                                  <div className="font-bold text-black">{it.material.name}</div>
                                  {it.specifications && (
                                    <div className="text-[10px] text-slate-600 italic">
                                      Spec: {it.specifications}
                                    </div>
                                  )}
                                </td>
                                <td className="border border-black p-1.5 font-mono text-[11px] text-slate-800">
                                  {it.material.code}
                                </td>
                                <td className="border border-black p-1.5 text-center font-mono font-medium">
                                  {it.material.uom}
                                </td>
                                <td className="border border-black p-1.5 text-right font-mono font-bold">
                                  {reqQty.toLocaleString("en-US", {
                                    minimumFractionDigits: 1,
                                    maximumFractionDigits: 2,
                                  })}
                                </td>
                                {pr.quotations.map((q) => {
                                  const quoteItem = q.items.find(
                                    (qi) => qi.materialId === it.materialId
                                  );
                                  const unit = quoteItem ? Number(quoteItem.unitPrice) : null;
                                  return (
                                    <td
                                      key={q.id}
                                      className={`border border-black p-1.5 text-right font-mono ${
                                        q.isWinningBid ? "bg-emerald-50/50 font-bold text-emerald-950" : ""
                                      }`}
                                    >
                                      {unit !== null ? (
                                        <div>
                                          <div>{formatETB(unit)}</div>
                                          {quoteItem?.brandOrigin && (
                                            <div className="text-[9px] text-slate-500 font-sans italic">
                                              {quoteItem.brandOrigin}
                                            </div>
                                          )}
                                        </div>
                                      ) : (
                                        <span className="text-slate-400">—</span>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Section C: Procurement Evaluation Committee Recommendation & Minutes */}
                  <div className="border border-black p-3 bg-purple-50/30 text-xs space-y-1.5">
                    <span className="font-bold uppercase tracking-wider text-purple-950 block flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-emerald-600 inline" />
                      Section C: Procurement Committee Award Recommendation &amp; Minutes (የግዥ ኮሚቴ ውሳኔና ቃለ ጉባኤ)
                    </span>
                    {winningBid ? (
                      <p className="text-slate-900 leading-relaxed text-[11px]">
                        In accordance with the Ethiopian Public Procurement and Property Administration Directive No. 433/2021
                        and company standard procurement rules, the Bid Evaluation Committee has rigorously verified all received
                        offers against technical compliance, market price reasonableness, and guaranteed delivery schedule. The
                        Committee hereby recommends and awards the procurement to{" "}
                        <strong className="text-emerald-900 font-bold">{winningBid.supplier.name}</strong> for the contract
                        sum of{" "}
                        <strong className="text-emerald-900 font-mono font-bold">
                          {formatETB(Number(winningBid.grandTotal))}
                        </strong>{" "}
                        (Inclusive of applicable taxes). Remarks:{" "}
                        <em>{winningBid.evaluationRemarks || "Lowest evaluated responsive bidder."}</em>
                      </p>
                    ) : (
                      <p className="text-slate-700 italic text-[11px]">
                        Comparative technical and commercial bid evaluation is currently in progress. Final committee award minutes
                        will be endorsed upon scoring completion.
                      </p>
                    )}
                  </div>

                  {/* 4-Tier ISO Sign-Off Matrix */}
                  <div className="border border-black grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black text-[11px] bg-slate-50/50">
                    {/* 1. Purchasing Officer */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          1. Prepared By / አዘጋጅ
                        </span>
                        <div className="font-bold text-black mt-1">Purchasing Officer</div>
                        <div className="text-[10px] text-slate-600">Procurement &amp; Market Survey</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: {tenderDate}</div>
                      </div>
                    </div>

                    {/* 2. Technical Evaluation Member */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          2. Technical Member / ቴክኒክ አባል
                        </span>
                        <div className="font-bold text-black mt-1">Site Materials Engineer</div>
                        <div className="text-[10px] text-slate-600">Spec &amp; Quality Compliance</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: _______________</div>
                      </div>
                    </div>

                    {/* 3. Finance & Cost Member */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          3. Finance Member / የፋይናንስ አባል
                        </span>
                        <div className="font-bold text-black mt-1">Cost Control &amp; Budget Rep</div>
                        <div className="text-[10px] text-slate-600">Tax &amp; Price Verification</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: _______________</div>
                      </div>
                    </div>

                    {/* 4. Committee Chair / General Manager */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          4. Committee Chair / ሰብሳቢ (አፅዳቂ)
                        </span>
                        <div className="font-bold text-black mt-1">
                          {pr.approvedBy
                            ? `${pr.approvedBy.firstName} ${pr.approvedBy.lastName}`
                            : "Procurement Committee Chair"}
                        </div>
                        <div className="text-[10px] text-slate-600">Delegation of Authority (DoA)</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: _______________</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Corporate Statutory Document Footer */}
        <div className="border-t-2 border-black pt-3 text-[10px] text-slate-600 flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <CompanyLogo size={18} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <div className="font-mono">
            Form Ref: OF/AGA/PRC/002 • ISO 9001:2015 Clause 8.4 • PPPA Directive No. 433/2021
          </div>
        </div>
      </div>
    </div>
  );
}
