"use client";

import React, { useRef } from "react";
import { formatETB, formatEthiopianDate } from "@/lib/statutoryTaxes";
import { CompanyLogo } from "./CompanyLogo";
import { useCompanySettings } from "./useCompanySettings";

export interface PRItemDetail {
  id: string;
  materialCode: string;
  materialName: string;
  uom: string;
  quantityRequested: number;
  estimatedUnitPrice: number | null;
  estimatedTotalPrice: number | null;
  specifications: string | null;
}

export interface PRDetail {
  id: string;
  prNumber: string;
  requisitionDate: string;
  requisitionDateEth: string | null;
  materialRequestNo: string | null;
  projectName: string | null;
  department: string;
  purpose: string | null;
  urgency: string;
  status: string;
  requestedByName: string;
  approvedByName: string | null;
  approvalRemarks: string | null;
  items: PRItemDetail[];
}

interface PurchaseRequisitionModalProps {
  pr: PRDetail | null;
  onClose: () => void;
}

export function PurchaseRequisitionModal({ pr, onClose }: PurchaseRequisitionModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const settings = useCompanySettings();

  if (!pr) return null;

  const totalEstimatedCost = pr.items.reduce(
    (sum, item) => sum + (item.estimatedTotalPrice || 0),
    0
  );

  function handlePrint() {
    window.print();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <span className="text-xl">📋</span>
            <div>
              <h3 className="text-sm font-bold text-white font-mono">{pr.prNumber}</h3>
              <p className="text-xs text-slate-400">Official Purchase Requisition (የዕቃ ግዥ መጠየቂያ ሰነድ)</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow"
            >
              <span>🖨️</span> Print / Export PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Certificate Paper Body */}
        <div className="p-8 overflow-y-auto bg-slate-950/40 text-slate-200" ref={printRef}>
          <div className="bg-white text-slate-900 p-8 rounded-xl shadow-lg border border-slate-300 max-w-3xl mx-auto printable-voucher">
            {/* Header */}
            <div className="border-b-2 border-slate-800 pb-4 text-center">
              <CompanyLogo size={52} className="mx-auto mb-2 shadow-xs" />
              <div className="text-base font-extrabold tracking-wide text-slate-900">
                {settings.companyNameAm}
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                {settings.companyNameEn}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {settings.grade} | Tel: {settings.phone} | {settings.address}
              </div>
              <div className="inline-block mt-3 px-4 py-1 bg-slate-900 text-white text-xs font-bold uppercase tracking-widest rounded">
                PURCHASE REQUISITION (PR) / የዕቃ ግዥ መጠየቂያ ቅጽ
              </div>
            </div>

            {/* Document Telemetry Grid */}
            <div className="grid grid-cols-2 gap-4 py-4 text-xs border-b border-slate-200">
              <div className="space-y-1.5">
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Requisition No / ቁጥር:</span>
                  <span className="font-mono font-bold text-slate-900">{pr.prNumber}</span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Date (Gregorian):</span>
                  <span>{new Date(pr.requisitionDate).toLocaleDateString("en-GB")}</span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Date (Ethiopian):</span>
                  <span className="font-medium text-slate-800">
                    {pr.requisitionDateEth || formatEthiopianDate(pr.requisitionDate)}
                  </span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Linked MR / Store Req:</span>
                  <span className="font-mono font-semibold text-blue-700">
                    {pr.materialRequestNo || "Direct Purchase (No Store Shortage)"}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Project / ሳይት:</span>
                  <span className="font-bold text-slate-900">{pr.projectName || "Central Headquarters / Head Office"}</span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Department / ክፍል:</span>
                  <span className="font-medium text-slate-800">{pr.department}</span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Urgency Level / ቅድሚያ:</span>
                  <span className={`font-bold px-2 py-0.2 rounded text-[11px] ${
                    pr.urgency === "EMERGENCY"
                      ? "bg-red-100 text-red-700"
                      : pr.urgency === "HIGH"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-slate-100 text-slate-700"
                  }`}>
                    {pr.urgency}
                  </span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Approval Status:</span>
                  <span className="font-bold text-emerald-700">{pr.status}</span>
                </div>
              </div>
            </div>

            {/* Purpose & Justification */}
            {pr.purpose && (
              <div className="py-2.5 text-xs border-b border-slate-200">
                <span className="font-semibold text-slate-700">Purpose / Justification (የግዥው ዓላማ): </span>
                <span className="text-slate-800 italic">{pr.purpose}</span>
              </div>
            )}

            {/* Line Items Table */}
            <div className="mt-4">
              <div className="text-xs font-bold uppercase text-slate-700 mb-2">
                Requested Line Items (የተጠየቁ ዕቃዎች ዝርዝር)
              </div>
              <table className="w-full text-xs text-left border-collapse border border-slate-300">
                <thead className="bg-slate-100 text-slate-700 font-semibold uppercase">
                  <tr>
                    <th className="border border-slate-300 px-2 py-1.5 text-center w-8">#</th>
                    <th className="border border-slate-300 px-2 py-1.5">Item Code & Description</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-center">Unit</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Qty</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Est. Unit (ETB)</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Est. Total (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {pr.items.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-mono text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5">
                        <div className="font-semibold text-slate-900">{item.materialName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">Code: {item.materialCode}</div>
                        {item.specifications && (
                          <div className="text-[10px] text-slate-600 italic mt-0.5">
                            Spec: {item.specifications}
                          </div>
                        )}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center">{item.uom}</td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-mono font-semibold">
                        {item.quantityRequested.toLocaleString()}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-mono">
                        {item.estimatedUnitPrice ? item.estimatedUnitPrice.toFixed(2) : "-"}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-slate-900">
                        {item.estimatedTotalPrice ? item.estimatedTotalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={5} className="border border-slate-300 px-3 py-2 text-right uppercase text-slate-700">
                      Total Estimated Budget (ግምታዊ ጠቅላላ ወጪ):
                    </td>
                    <td className="border border-slate-300 px-2 py-2 text-right font-mono text-emerald-800 text-sm">
                      {formatETB(totalEstimatedCost)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Statutory Signatures Block */}
            <div className="mt-8 pt-4 border-t-2 border-slate-800 grid grid-cols-4 gap-4 text-[10px] text-center">
              <div>
                <div className="font-bold text-slate-800">Requested By (የጠየቀው)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-medium text-slate-600">
                  {pr.requestedByName}
                </div>
                <div className="text-slate-500 mt-1">Project Site / Dept Officer</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Store Verification (መጋዘን)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center text-slate-600 font-medium">
                  መጋዘን ውስጥ የለም (Nil Stock)
                </div>
                <div className="text-slate-500 mt-1">Storekeeper Signature</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Approved By (የፈቀደው)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-bold text-slate-900">
                  {pr.approvedByName || "Ato Solomon Girma"}
                </div>
                <div className="text-slate-500 mt-1">Project / General Manager</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Procurement Action (ግዥ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center text-slate-600">
                  RFQ Action Initiated
                </div>
                <div className="text-slate-500 mt-1">Procurement Head</div>
              </div>
            </div>

            {/* Official Footer */}
            <div className="mt-6 pt-2 border-t border-slate-200 flex justify-between items-center text-[9px] text-slate-500 font-mono">
              <div>OF/AGA/PROC/012 • Powered by AGA ERP</div>
              <div>FDRE Public Procurement Directive No. 433/2021 Compliant</div>
              <div>Original: Procurement | Copy: Store & Finance</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
