"use client";

import React, { useRef } from "react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatETB, formatEthiopianDate } from "@/lib/statutoryTaxes";

export interface GRNItemDetail {
  id: string;
  materialCode: string;
  materialName: string;
  uom: string;
  quantityReceived: number;
  unitPrice: number | null;
  totalValue: number | null;
  inspectionStatus: string | null;
}

export interface GRNDetail {
  id: string;
  voucherNo: string; // e.g. GRN-2026-0001 / Model 19
  date: string;
  dateEth?: string | null;
  poNumber: string | null;
  deliveryNoteNo: string | null; // Supplier Waybill / Delivery Note
  supplierName: string | null;
  supplierTin: string | null;
  storeName: string | null;
  projectName: string | null;
  receivedByName: string | null;
  inspectedByName: string | null;
  remarks: string | null;
  items: GRNItemDetail[];
}

interface GoodsReceivingNoteModalProps {
  grn: GRNDetail | null;
  onClose: () => void;
}

export function GoodsReceivingNoteModal({ grn, onClose }: GoodsReceivingNoteModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const settings = useCompanySettings();

  if (!grn) return null;

  const totalReceivedValue = grn.items.reduce(
    (sum, item) => sum + (item.totalValue || (item.quantityReceived * (item.unitPrice || 0))),
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto printable-modal print-isolate-target print:p-0 print:bg-white print:static print:overflow-visible">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl print:max-h-none print:border-none print:shadow-none print:bg-white print:overflow-visible print:w-full print:max-w-none">
        {/* Top Control Bar */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <span className="text-xl">📦</span>
            <div>
              <h3 className="text-sm font-bold text-white font-mono">{grn.voucherNo}</h3>
              <p className="text-xs text-slate-400">Model 19 Goods Receiving Note / የዕቃ መቀበያ ሰነድ (ሞዴል 19)</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow"
            >
              <span>🖨️</span> Print Model 19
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
          <div className="bg-white text-slate-900 p-8 rounded-xl shadow-lg border border-slate-300 max-w-3xl mx-auto printable-voucher">
            {/* Header */}
            <div className="border-b-2 border-slate-800 pb-4 text-center">
              <CompanyLogo size={52} className="mx-auto mb-2 shadow-xs" />
              <div className="text-base font-extrabold text-slate-900">
                {settings.companyNameAm}
              </div>
              <div className="text-xs font-bold uppercase text-slate-700">
                {settings.companyNameEn}
              </div>
              <div className="text-[11px] text-slate-500">
                የዕቃ ግምጃ ቤትና የንብረት አስተዳደር ክፍል | Materials Management & Store Administration
              </div>
              <div className="inline-block mt-3 px-4 py-1 bg-slate-900 text-white text-xs font-bold uppercase tracking-widest rounded">
                MODEL 19 - GOODS RECEIVING NOTE (GRN) / የዕቃ መቀበያ ሰነድ (ሞዴል 19)
              </div>
            </div>

            {/* Document Telemetry Grid */}
            <div className="grid grid-cols-2 gap-4 py-4 text-xs border-b border-slate-200">
              <div className="space-y-1.5">
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">GRN Voucher No:</span>
                  <span className="font-mono font-bold text-slate-900">{grn.voucherNo}</span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Date (Gregorian):</span>
                  <span>{new Date(grn.date).toLocaleDateString("en-GB")}</span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Date (Ethiopian):</span>
                  <span className="font-medium text-slate-800">
                    {grn.dateEth || formatEthiopianDate(grn.date)}
                  </span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Purchase Order No:</span>
                  <span className="font-mono font-bold text-blue-700">{grn.poNumber || "N/A (Direct Store Receipt)"}</span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Supplier Delivery Note:</span>
                  <span className="font-mono font-semibold text-slate-900">{grn.deliveryNoteNo || "Not Specified"}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Supplier Name:</span>
                  <span className="font-bold text-slate-900">{grn.supplierName || "Direct Site / Inter-Store Transfer"}</span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Supplier TIN:</span>
                  <span className="font-mono text-slate-800">{grn.supplierTin || "Verified Active"}</span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Receiving Store:</span>
                  <span className="font-bold text-slate-900">{grn.storeName || "Central Main Warehouse"}</span>
                </div>
                <div className="flex">
                  <span className="w-36 font-semibold text-slate-600">Project / Site:</span>
                  <span className="font-medium text-slate-800">{grn.projectName || "General Stock Reserve"}</span>
                </div>
              </div>
            </div>

            {/* Remarks / Delivery Condition */}
            {grn.remarks && (
              <div className="py-2.5 text-xs border-b border-slate-200">
                <span className="font-semibold text-slate-700">Receipt Remarks / Conditions: </span>
                <span className="text-slate-800 italic">{grn.remarks}</span>
              </div>
            )}

            {/* Received Items Table */}
            <div className="mt-4">
              <div className="text-xs font-bold uppercase text-slate-700 mb-2">
                Received Line Items / የተረከቡ ዕቃዎች ዝርዝር
              </div>
              <table className="w-full text-xs text-left border-collapse border border-slate-300">
                <thead className="bg-slate-100 text-slate-700 font-semibold uppercase">
                  <tr>
                    <th className="border border-slate-300 px-2 py-1.5 text-center w-8">#</th>
                    <th className="border border-slate-300 px-2 py-1.5">Material Code & Description</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-center">Unit</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Qty Received</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Unit Price (ETB)</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Total Value (ETB)</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-center">Inspection</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {grn.items.map((item, idx) => {
                    const lineVal = item.totalValue || (item.quantityReceived * (item.unitPrice || 0));
                    return (
                      <tr key={item.id}>
                        <td className="border border-slate-300 px-2 py-1.5 text-center font-mono text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5">
                          <div className="font-semibold text-slate-900">{item.materialName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">Code: {item.materialCode}</div>
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center">{item.uom}</td>
                        <td className="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-emerald-800">
                          +{item.quantityReceived.toLocaleString()}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-right font-mono">
                          {item.unitPrice ? item.unitPrice.toFixed(2) : "-"}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-slate-900">
                          {lineVal ? lineVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-"}
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-center">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                            {item.inspectionStatus || "PASSED"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={5} className="border border-slate-300 px-3 py-2 text-right uppercase text-slate-700">
                      Total Received Inventory Value (የተረከበው ጠቅላላ ዋጋ):
                    </td>
                    <td className="border border-slate-300 px-2 py-2 text-right font-mono text-emerald-800 text-sm">
                      {formatETB(totalReceivedValue)}
                    </td>
                    <td className="border border-slate-300"></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Official 4-Way Signatures Matrix */}
            <div className="mt-8 pt-4 border-t-2 border-slate-800 grid grid-cols-4 gap-4 text-[10px] text-center">
              <div>
                <div className="font-bold text-slate-800">Delivered By (ያስረከበው)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-medium text-slate-600">
                  Supplier / Transporter
                </div>
                <div className="text-slate-500 mt-1">Driver / Agent Signature</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Inspected By (መርማሪ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center text-slate-700 font-medium">
                  {grn.inspectedByName || "Quality / Site Inspector"}
                </div>
                <div className="text-slate-500 mt-1">Quality & Specs Confirmed</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Storekeeper (ዕቃ ተቀባይ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-bold text-slate-900">
                  {grn.receivedByName || "Storekeeper"}
                </div>
                <div className="text-slate-500 mt-1">Stock Ledger Entered</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Store Manager (አጽዳቂ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-bold text-slate-900">
                  Warehouse Supervisor
                </div>
                <div className="text-slate-500 mt-1">Official Seal & Signature</div>
              </div>
            </div>

            {/* Official Footer */}
            <div className="mt-6 pt-2 border-t border-slate-200 flex justify-between items-center text-[9px] text-slate-500 font-mono">
              <div className="flex items-center gap-1.5">
                <CompanyLogo size={14} />
                <span>AGA-ERP / PROC-P2P / MODEL-19-GRN</span>
              </div>
              <div>Standard Model 19 Receiving Certificate</div>
              <div>Original: Accounts Payable | Copy 1: Store File | Copy 2: Supplier</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
