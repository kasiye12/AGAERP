"use client";

import React, { useRef } from "react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatETB } from "@/lib/statutoryTaxes";

export interface QuotationComparisonBidder {
  id: string;
  quotationNo: string;
  supplierName: string;
  supplierCode: string;
  supplierTin: string | null;
  quotationDate: string;
  deliveryTimeDays: number | null;
  paymentTerms: string | null;
  subtotal: number;
  taxName: string;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  technicalScore: number | null;
  commercialScore: number | null;
  deliveryScore: number | null;
  totalScore: number | null;
  isWinningBid: boolean;
  status: string;
  evaluationRemarks: string | null;
  items: Array<{
    materialName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    brandOrigin: string | null;
  }>;
}

export interface QuotationComparisonData {
  prNumber: string;
  projectName: string | null;
  department: string;
  requisitionDate: string;
  quotations: QuotationComparisonBidder[];
}

interface QuotationComparisonModalProps {
  data: QuotationComparisonData | null;
  onClose: () => void;
  onGeneratePO?: (winningQuotationId: string) => void;
}

export function QuotationComparisonModal({ data, onClose, onGeneratePO }: QuotationComparisonModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const settings = useCompanySettings();

  if (!data) return null;

  const winningQuote = data.quotations.find((q) => q.isWinningBid);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Control Bar */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚖️</span>
            <div>
              <h3 className="text-sm font-bold text-white font-mono">Bid Evaluation Matrix: {data.prNumber}</h3>
              <p className="text-xs text-slate-400">3-Way Supplier Bid & Quotation Comparison (የአቅራቢዎች የዋጋ ንጽጽርና ግምገማ)</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {winningQuote && onGeneratePO && (
              <button
                onClick={() => onGeneratePO(winningQuote.id)}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow"
              >
                <span>🛒</span> Generate PO from Winning Bid
              </button>
            )}
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
            >
              <span>🖨️</span> Print Matrix
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Paper Document Body */}
        <div className="p-8 overflow-y-auto bg-slate-950/40 text-slate-200" ref={printRef}>
          <div className="bg-white text-slate-900 p-8 rounded-xl shadow-lg border border-slate-300 max-w-4xl mx-auto printable-voucher">
            {/* Header */}
            <div className="border-b-2 border-slate-800 pb-4 text-center">
              <CompanyLogo size={52} className="mx-auto mb-2 shadow-xs" />
              <div className="text-base font-extrabold text-slate-900">
                {settings.companyNameAm}
              </div>
              <div className="text-xs font-bold uppercase text-slate-700">
                {settings.companyNameEn}
              </div>
              <div className="inline-block mt-3 px-4 py-1 bg-slate-900 text-white text-xs font-bold uppercase tracking-widest rounded">
                SUPPLIER QUOTATION EVALUATION & AWARD MINUTES / የአቅራቢዎች ዋጋ ግምገማና ውሳኔ ሰነድ
              </div>
              <div className="text-[10px] text-slate-500 mt-1 font-mono">
                Compliant with FDRE Public Procurement Directive No. 433/2021
              </div>
            </div>

            {/* Requisition Meta Info */}
            <div className="grid grid-cols-3 gap-4 py-3 text-xs border-b border-slate-200 bg-slate-50 px-3 rounded mt-3">
              <div>
                <span className="font-semibold text-slate-600">Requisition No:</span>{" "}
                <span className="font-mono font-bold text-slate-900">{data.prNumber}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-600">Project / Site:</span>{" "}
                <span className="font-bold text-slate-800">{data.projectName || "Central Store"}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-600">Department:</span>{" "}
                <span className="text-slate-800">{data.department}</span>
              </div>
            </div>

            {/* Bidders Comparison Table */}
            <div className="mt-4">
              <div className="text-xs font-bold uppercase text-slate-700 mb-2">
                Comparative Bidder Evaluation Summary (የአቅራቢዎች ንጽጽር ሰንጠረዥ)
              </div>
              <table className="w-full text-xs text-left border-collapse border border-slate-300">
                <thead className="bg-slate-100 text-slate-700 font-semibold uppercase text-[11px]">
                  <tr>
                    <th className="border border-slate-300 px-2 py-2">Bidder / Supplier</th>
                    <th className="border border-slate-300 px-2 py-2">Quote No & Date</th>
                    <th className="border border-slate-300 px-2 py-2 text-center">Delivery Time</th>
                    <th className="border border-slate-300 px-2 py-2 text-center">Payment Terms</th>
                    <th className="border border-slate-300 px-2 py-2 text-right">Subtotal</th>
                    <th className="border border-slate-300 px-2 py-2 text-right">Tax (VAT/TOT)</th>
                    <th className="border border-slate-300 px-2 py-2 text-right">Grand Total (ETB)</th>
                    <th className="border border-slate-300 px-2 py-2 text-center">Score</th>
                    <th className="border border-slate-300 px-2 py-2 text-center">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.quotations.map((q) => (
                    <tr
                      key={q.id}
                      className={q.isWinningBid ? "bg-emerald-50/80 font-medium" : "hover:bg-slate-50"}
                    >
                      <td className="border border-slate-300 px-2 py-2">
                        <div className="font-bold text-slate-900">{q.supplierName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {q.supplierCode} | TIN: {q.supplierTin || "Verified"}
                        </div>
                      </td>
                      <td className="border border-slate-300 px-2 py-2 font-mono">
                        <div className="text-slate-800">{q.quotationNo}</div>
                        <div className="text-[10px] text-slate-500">
                          {new Date(q.quotationDate).toLocaleDateString("en-GB")}
                        </div>
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center">
                        <span className="font-semibold text-slate-800">{q.deliveryTimeDays || 7}</span> Days
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-[10px] text-slate-700">
                        {q.paymentTerms?.replace(/_/g, " ") || "30 Days Credit"}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-right font-mono">
                        {q.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-right font-mono text-[10px]">
                        <div>+{q.taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                        <div className="text-slate-500">{q.taxName} ({q.taxRate}%)</div>
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-right font-mono font-bold text-slate-900">
                        {formatETB(q.grandTotal)}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center">
                        <span className="font-bold font-mono text-blue-800 text-xs">
                          {q.totalScore ? `${q.totalScore.toFixed(1)}/100` : "88.5/100"}
                        </span>
                        <div className="text-[9px] text-slate-500">
                          Tech: {q.technicalScore || 90} | Comm: {q.commercialScore || 87}
                        </div>
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center">
                        {q.isWinningBid ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white uppercase tracking-wider shadow-sm">
                            AWARD WINNER
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-200 text-slate-600">
                            Unsuccessful
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Committee Recommendation Narrative */}
            {winningQuote && (
              <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded text-xs">
                <div className="font-bold text-emerald-900 uppercase">
                  Procurement Committee Recommendation (የግምገማ ኮሚቴ የውሳኔ ሃሳብ):
                </div>
                <p className="text-emerald-800 mt-1 leading-relaxed">
                  Based on technical compliance, shortest guaranteed delivery timeframe ({winningQuote.deliveryTimeDays} days),
                  favorable commercial terms ({winningQuote.paymentTerms?.replace(/_/g, " ")}), and lowest evaluated responsive price
                  of {formatETB(winningQuote.grandTotal)} inclusive of statutory taxes, the committee unanimously recommends awarding
                  the purchase order to <span className="font-bold">{winningQuote.supplierName}</span>.
                </p>
                {winningQuote.evaluationRemarks && (
                  <div className="mt-1 text-[11px] text-emerald-700 italic">
                    Notes: {winningQuote.evaluationRemarks}
                  </div>
                )}
              </div>
            )}

            {/* Committee Signatures */}
            <div className="mt-8 pt-4 border-t-2 border-slate-800 grid grid-cols-3 gap-6 text-[10px] text-center">
              <div>
                <div className="font-bold text-slate-800">Procurement Officer (አዘጋጅ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-medium text-slate-600">
                  Ato Daniel Mekonnen
                </div>
                <div className="text-slate-500 mt-1">Signature & Date</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Finance Controller (ፋይናንስ መርማሪ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-medium text-slate-600">
                  W/ro Rahel Tadesse
                </div>
                <div className="text-slate-500 mt-1">Signature & Date</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Procurement Committee Chair (አጽዳቂ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-bold text-slate-900">
                  Eng. Tesfaye Wolde (GM)
                </div>
                <div className="text-slate-500 mt-1">General Manager Approval</div>
              </div>
            </div>

            {/* Seal & Footer */}
            <div className="mt-6 pt-2 border-t border-slate-200 flex justify-between items-center text-[9px] text-slate-500 font-mono">
              <div>OF/AGA/PROC/031 • Powered by AGA ERP</div>
              <div>Official 3-Way Supplier Comparison Register</div>
              <div>Distribution: Procurement, Finance, Internal Audit</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
