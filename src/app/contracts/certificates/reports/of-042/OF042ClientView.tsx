"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileCheck,
  FileSpreadsheet,
  ArrowLeft,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowRight,
  ExternalLink,
  DollarSign,
  AlertTriangle,
  Award,
  CheckSquare,
  Lock,
  Unlock,
  ChevronRight,
  Printer,
  Building2,
  Calculator,
  Percent,
  Receipt,
  Scale,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF042IpcExcelXml,
  downloadStyledExcelFile,
  OF042IpcItem,
} from "@/lib/styledExcelExport";

export interface SerializedIpcRecord {
  id: string;
  certificateNo: string;
  description: string;
  unit: string;
  rate: number;
  previousQty: number;
  currentQty: number;
  amount: number;
  status: string;
  grossAmount: number;
  advanceDeduction: number;
  retentionDeduction: number;
  materialFuelDeduction: number;
  otherDeductions: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  netPayable: number;
  paymentVoucherNo: string | null;
  createdAt: string;
  subContractorId: string;
  subContractor: {
    id: string;
    name: string;
    trade: string;
    agreementNo: string | null;
    tinNumber: string | null;
    vatNumber: string | null;
    contractSum: number;
    advancePayment: number;
    advanceRecoveryRate: number;
    recoveredAdvance: number;
    retentionRate: number;
    cumulativeRetention: number;
    projectId: string;
    project: {
      id: string;
      code: string;
      name: string;
      location: string | null;
    };
  };
  items: Array<{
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
  }>;
}

export function OF042ClientView({
  records,
  projects,
}: {
  records: SerializedIpcRecord[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [selectedId, setSelectedId] = useState<string>(
    records[0]?.id || ""
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (
        projectFilter !== "ALL" &&
        rec.subContractor.projectId !== projectFilter
      ) {
        return false;
      }
      if (statusFilter !== "ALL" && rec.status !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          rec.certificateNo.toLowerCase().includes(q) ||
          rec.subContractor.name.toLowerCase().includes(q) ||
          rec.subContractor.trade.toLowerCase().includes(q) ||
          rec.subContractor.project.name.toLowerCase().includes(q) ||
          rec.description.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [records, projectFilter, statusFilter, searchQuery]);

  const activeRecord = useMemo(() => {
    return (
      filteredRecords.find((r) => r.id === selectedId) ||
      filteredRecords[0] ||
      records[0] ||
      null
    );
  }, [filteredRecords, selectedId, records]);

  const handleExportExcel = () => {
    if (!activeRecord) return;
    const items: OF042IpcItem[] = filteredRecords.map((r) => ({
      certificateNo: r.certificateNo,
      docRef: "OF/AGA/CON/042",
      issueDate: r.createdAt,
      projectName: r.subContractor.project.name,
      projectCode: r.subContractor.project.code,
      projectLocation: r.subContractor.project.location,
      subcontractorName: r.subContractor.name,
      subcontractorTrade: r.subContractor.trade,
      agreementNo: r.subContractor.agreementNo,
      tinNumber: r.subContractor.tinNumber,
      vatNumber: r.subContractor.vatNumber,
      contractSum: r.subContractor.contractSum,
      grossAmount: r.grossAmount,
      advanceDeduction: r.advanceDeduction,
      retentionDeduction: r.retentionDeduction,
      materialFuelDeduction: r.materialFuelDeduction,
      otherDeductions: r.otherDeductions,
      vatRate: r.vatRate,
      vatAmount: r.vatAmount,
      whtRate: r.whtRate,
      whtAmount: r.whtAmount,
      netPayable: r.netPayable,
      status: r.status,
      paymentVoucherNo: r.paymentVoucherNo,
      items: r.items.map((it) => ({
        itemNumber: it.itemNumber,
        description: it.description,
        unit: it.unit,
        rate: it.rate,
        contractQty: it.contractQty,
        contractAmount: it.contractAmount,
        previousQty: it.previousQty,
        previousAmount: it.previousAmount,
        currentQty: it.currentQty,
        currentAmount: it.currentAmount,
        todateQty: it.todateQty,
        todateAmount: it.todateAmount,
        remark: it.remark,
      })),
    }));

    const xml = buildOF042IpcExcelXml(items, {
      companyNameAm: settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      companyNameEn: settings.companyNameEn || "TNT CONSTRUCTION & TRADING",
    });
    downloadStyledExcelFile(
      xml,
      `OF_042_Subcontractor_IPC_${activeRecord.certificateNo}.xls`
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 py-6 print:p-0 print:m-0 print:max-w-none">
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/contracts/certificates"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 transition shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                FORM OF/AGA/CON/042
              </span>
              <span className="text-xs text-slate-500 font-medium">
                FIDIC Subcontract Clause 14.3 / 14.6 • Joint Measurement Take-Off
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
              Subcontractor Interim Payment Certificate (IPC)
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/contracts/certificates"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-xs"
          >
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <span>IPC Certificates Register</span>
          </Link>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Official Excel (.xls)</span>
          </button>
          <PrintButton />
        </div>
      </div>

      {/* Filter / Selector Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs print:hidden space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by IPC №, Subcontractor, Trade, or Description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Approval Statuses</option>
              <option value="APPROVED">Approved for Payment</option>
              <option value="PENDING">Pending Engineering Review</option>
              <option value="PAID">Disbursed (Paid)</option>
            </select>
          </div>
        </div>

        {/* Certificate Carousel */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
            Select IPC Voucher:
          </span>
          {filteredRecords.map((r) => {
            const isSelected = r.id === activeRecord?.id;
            return (
              <button
                key={r.id}
                onClick={() => setSelectedId(r.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-slate-900 text-white dark:bg-blue-600 shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                <span className="font-mono">{r.certificateNo}</span>
                <span className="text-[11px] font-normal opacity-80">
                  {r.subContractor.name}
                </span>
                <span className="text-[10px] text-emerald-600 font-mono">
                  {r.netPayable.toLocaleString()} ETB
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================================================== */}
      {/* OFFICIAL FORM OF/AGA/CON/042 PRINTABLE IPC SHEET               */}
      {/* ============================================================== */}
      {activeRecord ? (
        <div className="bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-750 rounded-2xl shadow-xl overflow-hidden print:border-none print:shadow-none print:p-0">
          {/* ISO 3-Column Letterhead */}
          <div className="border-b-2 border-slate-900 dark:border-slate-800 p-6 bg-slate-50/60 dark:bg-slate-850/50">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* Column 1: Logo & Division */}
              <div className="md:col-span-3 flex items-center gap-3">
                <CompanyLogo size="xl" variant="rounded" className="rounded-lg shrink-0" />
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    TNT CONSTRUCTION &amp; TRADING
                  </div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Commercial &amp; Contract Administration
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    FIDIC Subcontract 2011 Cl. 14.3
                  </div>
                </div>
              </div>

              {/* Column 2: Document Title */}
              <div className="md:col-span-6 text-center">
                <div className="text-base sm:text-lg font-black text-slate-950 dark:text-white">
                  {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wide text-blue-900 dark:text-blue-400">
                  {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                </div>
                <div className="mt-1 inline-block px-3 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/70 border border-blue-300 dark:border-blue-800">
                  <span className="text-xs font-black text-blue-950 dark:text-blue-300 tracking-wide uppercase">
                    የንዑስ-ተቋራጭ ጊዜያዊ የክፍያ ሰርተፍኬት (አይ.ፒ.ሲ)
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mt-1">
                  SUBCONTRACTOR INTERIM PAYMENT CERTIFICATE (IPC)
                </div>
              </div>

              {/* Column 3: ISO Metadata Matrix */}
              <div className="md:col-span-3 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-[11px] font-mono space-y-1">
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-0.5">
                  <span className="text-slate-500">Form Code:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    OF/AGA/CON/042
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-0.5">
                  <span className="text-slate-500">Certificate №:</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    {activeRecord.certificateNo}
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-0.5">
                  <span className="text-slate-500">Valuation Date:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {formatDeterministicDate(activeRecord.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {activeRecord.status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Part I: Subcontract Legal Particulars */}
            <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">
                  Subcontractor Legal Entity:
                </span>
                <div className="font-black text-slate-900 dark:text-white text-sm mt-0.5">
                  {activeRecord.subContractor.name}
                </div>
                <div className="text-slate-500 text-[11px] mt-0.5">
                  Specialist Trade: {activeRecord.subContractor.trade}
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">
                  Tax &amp; Contract References:
                </span>
                <div className="font-mono text-slate-800 dark:text-slate-200 mt-0.5">
                  TIN: {activeRecord.subContractor.tinNumber || "N/A"}
                </div>
                <div className="font-mono text-slate-500 text-[11px]">
                  Agreement №: {activeRecord.subContractor.agreementNo || "SCA-2026-SUB"}
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">
                  Project Alignment &amp; Site:
                </span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeRecord.subContractor.project.name}
                </div>
                <div className="text-slate-500 text-[11px] font-mono">
                  Code: {activeRecord.subContractor.project.code}
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">
                  Total Subcontract Sum:
                </span>
                <div className="font-mono font-black text-blue-700 dark:text-blue-400 text-sm mt-0.5">
                  {activeRecord.subContractor.contractSum.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </div>
                <div className="text-slate-500 text-[11px]">
                  Cumulative Valuation Progress
                </div>
              </div>
            </div>

            {/* PART I: Joint Physical Measurement Take-Off & Gross Valuation */}
            <div>
              <div className="bg-slate-900 text-white dark:bg-slate-800 px-4 py-2 rounded-t-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span>Part I: Joint Physical Measurement Take-Off &amp; Gross Valuation</span>
                <span className="font-mono text-[10px] text-sky-300">MEASUREMENT SHEET ATTACHED</span>
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl overflow-x-auto bg-white dark:bg-slate-900">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th rowSpan={2} className="py-2.5 px-3 border-r border-slate-200 dark:border-slate-800">
                        Item
                      </th>
                      <th rowSpan={2} className="py-2.5 px-3 border-r border-slate-200 dark:border-slate-800">
                        Work Item Description
                      </th>
                      <th rowSpan={2} className="py-2.5 px-3 text-center border-r border-slate-200 dark:border-slate-800">
                        Unit
                      </th>
                      <th rowSpan={2} className="py-2.5 px-3 text-right border-r border-slate-200 dark:border-slate-800">
                        Rate (ETB)
                      </th>
                      <th colSpan={2} className="py-1 px-3 text-center bg-slate-200/60 dark:bg-slate-700/60 border-r border-slate-200 dark:border-slate-800">
                        Contract Provision
                      </th>
                      <th colSpan={2} className="py-1 px-3 text-center bg-amber-50 dark:bg-amber-950/30 border-r border-slate-200 dark:border-slate-800">
                        Previous Certified
                      </th>
                      <th colSpan={2} className="py-1 px-3 text-center bg-emerald-50 dark:bg-emerald-950/30 border-r border-slate-200 dark:border-slate-800">
                        Current Month
                      </th>
                      <th colSpan={2} className="py-1 px-3 text-center bg-blue-50 dark:bg-blue-950/30">
                        Cumulative To Date
                      </th>
                    </tr>
                    <tr className="border-t border-slate-200 dark:border-slate-800 text-[10px]">
                      <th className="py-1 px-2 text-right">Qty</th>
                      <th className="py-1 px-2 text-right border-r border-slate-200 dark:border-slate-800">Amount</th>
                      <th className="py-1 px-2 text-right">Qty</th>
                      <th className="py-1 px-2 text-right border-r border-slate-200 dark:border-slate-800">Amount</th>
                      <th className="py-1 px-2 text-right text-emerald-800 dark:text-emerald-300">Qty</th>
                      <th className="py-1 px-2 text-right text-emerald-800 dark:text-emerald-300 border-r border-slate-200 dark:border-slate-800">Amount</th>
                      <th className="py-1 px-2 text-right">Qty</th>
                      <th className="py-1 px-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                    {activeRecord.items && activeRecord.items.length > 0 ? (
                      activeRecord.items.map((it) => (
                        <tr key={it.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50">
                          <td className="py-2 px-3 font-bold text-center border-r border-slate-100 dark:border-slate-800">
                            {it.itemNumber}
                          </td>
                          <td className="py-2 px-3 font-sans font-medium text-slate-800 dark:text-slate-200 border-r border-slate-100 dark:border-slate-800">
                            {it.description}
                          </td>
                          <td className="py-2 px-3 text-center text-slate-500 font-sans border-r border-slate-100 dark:border-slate-800">
                            {it.unit}
                          </td>
                          <td className="py-2 px-3 text-right border-r border-slate-100 dark:border-slate-800">
                            {it.rate.toFixed(2)}
                          </td>
                          <td className="py-2 px-2 text-right">{it.contractQty.toFixed(2)}</td>
                          <td className="py-2 px-2 text-right border-r border-slate-100 dark:border-slate-800 font-bold">
                            {it.contractAmount.toFixed(2)}
                          </td>
                          <td className="py-2 px-2 text-right text-slate-500">{it.previousQty.toFixed(2)}</td>
                          <td className="py-2 px-2 text-right text-slate-500 border-r border-slate-100 dark:border-slate-800">
                            {it.previousAmount.toFixed(2)}
                          </td>
                          <td className="py-2 px-2 text-right font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50/30">
                            {it.currentQty.toFixed(2)}
                          </td>
                          <td className="py-2 px-2 text-right font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50/30 border-r border-slate-100 dark:border-slate-800">
                            {it.currentAmount.toFixed(2)}
                          </td>
                          <td className="py-2 px-2 text-right font-bold">{it.todateQty.toFixed(2)}</td>
                          <td className="py-2 px-2 text-right font-bold">{it.todateAmount.toFixed(2)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2.5 px-3 text-center font-bold">1</td>
                        <td className="py-2.5 px-3 font-sans">{activeRecord.description}</td>
                        <td className="py-2.5 px-3 text-center font-sans">{activeRecord.unit}</td>
                        <td className="py-2.5 px-3 text-right">{activeRecord.rate.toFixed(2)}</td>
                        <td colSpan={4} className="py-2.5 px-3 text-center text-slate-400 font-sans">Provision per Agreement</td>
                        <td className="py-2.5 px-2 text-right font-bold text-emerald-600">{activeRecord.currentQty.toFixed(2)}</td>
                        <td className="py-2.5 px-2 text-right font-black text-emerald-600">{activeRecord.amount.toFixed(2)}</td>
                        <td className="py-2.5 px-2 text-right font-bold">{activeRecord.currentQty.toFixed(2)}</td>
                        <td className="py-2.5 px-2 text-right font-bold">{activeRecord.amount.toFixed(2)}</td>
                      </tr>
                    )}
                    {/* Valuation Total Row */}
                    <tr className="bg-slate-100 dark:bg-slate-850 font-bold font-sans">
                      <td colSpan={8} className="py-2.5 px-3 text-right">
                        TOTAL GROSS VALUATION OF WORKS EXECUTED THIS PERIOD:
                      </td>
                      <td colSpan={2} className="py-2.5 px-2 text-right font-mono font-black text-blue-700 dark:text-blue-400 text-sm bg-blue-50/80 dark:bg-blue-950/40">
                        {activeRecord.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                      <td colSpan={2} className="py-2.5 px-2 text-right font-mono font-black">
                        {activeRecord.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* PART II: Statutory & Contractual Deductions Schedule */}
            <div>
              <div className="bg-slate-900 text-white dark:bg-slate-800 px-4 py-2 rounded-t-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span>Part II: Statutory &amp; Contractual Deductions Reconciliation</span>
                <span className="font-mono text-[10px] text-amber-300">NET DISBURSEMENT COMPUTATION</span>
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl p-4 bg-white dark:bg-slate-900 space-y-2 text-xs">
                <div className="space-y-1.5 divide-y divide-slate-100 dark:divide-slate-800">
                  <div className="flex justify-between py-1">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      1. Gross Certified Valuation of Works Executed This Period:
                    </span>
                    <span className="font-mono font-black text-slate-900 dark:text-white">
                      {activeRecord.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-red-600 dark:text-red-400">
                    <span className="font-semibold">
                      2. Less: 20% Advance Payment Amortization Recovery:
                    </span>
                    <span className="font-mono font-bold">
                      - {activeRecord.advanceDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-red-600 dark:text-red-400">
                    <span className="font-semibold">
                      3. Less: 5% FIDIC Retention Guarantee Withholding (Escrow):
                    </span>
                    <span className="font-mono font-bold">
                      - {activeRecord.retentionDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-red-600 dark:text-red-400">
                    <span className="font-semibold">
                      4. Less: Materials / Fuel / Machinery Contra-Charges Debited by Main Contractor:
                    </span>
                    <span className="font-mono font-bold">
                      - {activeRecord.materialFuelDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-red-600 dark:text-red-400">
                    <span className="font-semibold">
                      5. Less: Liquidated Damages / Site Safety Penalties:
                    </span>
                    <span className="font-mono font-bold">
                      - {activeRecord.otherDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 font-bold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-850 px-2 rounded">
                    <span>Subtotal Net Work Valuation Before Tax:</span>
                    <span className="font-mono">
                      {(activeRecord.grossAmount - activeRecord.advanceDeduction - activeRecord.retentionDeduction - activeRecord.materialFuelDeduction - activeRecord.otherDeductions).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-emerald-600 dark:text-emerald-400">
                    <span className="font-semibold">
                      6. Add: 15% Value Added Tax (VAT - Proc. 285/2002):
                    </span>
                    <span className="font-mono font-bold">
                      + {activeRecord.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-red-600 dark:text-red-400">
                    <span className="font-semibold">
                      7. Less: 2% Withholding Tax (WHT - Proc. 979/2016 Art. 92):
                    </span>
                    <span className="font-mono font-bold">
                      - {activeRecord.whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </span>
                  </div>
                </div>

                {/* Net Final Payable Banner */}
                <div className="mt-4 p-4 rounded-xl bg-slate-900 text-white dark:bg-blue-950/70 border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                      Certified Net Payment Due to Subcontractor:
                    </span>
                    <div className="text-xl sm:text-2xl font-black font-mono tracking-tight text-white mt-0.5">
                      {activeRecord.netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })}{" "}
                      <span className="text-sm font-normal text-slate-300">ETB</span>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-slate-300 font-mono">
                    <div>Payment Method: Bank Transfer / CPO</div>
                    <div>Form OF/AGA/CON/042 Approved</div>
                  </div>
                </div>
              </div>
            </div>

            {/* PART III: 4-Tier Enterprise CAM Sign-Off Blocks */}
            <div>
              <div className="bg-slate-100 dark:bg-slate-800/80 px-4 py-2 rounded-t-xl text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                Part III: Joint Measurement Verification &amp; Financial Sign-off Matrix
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl p-4 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                {/* 1. Site Quantity Surveyor */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      1. Site Quantity Surveyor
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      Eng. Tariku Moges
                    </div>
                    <div className="text-[11px] text-slate-500">Lead QS &amp; Measurement Eng.</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>MEASURED &amp; PREPARED</span>
                    <span>CERTIFIED</span>
                  </div>
                </div>

                {/* 2. Project Manager */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      2. Project Manager
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      Eng. Abebe Kebede
                    </div>
                    <div className="text-[11px] text-slate-500">Project Manager</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>STATUS: VERIFIED</span>
                    <span>APPROVED</span>
                  </div>
                </div>

                {/* 3. CAM Director */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      3. Contract Admin (CAM)
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      Ato Solomon Worku
                    </div>
                    <div className="text-[11px] text-slate-500">CAM Director</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>STATUS: ENDORSED</span>
                    <span>AUDITED</span>
                  </div>
                </div>

                {/* 4. CFO / Managing Director */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      4. Executive CFO / MD
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      Ato Daniel Haile
                    </div>
                    <div className="text-[11px] text-slate-500">Finance Director / CFO</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>STATUS: APPROVED</span>
                    <span>DISBURSED</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Document Footer */}
            <div className="text-center text-[10px] text-slate-400 font-mono border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-wrap justify-between items-center">
              <span>Form Ref: OF/AGA/CON/042 &bull; Issue № 2</span>
              <span>TNT Construction &amp; Trading ERP &bull; Subcontract Payment Certification</span>
              <span>Joint Measurement Protocol Verified</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            No Subcontractor Payment Certificates Found
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Try adjusting your search query or filter parameters.
          </p>
        </div>
      )}
    </div>
  );
}
