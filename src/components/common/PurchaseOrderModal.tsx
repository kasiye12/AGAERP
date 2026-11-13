"use client";

import React, { useRef } from "react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatETB, formatEthiopianDate } from "@/lib/statutoryTaxes";

export interface POLineItemDetail {
  id: string;
  materialCode: string;
  materialName: string;
  uom: string;
  quantity: number;
  receivedQuantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface PODetail {
  id: string;
  poNumber: string;
  orderDate: string;
  orderDateEth?: string | null;
  status: string;
  supplierName: string;
  supplierCode: string;
  supplierTin: string | null;
  supplierPhone?: string | null;
  supplierAddress?: string | null;
  projectName: string | null;
  prNumber?: string | null;
  quotationNo?: string | null;
  subtotal: number;
  taxName?: string | null;
  taxRate: number;
  taxAmount: number;
  whtRate: number;
  whtAmount: number;
  totalAmount: number;
  netPayable?: number | null;
  deliveryTerms?: string | null;
  deliveryDueDate?: string | null;
  lines: POLineItemDetail[];
}

interface PurchaseOrderModalProps {
  po: PODetail | null;
  onClose: () => void;
}

export function PurchaseOrderModal({ po, onClose }: PurchaseOrderModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const settings = useCompanySettings();

  if (!po) return null;

  const totalOrdered = po.lines.reduce((s, l) => s + l.quantity, 0);
  const totalReceived = po.lines.reduce((s, l) => s + (l.receivedQuantity || 0), 0);
  const fulfillmentPct = totalOrdered > 0 ? Math.min(100, Math.round((totalReceived / totalOrdered) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto printable-modal print-isolate-target print:p-0 print:bg-white print:static print:overflow-visible">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl print:max-h-none print:border-none print:shadow-none print:bg-white print:overflow-visible print:w-full print:max-w-none">
        {/* Top Control Bar */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <span className="text-xl">📑</span>
            <div>
              <h3 className="text-sm font-bold text-white font-mono">{po.poNumber}</h3>
              <p className="text-xs text-slate-400">Official Purchase Order / የዕቃ ግዥ ማዘዣ ቅጽ</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow"
            >
              <span>🖨️</span> Print Order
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
        <div className="p-8 overflow-y-auto bg-slate-950/40 text-slate-200 print:p-0 print:bg-white print:overflow-visible print:w-full" ref={printRef}>
          <div className="bg-white text-slate-900 p-8 rounded-xl shadow-lg border border-slate-300 max-w-3xl mx-auto printable-voucher print:p-0 print:shadow-none print:border-none print:max-w-none print:w-full">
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
                TIN: {settings.tinNumber} | VAT No: {settings.vatNumber} | Tel: {settings.phone} | {settings.address}
              </div>
              <div className="inline-block mt-3 px-4 py-1 bg-slate-900 text-white text-xs font-bold uppercase tracking-widest rounded">
                PURCHASE ORDER (PO) / የዕቃ ግዥ ማዘዣ
              </div>
            </div>

            {/* Document Telemetry Grid */}
            <div className="grid grid-cols-2 gap-4 py-4 text-xs border-b border-slate-200">
              <div className="space-y-1.5">
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-600">PO Number:</span>
                  <span className="font-mono font-bold text-slate-900">{po.poNumber}</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-600">Order Date:</span>
                  <span>{new Date(po.orderDate).toLocaleDateString("en-GB")}</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-600">Ethiopian Date:</span>
                  <span className="font-medium text-slate-800">{po.orderDateEth || formatEthiopianDate(po.orderDate)}</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-600">Linked Requisition:</span>
                  <span className="font-mono text-blue-700 font-semibold">{po.prNumber || "Direct Enterprise Order"}</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-600">Linked Quotation:</span>
                  <span className="font-mono text-emerald-700 font-semibold">{po.quotationNo || "Direct Negotiated"}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-600">Supplier Name:</span>
                  <span className="font-bold text-slate-900">{po.supplierName}</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-600">Supplier TIN:</span>
                  <span className="font-mono font-bold text-slate-800">{po.supplierTin || "Verified Active"}</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-600">Delivery Site:</span>
                  <span className="font-medium text-slate-800">{po.projectName || "Central Depot Store"}</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-600">Order Status:</span>
                  <span className="font-bold text-emerald-700">{po.status}</span>
                </div>
                <div className="flex">
                  <span className="w-32 font-semibold text-slate-600">Fulfillment (GRN):</span>
                  <span className="font-mono font-bold text-blue-800">
                    {totalReceived} / {totalOrdered} ({fulfillmentPct}%)
                  </span>
                </div>
              </div>
            </div>

            {/* Terms and Delivery Notice */}
            {(po.deliveryTerms || po.deliveryDueDate) && (
              <div className="py-2.5 text-xs border-b border-slate-200 bg-slate-50 px-3 rounded mt-2 flex justify-between">
                <div>
                  <span className="font-semibold text-slate-700">Delivery Terms: </span>
                  <span className="text-slate-800">{po.deliveryTerms || "Standard Site Offloading Included"}</span>
                </div>
                {po.deliveryDueDate && (
                  <div>
                    <span className="font-semibold text-slate-700">Due Date: </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {new Date(po.deliveryDueDate).toLocaleDateString("en-GB")}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Line Items Table */}
            <div className="mt-4">
              <div className="text-xs font-bold uppercase text-slate-700 mb-2">
                Order Line Items & Delivery Schedule (የታዘዙ ዕቃዎች ዝርዝር)
              </div>
              <table className="w-full text-xs text-left border-collapse border border-slate-300">
                <thead className="bg-slate-100 text-slate-700 font-semibold uppercase">
                  <tr>
                    <th className="border border-slate-300 px-2 py-1.5 text-center w-8">#</th>
                    <th className="border border-slate-300 px-2 py-1.5">Material Description</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-center">Unit</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Ordered</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Received (M-19)</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Unit Price (ETB)</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-right">Total Price (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {po.lines.map((line, idx) => (
                    <tr key={line.id}>
                      <td className="border border-slate-300 px-2 py-1.5 text-center font-mono text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5">
                        <div className="font-semibold text-slate-900">{line.materialName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">Code: {line.materialCode}</div>
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-center">{line.uom}</td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-mono font-semibold">
                        {line.quantity.toLocaleString()}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-mono text-emerald-700 font-semibold">
                        {line.receivedQuantity.toLocaleString()}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-mono">
                        {line.unitPrice.toFixed(2)}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-slate-900">
                        {line.totalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial & Statutory Breakdown */}
            <div className="mt-4 flex justify-end">
              <div className="w-80 space-y-1.5 text-xs bg-slate-50 p-4 rounded border border-slate-200">
                <div className="flex justify-between text-slate-700">
                  <span>Subtotal Before Tax:</span>
                  <span className="font-mono font-bold">{formatETB(po.subtotal)}</span>
                </div>

                <div className="flex justify-between text-slate-700">
                  <span>{po.taxName || `Value Added Tax (${po.taxRate}%)`}:</span>
                  <span className="font-mono text-emerald-800 font-semibold">+{formatETB(po.taxAmount)}</span>
                </div>

                <div className="border-t border-slate-300 pt-1.5 flex justify-between font-bold text-slate-900 text-sm">
                  <span>Gross Invoice Total:</span>
                  <span className="font-mono text-blue-900">{formatETB(po.totalAmount)}</span>
                </div>

                {po.whtAmount > 0 && (
                  <div className="flex justify-between text-rose-700 text-[11px] pt-1 border-t border-dashed border-slate-300">
                    <span>Less: Withholding Tax ({po.whtRate}%):</span>
                    <span className="font-mono font-semibold">-{formatETB(po.whtAmount)}</span>
                  </div>
                )}

                {po.netPayable && (
                  <div className="flex justify-between text-slate-900 font-extrabold text-xs pt-1.5 border-t-2 border-slate-800">
                    <span>Net Amount Payable to Supplier:</span>
                    <span className="font-mono text-emerald-700">{formatETB(po.netPayable)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Statutory Signatures */}
            <div className="mt-8 pt-4 border-t-2 border-slate-800 grid grid-cols-4 gap-4 text-[10px] text-center">
              <div>
                <div className="font-bold text-slate-800">Prepared By (አዘጋጅ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-medium text-slate-600">
                  Procurement Officer
                </div>
                <div className="text-slate-500 mt-1">Purchasing Dept</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Checked By (መርማሪ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center text-slate-600 font-medium">
                  Internal Auditor
                </div>
                <div className="text-slate-500 mt-1">Budget & Audit Checked</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Finance Approved (ፋይናንስ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-bold text-slate-800">
                  Finance Manager
                </div>
                <div className="text-slate-500 mt-1">Funds Committed</div>
              </div>

              <div>
                <div className="font-bold text-slate-800">Authorized By (አጽዳቂ)</div>
                <div className="h-12 border-b border-dashed border-slate-400 mt-2 flex items-center justify-center font-bold text-slate-900">
                  Authorized Signatory
                </div>
                <div className="text-slate-500 mt-1">General Manager</div>
              </div>
            </div>

            {/* Official Footer */}
            <div className="mt-6 pt-2 border-t border-slate-200 flex justify-between items-center text-[9px] text-slate-500 font-mono">
              <div className="flex items-center gap-1.5">
                <CompanyLogo size={14} />
                <span>Powered by AGA ERP • Specialized Construction ERP (OF/AGA/PRC/003)</span>
              </div>
              <div>Authorized Purchase Order Contract</div>
              <div>Copy 1: Supplier | Copy 2: Store (Model 19) | Copy 3: Accounts Payable</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
