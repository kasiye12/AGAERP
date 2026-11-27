"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Printer,
  FileDown,
  Building,
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { WorkflowApprovalAction } from "@/components/common/WorkflowApprovalAction";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";
import {
  buildPaymentCertificateExcelXml,
  downloadStyledExcelFile,
} from "@/lib/styledExcelExport";

export interface CertificateItemView {
  id: string;
  itemNumber: string;
  description: string;
  unit: string;
  rate: number;
  contractQty: number;
  contractAmount: number;
  previousQty: number;
  previousAmount: number;
  currentQty: number;
  currentAmount: number;
  todateQty: number;
  todateAmount: number;
  remark: string | null;
}

export interface CertificateViewData {
  id: string;
  certificateNo: string;
  description: string;
  unit: string;
  rate: number;
  previousQty: number;
  currentQty: number;
  amount: number;
  status: string;
  grossAmount: number | null;
  certDate?: string;
  advanceDeduction: number;
  retentionDeduction: number;
  materialFuelDeduction: number;
  otherDeductions: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  netPayable: number | null;
  paymentVoucher?: {
    id: string;
    voucherNo: string;
    voucherDate: string | Date;
  } | null;
  subContractor: {
    id: string;
    name: string;
    trade: string;
    agreementNo: string | null;
    tinNumber: string | null;
    projectId: string;
    project: {
      id: string;
      code: string;
      name: string;
      location?: string | null;
      budget?: number | null;
    };
  };
  items: CertificateItemView[];
  priorPaymentHistory: Array<{
    no: number;
    date: string;
    withoutVat: number;
    withVat: number;
  }>;
}

export function CertificateViewClient({ data }: { data: CertificateViewData }) {
  const [activeTab, setActiveTab] = useState<"summary" | "certificate">("summary");
  const settings = useCompanySettings();

  const formatETB = (val: number) =>
    new Intl.NumberFormat("en-ET", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);

  const certNumberFormatted = data.certificateNo.replace(/^IPC-|^PAY-/, "");
  const docNumberFormatted = data.certificateNo.startsWith("IPC-")
    ? data.certificateNo
    : `IPC-${data.certificateNo}`;

  // Summary of Payment Number
  const summaryNo = data.certificateNo.includes("006")
    ? "01"
    : certNumberFormatted.padStart(2, "0");

  // Sums for Subcontract Payment Summary table
  const totalContract = data.items.reduce((sum, it) => sum + it.contractAmount, 0);
  const totalPrevious = data.items.reduce((sum, it) => sum + it.previousAmount, 0);
  const totalCurrent = data.items.reduce((sum, it) => sum + it.currentAmount, 0);
  const totalTodate = data.items.reduce((sum, it) => sum + it.todateAmount, 0);

  // Valuation Mode: "cumulative" (FIDIC Standard) vs "current"
  const [valuationMode, setValuationMode] = useState<"cumulative" | "current">("cumulative");

  // Table A Prior Payments Totals
  const priorTotalWithoutVat = (data.priorPaymentHistory || []).reduce(
    (sum, r) => sum + (Number(r.withoutVat) || 0),
    0
  );
  const priorTotalWithVat = (data.priorPaymentHistory || []).reduce(
    (sum, r) => sum + (Number(r.withVat) || 0),
    0
  );

  // Fallback prior amounts from BOQ items if Table A is empty
  const fallbackPriorWithoutVat = totalPrevious > 0 ? totalPrevious : 0;
  const fallbackPriorWithVat = totalPrevious > 0 ? totalPrevious * (1 + (data.vatRate || 15) / 100) : 0;

  const effectivePriorWithoutVat = priorTotalWithoutVat > 0 ? priorTotalWithoutVat : fallbackPriorWithoutVat;
  const effectivePriorWithVat = priorTotalWithVat > 0 ? priorTotalWithVat : fallbackPriorWithVat;

  const isCumulative = valuationMode === "cumulative" && effectivePriorWithVat > 0;

  // Financial calculations for Certificate of Payment (Tab 2)
  const currentWork = totalCurrent > 0 ? totalCurrent : data.amount;
  const executedAmount = isCumulative ? effectivePriorWithoutVat + currentWork : currentWork;
  const vat15Pct = isCumulative
    ? Math.round(executedAmount * ((data.vatRate || 15.0) / 100) * 100) / 100
    : (data.vatAmount > 0 ? data.vatAmount : Math.round(currentWork * ((data.vatRate || 15.0) / 100) * 100) / 100);
  const totalGrossWithVat = executedAmount + vat15Pct;

  const previousPaymentDeduction = isCumulative ? effectivePriorWithVat : 0.0;
  const retentionDeduction =
    data.retentionDeduction > 0 ? data.retentionDeduction : Math.round(currentWork * 0.05 * 100) / 100;
  const advanceRepayment = data.advanceDeduction || 0;
  const whtDeduction = data.whtAmount || 0;
  const otherDeductionAmt = (data.materialFuelDeduction || 0) + (data.otherDeductions || 0);

  const totalDeductions =
    previousPaymentDeduction +
    retentionDeduction +
    advanceRepayment +
    whtDeduction +
    otherDeductionAmt;

  const netSumDue = isCumulative
    ? totalGrossWithVat - totalDeductions
    : (data.netPayable ? Number(data.netPayable) : totalGrossWithVat - totalDeductions);

  const totalSumContract = totalContract > 0 ? totalContract : Number(data.subContractor.project.budget) || executedAmount;

  const handleExportStyledExcel = () => {
    try {
      const xml = buildPaymentCertificateExcelXml({
        certificateNo: data.certificateNo,
        project: {
          name: data.subContractor.project.name,
          location: data.subContractor.project.location || "Addis Ababa",
        },
        clientName: "Addis Ababa City Administration",
        consultantName: "Ethiopian Engineering Corporation",
        contractorName: data.subContractor.name,
        mainContractAmount: Number(data.subContractor.project.budget) || 6811465.0,
        totalContractSum: totalSumContract,
        priorPayments: data.priorPaymentHistory || [],
        executedAmount,
        vatRate: data.vatRate || 15,
        vatAmount: vat15Pct,
        totalExecutedWithVat: totalGrossWithVat,
        previousPaymentDeduction,
        rebateDeduction: 0,
        retentionDeduction,
        penaltyDeduction: 0,
        advanceDeduction: advanceRepayment,
        whtDeduction,
        whtRate: data.whtRate || 3.0,
        otherDeductions: otherDeductionAmt,
        totalDeductions,
        netSumDue,
        amountInWords: `${formatETB(netSumDue)} Birr Only`,
        preparedByTitle: "Site Quantity Surveyor",
        approvedByTitle: "Resident Project Engineer",
        certifiedByTitle: "Project General Manager",
        companySettings: settings,
      });

      const filename = `OF_AGA_CON_008_Payment_Certificate_${data.certificateNo.replace(/\//g, "-")}.xls`;
      downloadStyledExcelFile(xml, filename);
    } catch (err) {
      console.error("Payment Certificate Excel export error:", err);
      alert("Failed to export designed Excel file.");
    }
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto pb-16">
      {/* Top Action Bar (Hidden when printed) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href={`/projects/${data.subContractor.projectId}/subcontractors`}
          className="inline-flex items-center text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Subcontractors Register
        </Link>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1 bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("summary")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === "summary"
                ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Subcontract Payment Summary</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("certificate")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === "certificate"
                ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>FIDIC Payment Certificate Sheet</span>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          {data.paymentVoucher ? (
            <Link
              href="/finance/payables"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>AP Voucher: {data.paymentVoucher.voucherNo}</span>
            </Link>
          ) : (
            <Link
              href="/finance/payables"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Generate AP Voucher (Model PV-01)</span>
            </Link>
          )}

          {/* Enterprise Workflow & DoA Controller */}
          <WorkflowApprovalAction
            entityType="PaymentCertificate"
            entityId={data.id}
            entityTitle={data.certificateNo}
            currentStatus={data.status}
            amount={executedAmount}
            requiredTier={3}
          />

          <ApprovalStatusBadge
            entityType="PaymentCertificate"
            entityId={data.id}
            entityTitle={data.certificateNo}
            currentStatus={data.status}
            amount={netSumDue}
            size="sm"
          />

          <button
            type="button"
            onClick={handleExportStyledExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
            title="Export official designed Excel Payment Certificate (OF/AGA/CON/008) with formulas, letterhead, and print setup"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Designed Excel</span>
          </button>

          <PrintButton
            label="Print"
            className="bg-[#1e293b] hover:bg-[#0f172a] text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-xs cursor-pointer"
          />

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* REVISION REQUESTED CALLOUT ALERT */}
      {data.status === "REVISION_REQUESTED" && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl text-amber-900 dark:text-amber-200 flex items-start gap-3 shadow-xs print:hidden">
          <div className="p-2 bg-amber-100 dark:bg-amber-900/60 rounded-lg shrink-0 text-amber-700 dark:text-amber-300">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-sm">Technical / Commercial Revision Requested</h4>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              This Interim Payment Certificate has been returned to the initiator with review notes.
              Click <strong>"Workflow Trail"</strong> above to inspect the specific revision requirements, measurement sheet clarifications, or rate adjustments requested.
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 1: SUBCONTRACT PAYMENT SUMMARY (EXACT MATCH FOR USER SCREENSHOT)     */}
      {/* ========================================================================= */}
      {activeTab === "summary" && (
        <div className="bg-white text-black p-6 sm:p-8 shadow-xl rounded-xl border border-gray-300 print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:text-black">
          {/* Outer Border Box */}
          <div className="border border-blue-950 p-4 sm:p-6 space-y-4">
            {/* Header: Amharic/English on Left, Doc/Issue/Page on Right */}
            <div className="flex items-start justify-between gap-4 border-b border-blue-900/40 pb-3">
              <div>
                <div className="text-blue-800 font-bold text-sm tracking-wide">
                  {settings.companyNameAm}
                </div>
                <div className="text-[#1a2b4c] font-bold text-xs uppercase tracking-wider mt-0.5">
                  {settings.companyNameEn}
                </div>
              </div>

              <div className="text-right text-[11px] font-mono text-gray-800 space-y-0.5">
                <div>
                  <span className="font-semibold">Doc No:</span> OF/AGA/CON/060
                </div>
                <div>
                  <span className="font-semibold">Certificate No:</span> {docNumberFormatted}
                </div>
                <div className="flex items-center justify-end gap-3">
                  <span>
                    <span className="font-semibold">Issue No:</span> 1
                  </span>
                  <span>
                    <span className="font-semibold">Page No:</span> 1 of 1
                  </span>
                </div>
              </div>
            </div>

            {/* Boxed Banner Title */}
            <div className="border border-black py-1.5 text-center font-bold text-sm sm:text-base text-black uppercase tracking-wider bg-gray-50/50">
              SUBCONTRACT PAYMENT SUMMARY
            </div>

            {/* Metadata Block matching screenshot */}
            <div className="text-xs space-y-1.5 py-1">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-x-2">
                <div className="sm:col-span-2 font-bold text-black">Project:</div>
                <div className="sm:col-span-10 text-gray-900">
                  {data.subContractor.project.name}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-x-2">
                <div className="sm:col-span-2 font-bold text-black">Client:</div>
                <div className="sm:col-span-10 text-gray-900">
                  Addis Ababa City Administration
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-x-2">
                <div className="sm:col-span-2 font-bold text-black">Contractor:</div>
                <div className="sm:col-span-10 text-gray-900">
                  {settings.companyNameEn}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-x-2">
                <div className="sm:col-span-2 font-bold text-black">Location:</div>
                <div className="sm:col-span-10 text-gray-900">
                  {data.subContractor.project.location || "Addis Ababa"}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-x-2">
                <div className="sm:col-span-2 font-bold text-black">Sub-Contractor:</div>
                <div className="sm:col-span-10 text-gray-900 font-semibold">
                  {data.subContractor.name}
                </div>
              </div>

              <div className="pt-2">
                <span className="font-bold uppercase tracking-wider text-black">
                  SUMMARY OF PAYMENT NO. {summaryNo}
                </span>
              </div>
            </div>

            {/* The 9-Column Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-black text-[11px]">
                <thead>
                  {/* Row 1 Header */}
                  <tr className="bg-[#1a2b4c] text-white">
                    <th rowSpan={2} className="border border-black p-1.5 text-center font-bold w-10">
                      Item
                    </th>
                    <th rowSpan={2} className="border border-black p-1.5 text-center font-bold">
                      Description
                    </th>
                    <th rowSpan={2} className="border border-black p-1.5 text-center font-bold w-12">
                      Unit
                    </th>
                    <th rowSpan={2} className="border border-black p-1.5 text-center font-bold w-16">
                      Rate
                    </th>
                    <th colSpan={2} className="border border-black p-1 text-center font-bold">
                      Contract
                    </th>
                    <th colSpan={2} className="border border-black p-1 text-center font-bold">
                      Previous Executed
                    </th>
                    <th colSpan={2} className="border border-black p-1 text-center font-bold">
                      Current Executed
                    </th>
                    <th colSpan={2} className="border border-black p-1 text-center font-bold">
                      Todate Executed
                    </th>
                    <th rowSpan={2} className="border border-black p-1.5 text-center font-bold w-20">
                      Remark
                    </th>
                  </tr>
                  {/* Row 2 Subheaders */}
                  <tr className="bg-[#1a2b4c] text-white text-[10px]">
                    <th className="border border-black p-1 text-center font-semibold w-16">Quantity</th>
                    <th className="border border-black p-1 text-center font-semibold w-24">Amount (Birr)</th>
                    <th className="border border-black p-1 text-center font-semibold w-16">Quantity</th>
                    <th className="border border-black p-1 text-center font-semibold w-24">Amount (Birr)</th>
                    <th className="border border-black p-1 text-center font-semibold w-16">Quantity</th>
                    <th className="border border-black p-1 text-center font-semibold w-24">Amount (Birr)</th>
                    <th className="border border-black p-1 text-center font-semibold w-16">Quantity</th>
                    <th className="border border-black p-1 text-center font-semibold w-24">Amount (Birr)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((it) => (
                    <tr key={it.id} className="hover:bg-gray-50 text-black">
                      <td className="border border-black p-1.5 text-center font-mono">
                        {it.itemNumber}
                      </td>
                      <td className="border border-black p-1.5 text-left font-medium">
                        {it.description}
                      </td>
                      <td className="border border-black p-1.5 text-center font-mono">
                        {it.unit}
                      </td>
                      <td className="border border-black p-1.5 text-right font-mono">
                        {formatETB(it.rate)}
                      </td>

                      {/* Contract */}
                      <td className="border border-black p-1.5 text-right font-mono">
                        {formatETB(it.contractQty)}
                      </td>
                      <td className="border border-black p-1.5 text-right font-mono">
                        {formatETB(it.contractAmount)}
                      </td>

                      {/* Previous Executed */}
                      <td className="border border-black p-1.5 text-right font-mono">
                        {formatETB(it.previousQty)}
                      </td>
                      <td className="border border-black p-1.5 text-right font-mono">
                        {formatETB(it.previousAmount)}
                      </td>

                      {/* Current Executed */}
                      <td className="border border-black p-1.5 text-right font-mono font-bold">
                        {formatETB(it.currentQty)}
                      </td>
                      <td className="border border-black p-1.5 text-right font-mono font-bold">
                        {formatETB(it.currentAmount)}
                      </td>

                      {/* Todate Executed */}
                      <td className="border border-black p-1.5 text-right font-mono">
                        {formatETB(it.todateQty)}
                      </td>
                      <td className="border border-black p-1.5 text-right font-mono">
                        {formatETB(it.todateAmount)}
                      </td>

                      {/* Remark */}
                      <td className="border border-black p-1.5 text-center text-[10px]">
                        {it.remark || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-bold border-t border-black">
                    <td colSpan={4} className="border border-black p-2 text-right font-bold pr-3">
                      Total Amount...........
                    </td>
                    <td className="border border-black p-2"></td>
                    <td className="border border-black p-2 text-right font-mono font-bold">
                      {formatETB(totalContract)}
                    </td>
                    <td className="border border-black p-2"></td>
                    <td className="border border-black p-2 text-right font-mono font-bold">
                      {formatETB(totalPrevious)}
                    </td>
                    <td className="border border-black p-2"></td>
                    <td className="border border-black p-2 text-right font-mono font-bold">
                      {formatETB(totalCurrent)}
                    </td>
                    <td className="border border-black p-2"></td>
                    <td className="border border-black p-2 text-right font-mono font-bold">
                      {formatETB(totalTodate)}
                    </td>
                    <td className="border border-black p-2"></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Corporate Audit Footer */}
            <div className="pt-4 border-t border-black/30 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
              <div className="flex items-center gap-2">
                <CompanyLogo size={16} className="rounded-full shadow-xs" />
                <span>Powered by AGA ERP • Specialized Construction ERP</span>
              </div>
              <div>Form Ref: OF/AGA/CON/060 • Issue № 1 • Official Subcontract Payment Summary</div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW 2: FIDIC CERTIFICATE OF PAYMENT (STATUTORY DEDUCTIONS & SIGN-OFFS)  */}
      {/* ========================================================================= */}
      {activeTab === "certificate" && (
        <div className="space-y-3">
          {/* Valuation Mode Control (Interactive & print:hidden) */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs print:hidden">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Valuation Mode:
              </span>
              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-medium border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setValuationMode("cumulative")}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                    valuationMode === "cumulative"
                      ? "bg-blue-600 text-white font-semibold shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Cumulative To-Date (FIDIC Standard)
                </button>
                <button
                  type="button"
                  onClick={() => setValuationMode("current")}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                    valuationMode === "current"
                      ? "bg-blue-600 text-white font-semibold shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Current Period Only
                </button>
              </div>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {valuationMode === "cumulative"
                ? "Form OF/AGA/CON/008 FIDIC standard: Executed Amount is cumulative to date, with Previous Payments deducted."
                : "Single period mode: Current period executed work without prior payment deductions."}
            </div>
          </div>

          <div className="bg-white text-black p-6 sm:p-10 shadow-xl rounded-xl border border-gray-300 print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:text-black">
          {/* Top ISO Header Box: 3 Columns with solid black border */}
          <div className="border-2 border-black flex mb-3">
            {/* Column 1: Logo & Company Name */}
            <div className="w-40 sm:w-48 border-r-2 border-black p-3 flex flex-col items-center justify-center text-center shrink-0">
              <CompanyLogo size={64} />
              <span className="text-[11px] text-gray-700 font-medium mt-1">
                Main Contractor
              </span>
            </div>

            {/* Column 2: Central Amharic, English, and Document Title */}
            <div className="flex-1 p-3 flex flex-col items-center justify-center text-center">
              <div className="text-blue-600 font-bold text-sm sm:text-base tracking-wide">
                {settings.companyNameAm}
              </div>
              <div className="text-[#1a2b4c] font-bold text-base sm:text-lg mt-0.5">
                {settings.companyNameEn}
              </div>
              <div className="text-black font-extrabold text-lg sm:text-xl tracking-wider mt-1 uppercase">
                PAYMENT CERTIFICATE
              </div>
            </div>

            {/* Column 3: Document Reference & Page Breakdown */}
            <div className="w-48 sm:w-56 border-l-2 border-black flex flex-col justify-between text-xs shrink-0">
              <div className="p-2 border-b-2 border-black">
                <div className="text-gray-700 text-[11px]">Document Ref / No:</div>
                <div className="font-bold font-mono text-black text-xs">
                  OF/AGA/CON/060 • {docNumberFormatted}
                </div>
              </div>
              <div className="flex divide-x-2 divide-black h-full">
                <div className="flex-1 p-2">
                  <div className="text-gray-700 text-[11px]">Issue No:</div>
                  <div className="font-bold text-black text-xs">1</div>
                </div>
                <div className="flex-1 p-2">
                  <div className="text-gray-700 text-[11px]">Page No:</div>
                  <div className="font-bold text-black text-xs">Page 1 of 1</div>
                </div>
              </div>
            </div>
          </div>

          {/* Certificate Title Banner */}
          <div className="text-center font-bold text-base sm:text-lg text-black uppercase tracking-wide my-3">
            CERTIFICATE OF PAYMENT No. {summaryNo}
          </div>

          {/* Project Meta & Contract Sum Block */}
          <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-3 text-xs">
            <div className="space-y-1.5 flex-1 w-full">
              <div>
                <span className="font-bold text-black">Project :- </span>
                <span className="underline font-semibold text-black">
                  {data.subContractor.project.name}
                </span>
              </div>
              <div>
                <span className="font-bold text-black">Location :- </span>
                <span className="underline font-semibold text-black">
                  {data.subContractor.project.location || "Addis Ababa"}
                </span>
              </div>
              <div>
                <span className="font-bold text-black">Client :- </span>
                <span className="underline font-semibold text-black">
                  Addis Ababa City Administration
                </span>
              </div>
              <div>
                <span className="font-bold text-black">Consultant :- </span>
                <span className="underline font-semibold text-black">
                  Ethiopian Engineering Corporation
                </span>
              </div>
              <div>
                <span className="font-bold text-black">Contractor :- </span>
                <span className="underline font-semibold text-black">
                  {data.subContractor.name}
                </span>
              </div>
            </div>

            {/* Contract Amount Table (Right) */}
            <div className="w-full md:w-80 shrink-0">
              <table className="w-full border border-black border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="border border-black p-1"></th>
                    <th className="border border-black p-1 text-right font-bold">
                      Amount (Birr)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black p-1 font-medium text-right pr-2">
                      Main Contract
                    </td>
                    <td className="border border-black p-1 text-right font-mono">
                      {formatETB(totalSumContract)}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 font-medium text-right pr-2">
                      Supplementary Contract
                    </td>
                    <td className="border border-black p-1 text-right font-mono"></td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 font-medium text-right pr-2">
                      Variation Order
                    </td>
                    <td className="border border-black p-1 text-right font-mono"></td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 font-bold text-right pr-2">
                      Total Sum
                    </td>
                    <td className="border border-black p-1 text-right font-mono font-bold">
                      {formatETB(totalSumContract)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Valuation Narrative Line */}
          <p className="text-xs text-black font-medium mb-1.5">
            (As per the attached statement the value of work executed and or
            materials supplied to date is)
          </p>

          {/* Dual Computation Tables: Side-by-Side */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-3 text-xs">
            {/* Table A: Previous Payment History (Left - 5 Cols) */}
            <div className="md:col-span-5">
              <table className="w-full border border-black border-collapse text-xs">
                <thead>
                  <tr>
                    <th rowSpan={2} className="border border-black p-1 text-center font-bold w-8">
                      No.
                    </th>
                    <th rowSpan={2} className="border border-black p-1 text-center font-bold w-20">
                      Date
                    </th>
                    <th colSpan={2} className="border border-black p-1 text-center font-bold">
                      Previous Payment
                    </th>
                  </tr>
                  <tr>
                    <th className="border border-black p-1 text-center font-bold text-[11px]">
                      Without Vat (Birr)
                    </th>
                    <th className="border border-black p-1 text-center font-bold text-[11px]">
                      With VAT (15%)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.priorPaymentHistory.map((row, idx) => (
                    <tr key={idx}>
                      <td className="border border-black p-1 text-center">{row.no}</td>
                      <td className="border border-black p-1 text-center font-mono text-[11px]">
                        {row.date}
                      </td>
                      <td className="border border-black p-1 text-right font-mono text-[11px]">
                        {row.date ? formatETB(row.withoutVat) : ""}
                      </td>
                      <td className="border border-black p-1 text-right font-mono text-[11px]">
                        {row.date ? formatETB(row.withVat) : ""}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={2} className="border border-black p-1 text-center font-bold">
                      Total
                    </td>
                    <td className="border border-black p-1 text-right font-mono font-bold text-[11px]">
                      {formatETB(data.priorPaymentHistory.reduce((s, r) => s + r.withoutVat, 0))}
                    </td>
                    <td className="border border-black p-1 text-right font-mono font-bold text-[11px]">
                      {formatETB(data.priorPaymentHistory.reduce((s, r) => s + r.withVat, 0))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Table B: Executed Amount & Deductions Valuation (Right - 7 Cols) */}
            <div className="md:col-span-7">
              <table className="w-full border border-black border-collapse text-xs">
                <thead>
                  <tr>
                    <th colSpan={2} className="border border-black p-1"></th>
                    <th className="border border-black p-1 text-right font-bold">Amount (Birr)</th>
                    <th className="border border-black p-1 w-20"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={2} className="border border-black p-1 font-bold text-right pr-3">
                      Executed Amount
                    </td>
                    <td className="border border-black p-1 text-right font-mono font-medium">
                      {formatETB(executedAmount)}
                    </td>
                    <td className="border border-black p-1"></td>
                  </tr>
                  <tr>
                    <td colSpan={2} className="border border-black p-1 font-bold text-right pr-3">
                      VAT 15%
                    </td>
                    <td className="border border-black p-1 text-right font-mono font-medium">
                      {formatETB(vat15Pct)}
                    </td>
                    <td className="border border-black p-1"></td>
                  </tr>
                  <tr>
                    <td colSpan={2} className="border border-black p-1 font-bold text-right pr-3">
                      Total
                    </td>
                    <td className="border border-black p-1 text-right font-mono font-bold">
                      {formatETB(totalGrossWithVat)}
                    </td>
                    <td className="border border-black p-1"></td>
                  </tr>

                  {/* Deductions */}
                  <tr>
                    <td rowSpan={8} className="border border-black p-2 text-center font-bold w-20 align-middle">
                      Deduction
                    </td>
                    <td className="border border-black p-1 text-left">1) Previous Payments</td>
                    <td className="border border-black p-1 text-right font-mono">
                      {formatETB(previousPaymentDeduction)}
                    </td>
                    <td className="border border-black p-1"></td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 text-left">2) Rebate</td>
                    <td className="border border-black p-1 text-right font-mono"></td>
                    <td className="border border-black p-1"></td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 text-left">3) Retention 5.00%</td>
                    <td className="border border-black p-1 text-right font-mono">
                      {formatETB(retentionDeduction)}
                    </td>
                    <td className="border border-black p-1"></td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 text-left">4) Penalty</td>
                    <td className="border border-black p-1 text-right font-mono"></td>
                    <td className="border border-black p-1"></td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 text-left">5) Advance Repayment</td>
                    <td className="border border-black p-1 text-right font-mono">
                      {formatETB(advanceRepayment)}
                    </td>
                    <td className="border border-black p-1"></td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 text-left">
                      6) Withholding Tax ({data.whtRate || 3.0}%)
                    </td>
                    <td className="border border-black p-1 text-right font-mono">
                      {whtDeduction > 0 ? formatETB(whtDeduction) : "-"}
                    </td>
                    <td className="border border-black p-1"></td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 text-left">7) Other (Site Contra-charges)</td>
                    <td className="border border-black p-1 text-right font-mono">
                      {otherDeductionAmt > 0 ? formatETB(otherDeductionAmt) : "-"}
                    </td>
                    <td className="border border-black p-1"></td>
                  </tr>
                  <tr>
                    <td className="border border-black p-1 font-bold text-right pr-2">
                      Total Deductions
                    </td>
                    <td className="border border-black p-1 text-right font-mono font-bold">
                      {formatETB(totalDeductions)}
                    </td>
                    <td className="border border-black p-1 text-right font-mono font-bold">
                      {formatETB(totalDeductions)}
                    </td>
                  </tr>

                  {/* Net Sum Due */}
                  <tr>
                    <td colSpan={2} className="border border-black p-1.5 font-bold text-right pr-3">
                      Net Sum Due to the Contractor including 15% VAT
                    </td>
                    <td colSpan={2} className="border border-black p-1.5 text-right font-mono font-bold text-sm">
                      {formatETB(netSumDue)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Amount Callout */}
          <div className="my-4 font-bold text-sm text-black">
            {formatETB(netSumDue)} Birr Only
          </div>

          {/* 3-Party Signatures */}
          <div className="grid grid-cols-3 gap-6 pt-6 text-center text-xs mt-6">
            <div>
              <div className="font-bold text-black mb-1">Prepared By</div>
              <div className="text-[11px] text-gray-700 mb-6">Site Quantity Surveyor</div>
              <div className="border-b border-black w-4/5 mx-auto"></div>
              <div className="text-[11px] text-gray-700 mt-1 font-semibold">
                Date: {formatEthiopianDate(data.certDate || new Date(), "bilingual")}
              </div>
            </div>

            <div>
              <div className="font-bold text-black mb-1">Approved By</div>
              <div className="text-[11px] text-gray-700 mb-6">Resident Project Engineer</div>
              <div className="border-b border-black w-4/5 mx-auto"></div>
              <div className="text-[11px] text-gray-700 mt-1 font-semibold">
                Date: {formatEthiopianDate(data.certDate || new Date(), "bilingual")}
              </div>
            </div>

            <div>
              <div className="font-bold text-black mb-1">Certified By</div>
              <div className="text-[11px] text-gray-700 mb-6">Project General Manager</div>
              <div className="border-b border-black w-4/5 mx-auto"></div>
              <div className="text-[11px] text-gray-700 mt-1 font-semibold">
                Date: {formatEthiopianDate(data.certDate || new Date(), "bilingual")}
              </div>
            </div>
          </div>

          {/* Footer Audit Notice */}
          <div className="mt-8 pt-4 border-t border-black/30 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
            <div className="flex items-center gap-2">
              <CompanyLogo size={16} className="rounded-full shadow-xs" />
              <span>Powered by AGA ERP • Specialized Construction ERP</span>
            </div>
            <div>Form Ref: OF/AGA/CON/060 • Issue № 1 • Official Interim Payment Certificate</div>
          </div>
        </div>
        </div>
      )}
    </div>
  );
}
