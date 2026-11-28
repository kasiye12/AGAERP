"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Receipt,
  DollarSign,
  Building2,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  Search,
  Filter,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Layers,
  Scale,
  CreditCard,
  Percent,
  TrendingUp,
  Wallet,
  ArrowRight,
  AlertTriangle,
  Calendar,
  FileText,
  ShieldCheck,
  FileSpreadsheet,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewClientInvoiceModal,
  RecordCashReceiptModal,
  OfficialInvoicePrintModal,
  OfficialCashReceiptPrintModal,
  DeleteInvoiceModal,
  EditClientInvoiceModal,
  DeleteReceiptModal,
  ContractOption,
  ProjectOption,
} from "./ReceivableModals";
import { Directive1142Modal } from "./Directive1142Modal";
import { useCompanySettings } from "@/components/common/useCompanySettings";

export function ReceivablesClientView({
  invoices,
  receipts,
  contracts,
  projects,
}: {
  invoices: any[];
  receipts: any[];
  contracts: ContractOption[];
  projects: ProjectOption[];
}) {
  const settings = useCompanySettings();
  const [activeTab, setActiveTab] = useState<
    "invoices" | "receipts" | "aging" | "tax-credits"
  >("invoices");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedContract, setSelectedContract] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  // Modals state
  const [isNewInvoiceOpen, setIsNewInvoiceOpen] = useState(false);
  const [isRecordReceiptOpen, setIsRecordReceiptOpen] = useState(false);
  const [printInvoiceTarget, setPrintInvoiceTarget] = useState<any | null>(null);
  const [fiscalInvoiceTarget, setFiscalInvoiceTarget] = useState<any | null>(null);
  const [printReceiptTarget, setPrintReceiptTarget] = useState<any | null>(null);
  const [deleteInvoiceTarget, setDeleteInvoiceTarget] = useState<any | null>(null);
  const [editInvoiceTarget, setEditInvoiceTarget] = useState<any | null>(null);
  const [deleteReceiptTarget, setDeleteReceiptTarget] = useState<any | null>(null);

  // -----------------------------------------------------------
  // KPIs
  // -----------------------------------------------------------
  const totalBilled = useMemo(() => {
    return invoices.reduce((sum, i) => sum + Number(i.netAmountBilled || 0), 0);
  }, [invoices]);

  const totalCollected = useMemo(() => {
    return invoices.reduce((sum, i) => sum + Number(i.paidAmount || 0), 0);
  }, [invoices]);

  const totalOutstanding = useMemo(() => {
    return invoices.reduce((sum, i) => sum + Number(i.balanceDue || 0), 0);
  }, [invoices]);

  const collectionRate = useMemo(() => {
    return totalBilled > 0 ? (totalCollected / totalBilled) * 100 : 0;
  }, [totalCollected, totalBilled]);

  // -----------------------------------------------------------
  // FILTERING
  // -----------------------------------------------------------
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        inv.invoiceNo?.toLowerCase().includes(q) ||
        inv.title?.toLowerCase().includes(q) ||
        inv.clientName?.toLowerCase().includes(q) ||
        inv.ipcNumber?.toLowerCase().includes(q) ||
        inv.project?.name?.toLowerCase().includes(q);

      const matchesContract =
        selectedContract === "ALL" || inv.contractId === selectedContract;

      const matchesStatus =
        selectedStatus === "ALL" || inv.status === selectedStatus;

      return matchesSearch && matchesContract && matchesStatus;
    });
  }, [invoices, searchTerm, selectedContract, selectedStatus]);

  // -----------------------------------------------------------
  // AGING ANALYSIS
  // -----------------------------------------------------------
  const agingData = useMemo(() => {
    const now = new Date().getTime();
    let bucket0_30 = 0;
    let bucket31_60 = 0;
    let bucket61_90 = 0;
    let bucketOver90 = 0;

    const list = invoices
      .filter((i) => Number(i.balanceDue) > 0)
      .map((inv) => {
        const issueTime = new Date(inv.issueDate || inv.createdAt).getTime();
        const daysOld = Math.max(0, Math.floor((now - issueTime) / (1000 * 60 * 60 * 24)));
        const bal = Number(inv.balanceDue || 0);

        if (daysOld <= 30) bucket0_30 += bal;
        else if (daysOld <= 60) bucket31_60 += bal;
        else if (daysOld <= 90) bucket61_90 += bal;
        else bucketOver90 += bal;

        return {
          id: inv.id,
          invoiceNo: inv.invoiceNo,
          clientName: inv.clientName,
          title: inv.title,
          issueDate: inv.issueDate,
          dueDate: inv.dueDate,
          daysOld,
          netBilled: Number(inv.netAmountBilled),
          paidAmount: Number(inv.paidAmount),
          balanceDue: bal,
        };
      });

    return {
      bucket0_30,
      bucket31_60,
      bucket61_90,
      bucketOver90,
      list,
    };
  }, [invoices]);

  // -----------------------------------------------------------
  // CSV EXPORT
  // -----------------------------------------------------------
  function handleExportCsv() {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += `${settings.companyNameEn} - ACCOUNTS RECEIVABLE & CLIENT BILLING (MODEL CR-01)\r\n`;
    csvContent += `Generated: ${new Date().toISOString()} | Ref: OF/AGA/FIN/012\r\n\r\n`;
    csvContent += "Invoice No,Client / Employer,Contract,Project,Period,IPC Ref,Gross Valuation (ETB),Advance Rec. (ETB),Retention (ETB),VAT 15% (ETB),WHT 2% (ETB),Net Billed (ETB),Paid Amount (ETB),Balance Due (ETB),Status,Due Date\r\n";

    invoices.forEach((i) => {
      const row = [
        `"${i.invoiceNo || ""}"`,
        `"${i.clientName || ""}"`,
        `"${i.contract?.contractNo || ""}"`,
        `"${i.project?.name || ""}"`,
        `"${i.billingPeriod || ""}"`,
        `"${i.ipcNumber || ""}"`,
        i.grossValuation || 0,
        i.advanceAmortization || 0,
        i.retentionWithheld || 0,
        i.vatAmount || 0,
        i.whtAmount || 0,
        i.netAmountBilled || 0,
        i.paidAmount || 0,
        i.balanceDue || 0,
        `"${i.status || "ACTIVE"}"`,
        `"${formatDeterministicDate(i.dueDate)}"`,
      ].join(",");
      csvContent += row + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `AGA_Accounts_Receivable_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* Top Banner / Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 bg-cyan-100 dark:bg-cyan-950/70 text-cyan-800 dark:text-cyan-300 text-xs font-bold rounded-lg tracking-wider border border-cyan-200 dark:border-cyan-800">
                MODEL CR-01 & RV-01
              </span>
              <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-medium rounded-md">
                Ethiopian MoREV Proclamation No. 285/2002 & 979/2016
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Accounts Receivable & Client Invoicing Command Center
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
              የደንበኞች ደረሰኝ እና የገንዘብ መቀበያ ሰነድ • Prime contract interim valuations, 15% VAT tax invoices, 2% Withholding Tax credit certificates, Model RV-01 Cash Receipt Vouchers, and real-time AR aging surveillance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={handleExportCsv}
              className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => setIsRecordReceiptOpen(true)}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow flex items-center gap-2"
            >
              <DollarSign className="w-4 h-4" />
              <span>Record Receipt (RV-01)</span>
            </button>
            <button
              onClick={() => setIsNewInvoiceOpen(true)}
              className="px-5 py-2.5 bg-cyan-700 hover:bg-cyan-800 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md hover:shadow-lg transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>New Client Invoice (CR-01)</span>
            </button>
            <Link
              href="/finance/receivables/reports/of-012"
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs sm:text-sm font-semibold shadow flex items-center gap-2 transition-colors"
              title="Official Form OF/AGA/FIN/012 - Client Billing & Revenue Dossier"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>OF-012 Billing Dossier</span>
            </Link>
          </div>
        </div>

        {/* Strategic KPIs Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Total Billed to Clients</span>
              <Receipt className="w-4 h-4 text-cyan-600" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              ETB {totalBilled.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Cumulative net certified applications
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Cash Collections (RV-01)</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              ETB {totalCollected.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Collected via Bank & CPO deposits
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Outstanding Receivables</span>
              <Scale className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-extrabold text-amber-700 dark:text-amber-400">
              ETB {totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Pending client treasury release
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span>Collection Recovery Rate</span>
              <Percent className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {collectionRate.toFixed(1)}%{" "}
              <span className="text-xs font-normal text-slate-500">
                ({invoices.filter((i) => i.status === "PAID").length} Paid)
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              {invoices.length} Prime contract invoices active
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab("invoices")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "invoices"
              ? "border-cyan-600 text-cyan-700 dark:text-cyan-400 dark:border-cyan-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Client Invoices (Model CR-01) ({filteredInvoices.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("receipts")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "receipts"
              ? "border-cyan-600 text-cyan-700 dark:text-cyan-400 dark:border-cyan-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Cash Receipt Vouchers (Model RV-01) ({receipts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("aging")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "aging"
              ? "border-cyan-600 text-cyan-700 dark:text-cyan-400 dark:border-cyan-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Accounts Receivable Aging Analysis</span>
        </button>

        <button
          onClick={() => setActiveTab("tax-credits")}
          className={`pb-3 px-4 text-sm font-semibold transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === "tax-credits"
              ? "border-cyan-600 text-cyan-700 dark:text-cyan-400 dark:border-cyan-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Statutory VAT & WHT Credit Matrix</span>
        </button>
      </div>

      {/* -------------------------------------------------------- */}
      {/* DESK 1: MASTER CLIENT INVOICES (MODEL CR-01) */}
      {/* -------------------------------------------------------- */}
      {activeTab === "invoices" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search invoice no, client, project..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                />
              </div>

              <select
                value={selectedContract}
                onChange={(e) => setSelectedContract(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs sm:text-sm font-medium"
              >
                <option value="ALL">All Prime Contracts</option>
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.contractNo} — {c.clientName}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs sm:text-sm font-medium"
              >
                <option value="ALL">All Statuses</option>
                <option value="CLIENT_CERTIFIED">CLIENT_CERTIFIED</option>
                <option value="PARTIALLY_COLLECTED">PARTIALLY_COLLECTED</option>
                <option value="PAID">PAID</option>
                <option value="OVERDUE">OVERDUE</option>
              </select>
            </div>

            <div className="text-xs text-slate-500">
              Showing <span className="font-bold text-slate-700 dark:text-slate-300">{filteredInvoices.length}</span> of {invoices.length} invoices
            </div>
          </div>

          {/* Invoices Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5 font-bold">Invoice Ref</th>
                    <th className="px-4 py-3.5 font-bold">Employer / Client</th>
                    <th className="px-4 py-3.5 font-bold">Project & IPC</th>
                    <th className="px-4 py-3.5 font-bold text-right">Gross Valuation</th>
                    <th className="px-4 py-3.5 font-bold text-right">Net Billed (CR-01)</th>
                    <th className="px-4 py-3.5 font-bold text-right">Collected (RV-01)</th>
                    <th className="px-4 py-3.5 font-bold text-right">Balance Due</th>
                    <th className="px-4 py-3.5 font-bold text-center">Status</th>
                    <th className="px-4 py-3.5 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                        No client invoices match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => {
                      const gross = Number(inv.grossValuation || 0);
                      const net = Number(inv.netAmountBilled || 0);
                      const paid = Number(inv.paidAmount || 0);
                      const bal = Number(inv.balanceDue || 0);

                      return (
                        <tr
                          key={inv.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          {/* Invoice Ref */}
                          <td className="px-4 py-3.5 font-semibold">
                            <span className="font-mono text-cyan-700 dark:text-cyan-400 font-bold block">
                              {inv.invoiceNo}
                            </span>
                            <span className="text-[11px] text-slate-500 font-normal">
                              {formatDeterministicDate(inv.issueDate)}
                            </span>
                          </td>

                          {/* Client */}
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {inv.clientName}
                            </div>
                            <div className="text-xs text-slate-500">
                              {inv.contract?.contractNo}
                            </div>
                          </td>

                          {/* Project & IPC */}
                          <td className="px-4 py-3.5">
                            <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                              {inv.project?.name}
                            </div>
                            <div className="text-[11px] text-cyan-600 dark:text-cyan-400 font-mono">
                              {inv.ipcNumber || "Interim Certificate"} • {inv.billingPeriod}
                            </div>
                          </td>

                          {/* Gross */}
                          <td className="px-4 py-3.5 text-right font-medium text-slate-700 dark:text-slate-300">
                            ETB {gross.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>

                          {/* Net Billed */}
                          <td className="px-4 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                            ETB {net.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>

                          {/* Collected */}
                          <td className="px-4 py-3.5 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                            ETB {paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>

                          {/* Balance Due */}
                          <td className="px-4 py-3.5 text-right font-extrabold text-amber-700 dark:text-amber-400">
                            ETB {bal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3.5 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                                inv.status === "PAID"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                  : inv.status === "PARTIALLY_COLLECTED"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                  : inv.status === "CLIENT_CERTIFIED"
                                  ? "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/80 dark:text-cyan-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setFiscalInvoiceTarget(inv)}
                                className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors cursor-pointer"
                                title="Print MoREV Directive 1142 Fiscal Electronic Invoice (ETR)"
                              >
                                <ShieldCheck className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setPrintInvoiceTarget(inv)}
                                className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                title="Print Official Model CR-01 Invoice"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              {inv.status !== "PAID" && (
                                <button
                                  onClick={() => setEditInvoiceTarget(inv)}
                                  className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-lg transition-colors"
                                  title="Edit Client Invoice"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => setDeleteInvoiceTarget(inv)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                                title="Delete Invoice"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* DESK 2: CASH RECEIPT VOUCHERS (MODEL RV-01) */}
      {/* -------------------------------------------------------- */}
      {activeTab === "receipts" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Official Cash Receipt Vouchers Register (Model RV-01 / የገንዘብ መቀበያ ሰነድ)
                </h3>
                <p className="text-xs text-slate-500">
                  Bank deposits, electronic RTGS transfers, and CPO receipts credited to company accounts and posted to General Ledger.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5 font-bold">Receipt Ref</th>
                    <th className="px-4 py-3.5 font-bold">Received From (Payer)</th>
                    <th className="px-4 py-3.5 font-bold">Channel & Bank</th>
                    <th className="px-4 py-3.5 font-bold text-right">Deposit Amount</th>
                    <th className="px-4 py-3.5 font-bold text-right text-red-600">Client WHT (2%)</th>
                    <th className="px-4 py-3.5 font-bold text-right font-extrabold">Total Settled</th>
                    <th className="px-4 py-3.5 font-bold text-center">Txn Ref</th>
                    <th className="px-4 py-3.5 font-bold text-center">Status</th>
                    <th className="px-4 py-3.5 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {receipts.map((crv) => (
                    <tr key={crv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3.5 font-semibold">
                        <span className="font-mono text-emerald-700 dark:text-emerald-400 font-bold block">
                          {crv.receiptNo}
                        </span>
                        <span className="text-[11px] text-slate-500 font-normal">
                          {formatDeterministicDate(crv.receiptDate)}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {crv.receivedFrom}
                        </div>
                        <div className="text-xs text-slate-500">
                          Invoice: {crv.clientInvoice?.invoiceNo || "Direct Receipt"}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                        <div>{crv.bankName}</div>
                        <span className="text-slate-500">{crv.paymentMethod} • {crv.bankBranch || "Branch"}</span>
                      </td>

                      <td className="px-4 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                        ETB {Number(crv.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-4 py-3.5 text-right text-xs font-semibold text-red-700 dark:text-red-400">
                        ETB {Number(crv.clientWhtDeducted).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-4 py-3.5 text-right font-extrabold text-emerald-700 dark:text-emerald-400">
                        ETB {Number(crv.totalCreditSettled).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="px-4 py-3.5 text-center font-mono text-xs text-slate-600 dark:text-slate-400">
                        {crv.transactionRef || "N/A"}
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {crv.status}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setPrintReceiptTarget(crv)}
                            className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Print Model RV-01 Receipt"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteReceiptTarget(crv)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                            title="Delete Receipt (RV-01)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* DESK 3: ACCOUNTS RECEIVABLE AGING ANALYSIS */}
      {/* -------------------------------------------------------- */}
      {activeTab === "aging" && (
        <div className="space-y-6">
          {/* Aging Buckets */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
                Current (0 - 30 Days)
              </span>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white">
                ETB {agingData.bucket0_30.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-slate-500">Within standard credit term</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 block mb-1">
                31 - 60 Days
              </span>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white">
                ETB {agingData.bucket31_60.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-slate-500">Follow-up notification</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 block mb-1">
                61 - 90 Days
              </span>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white">
                ETB {agingData.bucket61_90.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-slate-500">Commercial demand letter</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-red-600 block mb-1">
                Over 90 Days (Past Due)
              </span>
              <div className="text-xl font-extrabold text-red-700 dark:text-red-400">
                ETB {agingData.bucketOver90.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-slate-500">Executive escalation</span>
            </div>
          </div>

          {/* Aging Detail Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Client Uncollected Invoices Aging Schedule
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-bold">Invoice Ref</th>
                    <th className="px-4 py-3 font-bold">Client / Employer</th>
                    <th className="px-4 py-3 font-bold">Issue Date</th>
                    <th className="px-4 py-3 font-bold">Due Date</th>
                    <th className="px-4 py-3 font-bold text-center">Days Outstanding</th>
                    <th className="px-4 py-3 font-bold text-right">Net Billed</th>
                    <th className="px-4 py-3 font-bold text-right">Paid</th>
                    <th className="px-4 py-3 font-bold text-right font-extrabold">Balance Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {agingData.list.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-mono font-bold text-cyan-700 dark:text-cyan-400 text-xs">
                        {item.invoiceNo}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white text-xs">
                        {item.clientName}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatDeterministicDate(item.issueDate)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatDeterministicDate(item.dueDate)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold ${
                            item.daysOld > 90
                              ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                              : item.daysOld > 60
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                          }`}
                        >
                          {item.daysOld} Days
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-300 text-xs">
                        ETB {item.netBilled.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-600 text-xs">
                        ETB {item.paidAmount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-amber-700 dark:text-amber-400 text-sm">
                        ETB {item.balanceDue.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* DESK 4: STATUTORY VAT & WHT CREDIT MATRIX */}
      {/* -------------------------------------------------------- */}
      {activeTab === "tax-credits" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              Value Added Tax (VAT 15%) Declaration (Proc. 285/2002)
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              All interim certificates submitted to public and private clients include 15% Output VAT:
            </p>
            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600">1.</span>
                <span><strong>Output VAT Recognition:</strong> Output VAT is recognized upon issuance of Model CR-01 invoice based on gross valuation before retention.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600">2.</span>
                <span><strong>Monthly MoREV Filing:</strong> Output VAT is declared on the 30th day of the following Ethiopian fiscal month, netted against Input VAT on materials/fuel.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Scale className="w-5 h-5 text-emerald-600" />
              Client 2% Withholding Tax Credit Slips (Proc. 979/2016 Art. 92)
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              When public employers disburse certified sums, they deduct 2% WHT at source and remit to the Ministry of Revenues:
            </p>
            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-600">1.</span>
                <span><strong>Tax Credit Recognition:</strong> Each Model RV-01 records the 2% client WHT deduction, debiting account <strong>1160 (Prepaid Withholding Tax)</strong>.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-600">2.</span>
                <span><strong>Corporate Tax Offset:</strong> The accumulated WHT credit slips are presented to MoREV at annual audit to reduce the company&apos;s annual corporate profit tax liability.</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Modals */}
      <NewClientInvoiceModal
        isOpen={isNewInvoiceOpen}
        onClose={() => setIsNewInvoiceOpen(false)}
        contracts={contracts}
        projects={projects}
      />

      <RecordCashReceiptModal
        isOpen={isRecordReceiptOpen}
        onClose={() => setIsRecordReceiptOpen(false)}
        invoices={invoices}
        contracts={contracts}
      />

      <OfficialInvoicePrintModal
        isOpen={!!printInvoiceTarget}
        onClose={() => setPrintInvoiceTarget(null)}
        invoice={printInvoiceTarget}
      />

      <Directive1142Modal
        isOpen={!!fiscalInvoiceTarget}
        onClose={() => setFiscalInvoiceTarget(null)}
        invoice={fiscalInvoiceTarget}
      />

      <OfficialCashReceiptPrintModal
        isOpen={!!printReceiptTarget}
        onClose={() => setPrintReceiptTarget(null)}
        receipt={printReceiptTarget}
      />

      <DeleteInvoiceModal
        isOpen={!!deleteInvoiceTarget}
        onClose={() => setDeleteInvoiceTarget(null)}
        invoice={deleteInvoiceTarget}
      />

      <EditClientInvoiceModal
        isOpen={!!editInvoiceTarget}
        onClose={() => setEditInvoiceTarget(null)}
        invoice={editInvoiceTarget}
      />

      <DeleteReceiptModal
        isOpen={!!deleteReceiptTarget}
        onClose={() => setDeleteReceiptTarget(null)}
        receipt={deleteReceiptTarget}
      />
    </div>
  );
}
