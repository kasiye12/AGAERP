"use client";

import { useState } from "react";
import Link from "next/link";
import { formatETB } from "@/lib/statutoryTaxes";
import { QuotationComparisonModal, QuotationComparisonData } from "@/components/common/QuotationComparisonModal";
import {
  NewQuotationModal,
  EvaluateBidModal,
  ViewQuotationModal,
  EditQuotationModal,
  DeleteQuotationModal,
  QuotationDetailModalData,
} from "./QuotationModals";
import { Eye, Edit3, Trash2 } from "lucide-react";

interface QuotationRowItem {
  id: string;
  quotationNo: string;
  prId: string;
  prNumber: string;
  projectName: string | null;
  department: string;
  supplierId: string;
  supplierName: string;
  supplierCode: string;
  supplierTin: string | null;
  quotationDate: string;
  deliveryTimeDays: number | null;
  paymentTerms: string | null;
  subtotal: number;
  taxConfigId: string | null;
  taxName: string;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  technicalScore: number | null;
  commercialScore: number | null;
  deliveryScore: number | null;
  totalScore: number | null;
  evaluationRemarks: string | null;
  isWinningBid: boolean;
  status: string;
  items: Array<{
    materialName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    brandOrigin: string | null;
  }>;
}

interface QuotationsClientViewProps {
  initialQuotations: QuotationRowItem[];
  purchaseRequisitions: Array<{
    id: string;
    prNumber: string;
    projectName: string | null;
    items: Array<{
      materialId: string;
      materialName: string;
      materialCode: string;
      uom: string;
      quantityRequested: number;
      estimatedUnitPrice: number | null;
    }>;
  }>;
  suppliers: Array<{ id: string; name: string; supplierCode: string; tinNumber: string | null }>;
  taxConfigs: Array<{ id: string; code: string; name: string; rate: number; taxType: string }>;
  preselectedPrId?: string | null;
}

export function QuotationsClientView({
  initialQuotations,
  purchaseRequisitions,
  suppliers,
  taxConfigs,
  preselectedPrId,
}: QuotationsClientViewProps) {
  const [quotes] = useState<QuotationRowItem[]>(initialQuotations);
  const [search, setSearch] = useState("");
  const [isNewModalOpen, setIsNewModalOpen] = useState(Boolean(preselectedPrId));
  const [evaluatingQuote, setEvaluatingQuote] = useState<QuotationRowItem | null>(null);
  const [matrixData, setMatrixData] = useState<QuotationComparisonData | null>(null);
  const [viewingQuote, setViewingQuote] = useState<QuotationDetailModalData | null>(null);
  const [editingQuote, setEditingQuote] = useState<QuotationDetailModalData | null>(null);
  const [deletingQuote, setDeletingQuote] = useState<{ id: string; quotationNo: string; supplierName: string; isWinningBid: boolean; grandTotal: number } | null>(null);

  // Group quotations by PR
  const groupedByPR: Record<string, QuotationRowItem[]> = {};
  for (const q of quotes) {
    if (!groupedByPR[q.prId]) {
      groupedByPR[q.prId] = [];
    }
    groupedByPR[q.prId].push(q);
  }

  const prIds = Object.keys(groupedByPR);

  const winningAwardsCount = quotes.filter((q) => q.isWinningBid).length;
  const pendingEvaluationCount = quotes.filter((q) => q.status === "PENDING_EVALUATION").length;

  function openComparisonMatrix(prId: string) {
    const prQuotes = groupedByPR[prId] || [];
    if (prQuotes.length === 0) return;

    const first = prQuotes[0];
    setMatrixData({
      prNumber: first.prNumber,
      projectName: first.projectName,
      department: first.department,
      requisitionDate: first.quotationDate,
      quotations: prQuotes.map((q) => ({
        id: q.id,
        quotationNo: q.quotationNo,
        supplierName: q.supplierName,
        supplierCode: q.supplierCode,
        supplierTin: q.supplierTin,
        quotationDate: q.quotationDate,
        deliveryTimeDays: q.deliveryTimeDays,
        paymentTerms: q.paymentTerms,
        subtotal: q.subtotal,
        taxName: q.taxName,
        taxRate: q.taxRate,
        taxAmount: q.taxAmount,
        grandTotal: q.grandTotal,
        technicalScore: q.technicalScore,
        commercialScore: q.commercialScore,
        deliveryScore: q.deliveryScore,
        totalScore: q.totalScore,
        isWinningBid: q.isWinningBid,
        status: q.status,
        evaluationRemarks: q.evaluationRemarks,
        items: q.items,
      })),
    });
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 text-2xl">
              ⚖️
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">
                Request for Quotations (RFQ) & 3-Way Bid Evaluation
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                የዋጋ ማቅረቢያዎችና የአቅራቢዎች ንጽጽር ግምገማ (በግዥ መመሪያ ቁጥር 433/2013 መሠረት)
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2 max-w-2xl">
            Step 3 in Ethiopian Enterprise P2P Flow. Solicit competitive bids from at least 3 approved vendors, compare commercial offers
            with admin-configured tax types, grade technical and delivery capability, and award winning quotation for PO generation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/procurement/quotations/reports/of-002"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold border border-purple-500 transition-colors shadow-sm"
            title="Official OF-002 Quotation Analysis & Comparative Bid Evaluation Dossier"
          >
            <span>⚖️</span>
            <span>OF-002 QA Dossier &amp; Excel</span>
          </Link>

          <Link
            href="/procurement/quotations/reports/quotation-analysis"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-colors shadow-sm"
            title="Official Quotation Analysis Sheet Engine (OF/AGA/PRC/002)"
          >
            <span>🖨️</span>
            <span>Official QAS Report (OF-002)</span>
          </Link>

          <button
            onClick={() => setIsNewModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-purple-600/20 whitespace-nowrap"
          >
            <span>＋</span> Record Supplier Bid / Quote
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Total Quotations Received</div>
          <div className="text-2xl font-bold text-white mt-1">{quotes.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">Across {prIds.length} competitive tenders</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Winning Awards</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{winningAwardsCount}</div>
          <div className="text-[11px] text-emerald-400/80 mt-1">Approved for Purchase Order (PO)</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Pending Evaluation</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">{pendingEvaluationCount}</div>
          <div className="text-[11px] text-amber-400/80 mt-1">Awaiting committee scoring</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="text-xs font-medium text-slate-400">Admin Tax Types</div>
          <div className="text-2xl font-bold text-purple-400 mt-1">{taxConfigs.length}</div>
          <div className="text-[11px] text-purple-400 mt-1">VAT, TOT, Withholding rules</div>
        </div>
      </div>

      {/* Official Quotation Analysis Sheet (QAS) Banner */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 text-white p-5 rounded-2xl shadow-sm border border-purple-900/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-amber-400 text-purple-950 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded font-mono">
              PPPA &amp; ISO 9001:2015
            </span>
            <span className="text-xs font-bold text-purple-200 uppercase tracking-wider">
              Official Bid Evaluation &amp; Quotation Analysis Suite
            </span>
          </div>
          <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
            የዋጋ ማወዳደሪያ ሠንጠረዥ • Quotation Analysis Sheet (OF/AGA/PRC/002)
          </h2>
          <p className="text-xs text-purple-200/80 max-w-2xl">
            Compliant 3-column ISO bounded corporate analysis engine featuring multi-vendor comparative pricing, 40/40/20 multi-criteria scoring, statutory Ethiopian tax computation, and 4-tier procurement evaluation committee award minutes.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/procurement/quotations/reports/quotation-analysis"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl transition shadow-sm"
          >
            <span>🖨️</span>
            <span>Open QAS Engine</span>
          </Link>
        </div>
      </div>

      {/* PR Tender Groups */}
      <div className="space-y-6">
        {prIds.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 p-12 rounded-2xl text-center text-slate-500">
            No supplier quotations recorded yet. Select an approved Purchase Requisition to solicit bids.
          </div>
        ) : (
          prIds.map((prId) => {
            const prQuotes = groupedByPR[prId];
            const first = prQuotes[0];
            const winningQuote = prQuotes.find((q) => q.isWinningBid);

            return (
              <div
                key={prId}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl"
              >
                {/* PR Group Header */}
                <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white text-base">{first.prNumber}</span>
                      <span className="text-xs text-slate-400">|</span>
                      <span className="text-xs font-semibold text-slate-300">{first.projectName || "Central Depot"}</span>
                      <span className="text-xs text-slate-400">({first.department})</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {prQuotes.length} competing supplier offer{prQuotes.length > 1 ? "s" : ""} received under this requisition
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/procurement/quotations/reports/quotation-analysis?prId=${prId}`}
                      className="px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                      title="Print Official Document OF/AGA/PRC/002 for this Tender"
                    >
                      <span>🖨️</span> Print QAS (OF-002)
                    </Link>

                    <button
                      onClick={() => openComparisonMatrix(prId)}
                      className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <span>⚖️</span> Compare 3-Way Matrix & Minutes
                    </button>

                    {winningQuote && (
                      <Link
                        href={`/procurement/orders?quotationId=${winningQuote.id}`}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
                      >
                        <span>🛒</span> Issue PO ({winningQuote.supplierName})
                      </Link>
                    )}
                  </div>
                </div>

                {/* Competing Bids Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/40 text-slate-400 uppercase font-mono tracking-wider text-[11px]">
                      <tr>
                        <th className="px-4 py-2.5">Supplier / Bidder</th>
                        <th className="px-4 py-2.5">Quote Ref & Terms</th>
                        <th className="px-4 py-2.5 text-center">Delivery</th>
                        <th className="px-4 py-2.5 text-right">Subtotal</th>
                        <th className="px-4 py-2.5 text-right">Applied Tax</th>
                        <th className="px-4 py-2.5 text-right">Grand Total (ETB)</th>
                        <th className="px-4 py-2.5 text-center">Score</th>
                        <th className="px-4 py-2.5 text-center">Status</th>
                        <th className="px-4 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-300">
                      {prQuotes.map((q) => (
                        <tr
                          key={q.id}
                          className={
                            q.isWinningBid
                              ? "bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors"
                              : "hover:bg-slate-800/30 transition-colors"
                          }
                        >
                          <td className="px-4 py-3">
                            <div className="font-bold text-white flex items-center gap-1.5">
                              {q.isWinningBid && <span>🏆</span>}
                              {q.supplierName}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                              {q.supplierCode} | TIN: {q.supplierTin || "Verified"}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px]">
                            <div className="text-slate-200">{q.quotationNo}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {q.paymentTerms?.replace(/_/g, " ")}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <span className="font-semibold text-slate-200">{q.deliveryTimeDays || 7}</span> Days
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-slate-300">
                            {formatETB(q.subtotal)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[11px]">
                            <div className="text-emerald-400 font-medium">+{formatETB(q.taxAmount)}</div>
                            <div className="text-[10px] text-slate-400">
                              {q.taxName} ({q.taxRate}%)
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-white text-sm whitespace-nowrap">
                            {formatETB(q.grandTotal)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {q.totalScore ? (
                              <div className="font-mono font-bold text-blue-400">
                                {q.totalScore.toFixed(1)}/100
                              </div>
                            ) : (
                              <span className="text-slate-500 text-[10px]">Unscored</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            {q.isWinningBid ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                                AWARD WINNER
                              </span>
                            ) : q.status === "REJECTED" ? (
                              <span className="px-2 py-0.5 rounded text-[10px] text-slate-500 bg-slate-800">
                                Unsuccessful
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingQuote(q)}
                                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
                                title="View Quotation Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setEditingQuote(q)}
                                className="p-1.5 text-slate-400 hover:text-amber-400 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                                title="Edit Quotation Offer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setDeletingQuote({
                                    id: q.id,
                                    quotationNo: q.quotationNo,
                                    supplierName: q.supplierName,
                                    isWinningBid: q.isWinningBid,
                                    grandTotal: q.grandTotal,
                                  })
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                                title="Delete Quotation"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>

                              {!q.isWinningBid ? (
                                <button
                                  type="button"
                                  onClick={() => setEvaluatingQuote(q)}
                                  className="px-2.5 py-1 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                >
                                  Evaluate ⚖️
                                </button>
                              ) : (
                                <Link
                                  href={`/procurement/orders?quotationId=${q.id}`}
                                  className="px-2.5 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-semibold transition-colors"
                                >
                                  Issue PO 🛒
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modals */}
      <NewQuotationModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        purchaseRequisitions={purchaseRequisitions}
        suppliers={suppliers}
        taxConfigs={taxConfigs}
        preselectedPrId={preselectedPrId}
      />

      <EvaluateBidModal
        quote={evaluatingQuote}
        onClose={() => setEvaluatingQuote(null)}
      />

      <ViewQuotationModal
        quote={viewingQuote}
        onClose={() => setViewingQuote(null)}
      />

      <EditQuotationModal
        quote={editingQuote}
        suppliers={suppliers}
        taxConfigs={taxConfigs}
        onClose={() => setEditingQuote(null)}
      />

      <DeleteQuotationModal
        quote={deletingQuote}
        onClose={() => setDeletingQuote(null)}
      />

      <QuotationComparisonModal
        data={matrixData}
        onClose={() => setMatrixData(null)}
      />
    </div>
  );
}
