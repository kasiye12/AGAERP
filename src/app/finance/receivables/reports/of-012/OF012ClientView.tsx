"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  Printer,
  FileSpreadsheet,
  ArrowLeft,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Eye,
  X,
  Scale,
  Award,
  Briefcase,
  FileCheck,
  Percent,
  Receipt,
  Wallet,
  Landmark,
  CreditCard,
  Hash,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF012ClientBillingExcelXml,
  downloadStyledExcelFile,
  OF012ClientBillingItem,
  OF012CashReceiptItem,
} from "@/lib/styledExcelExport";

export interface SerializedClientInvoice {
  id: string;
  invoiceNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  contractId: string;
  contractNo: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  clientName: string;
  clientTin?: string | null;
  clientVatNo?: string | null;
  billingPeriod: string;
  ipcNumber?: string | null;
  title: string;
  description: string;
  grossValuation: number;
  advanceAmortization: number;
  retentionWithheld: number;
  otherDeductions: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  totalInvoiceAmount: number;
  netAmountBilled: number;
  paidAmount: number;
  balanceDue: number;
  issueDate: string;
  issueDateEth?: string | null;
  dueDate: string;
  status: string;
  certifiedByClient: boolean;
  clientCertDate?: string | null;
  clientCertRef?: string | null;
  remarks?: string | null;
  preparedBy: string;
  approvedBy: string;
  receiptsCount: number;
}

export interface SerializedCashReceipt {
  id: string;
  receiptNo: string;
  formCode: string;
  docRef: string;
  receiptDate: string;
  receiptDateEth: string;
  clientInvoiceId?: string | null;
  clientInvoiceNo?: string | null;
  projectId?: string | null;
  projectCode?: string | null;
  projectName?: string | null;
  receivedFrom: string;
  payerTin?: string | null;
  amount: number;
  clientWhtDeducted: number;
  whtReceiptNo?: string | null;
  totalCreditSettled: number;
  paymentMethod: string;
  bankName: string;
  bankBranch?: string | null;
  accountNumber?: string | null;
  transactionRef?: string | null;
  description: string;
  status: string;
  glJournalPosted: boolean;
  glJournalRef?: string | null;
  cashier: string;
  auditedBy?: string | null;
  approvedBy?: string | null;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface Props {
  invoices: SerializedClientInvoice[];
  receipts: SerializedCashReceipt[];
  projects: ProjectOption[];
}

const STATUS_MAP: Record<
  string,
  { label: string; badge: string; icon: any }
> = {
  PAID: {
    label: "Fully Collected (Paid)",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
    icon: CheckCircle2,
  },
  PARTIALLY_COLLECTED: {
    label: "Partially Collected",
    badge: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800",
    icon: Clock,
  },
  CLIENT_CERTIFIED: {
    label: "Client Certified (Awaiting Cash)",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
    icon: FileCheck,
  },
  SUBMITTED: {
    label: "Submitted for Certification",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    icon: Clock,
  },
  OVERDUE: {
    label: "Overdue Receivables",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
    icon: AlertTriangle,
  },
  DISPUTED: {
    label: "Disputed Valuation",
    badge: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800",
    icon: Scale,
  },
};

export function OF012ClientView({ invoices, receipts, projects }: Props) {
  const companySettings = useCompanySettings();
  const companyNameEn = companySettings?.companyNameEn || "TNT Construction & Trading";
  const companyNameAm = companySettings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"invoices" | "receipts" | "taxes" | "governance">("invoices");

  const [inspectInvoice, setInspectInvoice] = useState<SerializedClientInvoice | null>(null);
  const [printInvoice, setPrintInvoice] = useState<SerializedClientInvoice | null>(null);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (selectedProjectId !== "ALL" && inv.projectId !== selectedProjectId) return false;
      if (selectedStatus !== "ALL" && inv.status !== selectedStatus) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        inv.invoiceNo.toLowerCase().includes(q) ||
        inv.clientName.toLowerCase().includes(q) ||
        inv.projectName.toLowerCase().includes(q) ||
        (inv.ipcNumber && inv.ipcNumber.toLowerCase().includes(q)) ||
        inv.title.toLowerCase().includes(q) ||
        (inv.clientCertRef && inv.clientCertRef.toLowerCase().includes(q))
      );
    });
  }, [invoices, selectedProjectId, selectedStatus, searchQuery]);

  // Filtered Receipts
  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      if (selectedProjectId !== "ALL" && r.projectId !== selectedProjectId) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        r.receiptNo.toLowerCase().includes(q) ||
        r.receivedFrom.toLowerCase().includes(q) ||
        (r.clientInvoiceNo && r.clientInvoiceNo.toLowerCase().includes(q)) ||
        (r.transactionRef && r.transactionRef.toLowerCase().includes(q)) ||
        (r.bankName && r.bankName.toLowerCase().includes(q))
      );
    });
  }, [receipts, selectedProjectId, searchQuery]);

  // Executive KPI Calculations
  const totalGrossBilled = useMemo(() => {
    return filteredInvoices.reduce((sum, inv) => sum + inv.grossValuation, 0);
  }, [filteredInvoices]);

  const totalNetBilled = useMemo(() => {
    return filteredInvoices.reduce((sum, inv) => sum + inv.netAmountBilled, 0);
  }, [filteredInvoices]);

  const totalCashCollected = useMemo(() => {
    return filteredInvoices.reduce((sum, inv) => sum + inv.paidAmount, 0);
  }, [filteredInvoices]);

  const totalBalanceDue = useMemo(() => {
    return filteredInvoices.reduce((sum, inv) => sum + inv.balanceDue, 0);
  }, [filteredInvoices]);

  const totalRetentionWithheld = useMemo(() => {
    return filteredInvoices.reduce((sum, inv) => sum + inv.retentionWithheld, 0);
  }, [filteredInvoices]);

  const totalAdvanceRecouped = useMemo(() => {
    return filteredInvoices.reduce((sum, inv) => sum + inv.advanceAmortization, 0);
  }, [filteredInvoices]);

  const totalVatBilled = useMemo(() => {
    return filteredInvoices.reduce((sum, inv) => sum + inv.vatAmount, 0);
  }, [filteredInvoices]);

  const totalWhtWithheld = useMemo(() => {
    return filteredInvoices.reduce((sum, inv) => sum + inv.whtAmount, 0);
  }, [filteredInvoices]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const reportData = {
      companyNameEn,
      companyNameAm,
      projectName:
        selectedProjectId !== "ALL"
          ? projects.find((p) => p.id === selectedProjectId)?.name
          : "All Corporate Project Sites",
      projectCode:
        selectedProjectId !== "ALL"
          ? projects.find((p) => p.id === selectedProjectId)?.code
          : "CORP",
      generatedDate: new Date().toISOString().slice(0, 10),
      invoices: filteredInvoices.map(
        (inv): OF012ClientBillingItem => ({
          invoiceNo: inv.invoiceNo,
          projectCode: inv.projectCode,
          projectName: inv.projectName,
          clientName: inv.clientName,
          clientTin: inv.clientTin,
          billingPeriod: inv.billingPeriod,
          ipcNumber: inv.ipcNumber,
          title: inv.title,
          grossValuation: inv.grossValuation,
          advanceAmortization: inv.advanceAmortization,
          retentionWithheld: inv.retentionWithheld,
          vatAmount: inv.vatAmount,
          whtAmount: inv.whtAmount,
          totalInvoiceAmount: inv.totalInvoiceAmount,
          netAmountBilled: inv.netAmountBilled,
          paidAmount: inv.paidAmount,
          balanceDue: inv.balanceDue,
          status: inv.status,
          issueDate: inv.issueDate,
          dueDate: inv.dueDate,
          certifiedByClient: inv.certifiedByClient,
          clientCertRef: inv.clientCertRef,
          preparedBy: inv.preparedBy,
          approvedBy: inv.approvedBy,
        })
      ),
      receipts: filteredReceipts.map(
        (r): OF012CashReceiptItem => ({
          receiptNo: r.receiptNo,
          receiptDate: r.receiptDate,
          clientInvoiceNo: r.clientInvoiceNo,
          receivedFrom: r.receivedFrom,
          amount: r.amount,
          clientWhtDeducted: r.clientWhtDeducted,
          totalCreditSettled: r.totalCreditSettled,
          paymentMethod: r.paymentMethod,
          bankName: r.bankName,
          transactionRef: r.transactionRef,
          glJournalRef: r.glJournalRef,
          status: r.status,
        })
      ),
    };

    const xml = buildOF012ClientBillingExcelXml(reportData);
    downloadStyledExcelFile(xml, `OF012_Client_Billing_Dossier_${new Date().toISOString().slice(0, 10)}`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* HEADER SECTION */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Link
                href="/finance/receivables"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-400"
                title="Back to Accounts Receivable Desk"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300 rounded-md border border-cyan-200 dark:border-cyan-900">
                  Form OF/AGA/FIN/012
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 rounded-md border border-blue-200 dark:border-blue-900">
                  MODEL CR-01 &amp; RV-01
                </span>
                <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded-md border border-emerald-200 dark:border-emerald-900">
                  Ethiopian Proc. 285/2002 &bull; 979/2016
                </span>
              </div>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2 pt-1">
              <Receipt className="w-6 h-6 text-cyan-600" />
              የአሰሪ/ደንበኞች ጊዜያዊ ክፍያ ደረሰኝ እና የገንዘብ ገቢ ማጠቃለያ ሰነድ
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Client Interim Billing, Revenue Recognition &amp; Cash Collection Dossier &bull; MoWUD Cl. 60 Prime Contract Certifications &amp; Treasury Reconciliation
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              title="Export Form OF-012 Styled Excel Report"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel Export (.xls)
            </button>
            <button
              onClick={() => {
                if (filteredInvoices.length > 0) setPrintInvoice(filteredInvoices[0]);
              }}
              disabled={filteredInvoices.length === 0}
              className="px-3.5 py-2 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
              title="Print Official Form OF-012 / Model CR-01 Invoice"
            >
              <Printer className="w-4 h-4" />
              Print Certificate
            </button>
          </div>
        </div>
      </div>

      {/* 4 EXECUTIVE KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Gross Billed */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Gross Measured Valuation
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(totalGrossBilled / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-500">
              {filteredInvoices.length} Client IPC Certificates
            </span>
          </div>
        </div>

        {/* KPI 2: Total Net Billed */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Net Amount Invoiced
            </span>
            <p className="text-xl font-black text-blue-600 dark:text-blue-400">
              ETB {(totalNetBilled / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">
              Post Adv &amp; Ret + 15% VAT - 2% WHT
            </span>
          </div>
        </div>

        {/* KPI 3: Cash Collected (RV-01) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Cash Collected &amp; Cleared
            </span>
            <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">
              ETB {(totalCashCollected / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">
              {totalNetBilled > 0 ? ((totalCashCollected / totalNetBilled) * 100).toFixed(1) : 0}% Realized Collection Rate
            </span>
          </div>
        </div>

        {/* KPI 4: Outstanding Receivables */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Outstanding Receivables
            </span>
            <p className="text-xl font-black text-amber-600 dark:text-amber-400">
              ETB {(totalBalanceDue / 1000000).toFixed(2)}M
            </p>
            <span className="text-[11px] text-slate-400">
              Pending Employer Disbursement
            </span>
          </div>
        </div>
      </div>

      {/* FILTER & DESK TABS */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        {/* Desk Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
          <button
            onClick={() => setActiveTab("invoices")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "invoices"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Client Invoices &amp; IPC Billing ({filteredInvoices.length})
          </button>
          <button
            onClick={() => setActiveTab("receipts")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "receipts"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Cash Receipts &amp; Bank Collections (RV-01) ({filteredReceipts.length})
          </button>
          <button
            onClick={() => setActiveTab("taxes")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "taxes"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            MoREV Tax Withholding &amp; VAT Analysis
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "governance"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            4-Tier Statutory Revenue Governance
          </button>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search invoice#, client, project, IPC#..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 pl-8 pr-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Project Filter */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Projects ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Invoice Statuses</option>
            <option value="CLIENT_CERTIFIED">Client Certified</option>
            <option value="PARTIALLY_COLLECTED">Partially Collected</option>
            <option value="PAID">Fully Paid</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="OVERDUE">Overdue</option>
          </select>
        </div>
      </div>

      {/* TAB 1: INVOICES & IPC BILLING REGISTER */}
      {activeTab === "invoices" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 w-12 text-center">#</th>
                  <th className="py-3 px-3">Invoice No</th>
                  <th className="py-3 px-3">Project / Employer</th>
                  <th className="py-3 px-4">Billing Scope &amp; Period</th>
                  <th className="py-3 px-3 text-right">Gross Valuation</th>
                  <th className="py-3 px-3 text-right">Adv. Amort (20%)</th>
                  <th className="py-3 px-3 text-right">Retention (5%)</th>
                  <th className="py-3 px-3 text-right">Net Billed (ETB)</th>
                  <th className="py-3 px-3 text-right">Paid (ETB)</th>
                  <th className="py-3 px-3 text-right">Balance Due (ETB)</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-12 text-center text-slate-500">
                      No client invoices found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv, idx) => {
                    const statusCfg = STATUS_MAP[inv.status] || STATUS_MAP.CLIENT_CERTIFIED;

                    return (
                      <tr
                        key={inv.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                            {inv.invoiceNo}
                          </span>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {formatDeterministicDate(inv.issueDate)}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                            {inv.clientName}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                              {inv.projectCode}
                            </span>
                            &bull; <span className="line-clamp-1">{inv.projectName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                            {inv.title}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2">
                            <span>{inv.billingPeriod}</span>
                            {inv.ipcNumber && (
                              <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">
                                [{inv.ipcNumber}]
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-slate-900 dark:text-white font-bold">
                          ETB {inv.grossValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-amber-600 dark:text-amber-400">
                          ETB {inv.advanceAmortization.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-indigo-600 dark:text-indigo-400">
                          ETB {inv.retentionWithheld.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-blue-600 dark:text-blue-400 font-black">
                          ETB {inv.netAmountBilled.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          ETB {inv.paidAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap font-mono">
                          <span
                            className={`font-bold ${
                              inv.balanceDue > 0
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-slate-400"
                            }`}
                          >
                            ETB {inv.balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusCfg.badge}`}
                          >
                            <statusCfg.icon className="w-3 h-3" />
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectInvoice(inv)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                              title="Inspect Client Invoice Breakdown"
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-600" />
                            </button>
                            <button
                              onClick={() => setPrintInvoice(inv)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                              title="Print Official Form OF-012 Certificate"
                            >
                              <Printer className="w-3.5 h-3.5 text-emerald-600" />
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
      )}

      {/* TAB 2: CASH RECEIPTS & BANK COLLECTIONS (RV-01) */}
      {activeTab === "receipts" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-3 w-12 text-center">#</th>
                  <th className="py-3 px-3">Receipt No (RV-01)</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Received From (Client)</th>
                  <th className="py-3 px-3">Invoice Ref</th>
                  <th className="py-3 px-3 text-right">Bank Amount (ETB)</th>
                  <th className="py-3 px-3 text-right">WHT Credit (ETB)</th>
                  <th className="py-3 px-3 text-right">Total Settled (ETB)</th>
                  <th className="py-3 px-3">Method &amp; Bank</th>
                  <th className="py-3 px-3">Transaction Ref</th>
                  <th className="py-3 px-3 text-center">GL Journal</th>
                  <th className="py-3 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredReceipts.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-12 text-center text-slate-500">
                      No cash receipt vouchers found.
                    </td>
                  </tr>
                ) : (
                  filteredReceipts.map((r, idx) => (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {r.receiptNo}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-slate-500">
                        {formatDeterministicDate(r.receiptDate)}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                        {r.receivedFrom}
                      </td>
                      <td className="py-3 px-3 font-mono text-blue-600 dark:text-blue-400 font-bold">
                        {r.clientInvoiceNo || "-"}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        ETB {r.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-amber-600 dark:text-amber-400">
                        ETB {r.clientWhtDeducted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-black text-blue-600 dark:text-blue-400">
                        ETB {r.totalCreditSettled.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">{r.paymentMethod}</div>
                        <div className="text-[10px] text-slate-400">{r.bankName}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {r.transactionRef || "-"}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-[11px] text-slate-500">
                        {r.glJournalRef ? (
                          <span className="font-bold text-indigo-600 dark:text-indigo-400">
                            {r.glJournalRef}
                          </span>
                        ) : (
                          "Pending"
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: TAX WITHHOLDING & VAT ANALYSIS */}
      {activeTab === "taxes" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  15% Value Added Tax (VAT) Under Proc. 285/2002
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Construction works certified under Prime Contracts are subject to standard 15% VAT computed on the net certified value post advance amortization and retention withholding.
              </p>
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Cumulative VAT Billed:</span>
                  <span className="font-mono font-bold text-blue-600">
                    ETB {totalVatBilled.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Statutory Tax Filing Period:</span>
                  <span className="font-bold">Monthly by 30th (MoREV E-Tax)</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  2% Withholding Tax (WHT) Under Proc. 979/2016
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Public employers and corporate clients withhold 2% at source upon payment release and issue official Ministry of Revenue Withholding Tax credit certificates.
              </p>
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Cumulative 2% WHT Deducted:</span>
                  <span className="font-mono font-bold text-amber-600">
                    ETB {totalWhtWithheld.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Fiscal Credit Status:</span>
                  <span className="font-bold text-emerald-600">Applied against Annual Corporate Income Tax</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: 4-TIER REVENUE GOVERNANCE */}
      {activeTab === "governance" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600" />
              4-Tier Revenue Governance &amp; MoWUD Cl. 60 Prime Contract Protocol
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Statutory verification sequence ensuring accuracy of employer billings, advance deductions, and tax compliance.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 1 &bull; Technical Billing Origin</span>
              <div className="text-sm font-black text-slate-900 dark:text-white">Commercial Billing QS</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Compiles monthly take-off measurements certified jointly with the Resident Consultant.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 2 &bull; Treasury &amp; Cashier Verification</span>
              <div className="text-sm font-black text-slate-900 dark:text-white">Chief Treasury Cashier</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Tracks bank transaction alerts, RTGS wires, and verifies MoREV WHT credit slips.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 3 &bull; Commercial Review</span>
              <div className="text-sm font-black text-slate-900 dark:text-white">Finance &amp; Commercial Director</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Audits statutory VAT/WHT rates, advance amortization, and GL journal posting.</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tier 4 &bull; Executive Sanction</span>
              <div className="text-sm font-black text-slate-900 dark:text-white">Managing Director</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Authorizes formal submission of the Prime Contract payment certificate to the Employer.</p>
            </div>
          </div>
        </div>
      )}

      {/* INSPECT INVOICE MODAL */}
      {inspectInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                  {inspectInvoice.invoiceNo} &bull; {inspectInvoice.formCode}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {inspectInvoice.title}
                </h3>
              </div>
              <button
                onClick={() => setInspectInvoice(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Employer / Client</span>
                <span className="font-bold text-slate-900 dark:text-white">{inspectInvoice.clientName}</span>
                {inspectInvoice.clientTin && (
                  <span className="block text-slate-500 text-[10px] font-mono">TIN: {inspectInvoice.clientTin}</span>
                )}
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Project Site</span>
                <span className="font-bold text-slate-900 dark:text-white">{inspectInvoice.projectName}</span>
                <span className="block text-slate-500 text-[10px] font-mono">Code: {inspectInvoice.projectCode}</span>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800 space-y-3">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">Financial Valuation Breakdown</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px]">Gross Valuation</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    ETB {inspectInvoice.grossValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Advance Recouped</span>
                  <span className="font-bold text-amber-600">
                    -ETB {inspectInvoice.advanceAmortization.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Retention Withheld</span>
                  <span className="font-bold text-indigo-600">
                    -ETB {inspectInvoice.retentionWithheld.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">15% VAT Billed</span>
                  <span className="font-bold text-emerald-600">
                    +ETB {inspectInvoice.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 grid grid-cols-3 gap-2 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px]">Net Billed</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    ETB {inspectInvoice.netAmountBilled.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Cash Paid</span>
                  <span className="font-bold text-emerald-600">
                    ETB {inspectInvoice.paidAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Balance Due</span>
                  <span className="font-bold text-rose-600">
                    ETB {inspectInvoice.balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setPrintInvoice(inspectInvoice);
                  setInspectInvoice(null);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <Printer className="w-4 h-4" /> Open Print Certificate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT CERTIFICATE MODAL */}
      {printInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-6 max-h-[95vh] overflow-y-auto">
            {/* Modal Controls */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 print:hidden">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Official Document Preview &bull; Form OF/AGA/FIN/012 (Model CR-01)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-4 h-4" /> Print Form
                </button>
                <button
                  onClick={() => setPrintInvoice(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Official Printable Form Content */}
            <div className="p-8 bg-white text-slate-950 font-serif border border-slate-300 rounded-xl space-y-6 shadow-xs">
              {/* Header */}
              <div className="border-b-2 border-slate-900 pb-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h2 className="text-xl font-black uppercase tracking-tight text-slate-900">
                      {companyNameEn}
                    </h2>
                    <h3 className="text-sm font-bold text-slate-700 font-sans">
                      {companyNameAm}
                    </h3>
                    <p className="text-[11px] text-slate-600 font-sans">
                      Finance &amp; Commercial Directorate &bull; Accounts Receivable Command
                    </p>
                  </div>
                  <div className="text-right text-[10px] font-sans space-y-0.5">
                    <div className="font-bold text-xs font-mono text-slate-900">
                      FORM OF/AGA/FIN/012
                    </div>
                    <div className="text-slate-600">Model CR-01 &bull; Issue 02 &bull; 2026</div>
                    <div className="font-mono text-slate-600">Ref: {printInvoice.docRef}</div>
                    <div className="text-slate-600">Date: {formatDeterministicDate(printInvoice.issueDate)}</div>
                  </div>
                </div>

                <div className="text-center pt-4">
                  <div className="inline-block border-y-2 border-slate-900 py-1 px-8">
                    <h1 className="text-base font-black tracking-wide uppercase">
                      Client Interim Payment Certificate &amp; Tax Invoice
                    </h1>
                    <div className="text-xs font-bold font-sans text-slate-700">
                      የአሰሪ/ደንበኞች ጊዜያዊ ክፍያ ደረሰኝ እና የግብር ሰነድ
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Particulars */}
              <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                <div className="space-y-1.5 border border-slate-300 p-3 rounded-md bg-slate-50/50">
                  <div>
                    <span className="font-bold text-slate-600">Invoice Reference No: </span>
                    <span className="font-mono font-bold text-blue-900">{printInvoice.invoiceNo}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Client / Employer: </span>
                    <span className="font-bold text-slate-900">{printInvoice.clientName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Employer TIN: </span>
                    <span className="font-mono text-slate-800">{printInvoice.clientTin || "N/A"}</span>
                  </div>
                </div>

                <div className="space-y-1.5 border border-slate-300 p-3 rounded-md bg-slate-50/50">
                  <div>
                    <span className="font-bold text-slate-600">Project Name: </span>
                    <span className="font-bold text-slate-900">{printInvoice.projectName}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Billing Period: </span>
                    <span className="font-bold text-slate-900">{printInvoice.billingPeriod}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">Client IPC No: </span>
                    <span className="font-mono font-bold text-blue-900">{printInvoice.ipcNumber || "N/A"}</span>
                  </div>
                </div>
              </div>

              {/* Valuation Breakdown Table */}
              <div className="space-y-2 text-xs font-sans">
                <div className="font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
                  1. Interim Valuation &amp; Statutory Tax Breakdown
                </div>
                <table className="w-full text-xs text-left border border-slate-300 border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 font-bold">1.1 Gross Executed Work Valuation</td>
                      <td className="p-2 text-right font-mono font-bold text-slate-900">
                        ETB {printInvoice.grossValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 text-slate-600">1.2 Less: 20% Advance Payment Amortization Recovery</td>
                      <td className="p-2 text-right font-mono text-amber-700">
                        -ETB {printInvoice.advanceAmortization.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 text-slate-600">1.3 Less: 5% Contractual Retention Guarantee Withholding</td>
                      <td className="p-2 text-right font-mono text-indigo-700">
                        -ETB {printInvoice.retentionWithheld.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 text-slate-600">1.4 Add: 15% Value Added Tax (VAT Proc. 285/2002)</td>
                      <td className="p-2 text-right font-mono text-emerald-700">
                        +ETB {printInvoice.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-2 text-slate-600">1.5 Less: 2% Statutory Withholding Tax (WHT Proc. 979/2016)</td>
                      <td className="p-2 text-right font-mono text-rose-700">
                        -ETB {printInvoice.whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                    <tr className="bg-blue-50/80 font-bold border-t-2 border-slate-900">
                      <td className="p-2 text-sm text-blue-900">1.6 NET AMOUNT PAYABLE BY CLIENT</td>
                      <td className="p-2 text-right font-mono text-base font-black text-blue-900">
                        ETB {printInvoice.netAmountBilled.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 4-Tier Endorsement Signatures */}
              <div className="border border-slate-300 pt-3 pb-4 px-4 rounded-md space-y-3 font-sans">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200 pb-1">
                  4-Tier Commercial Revenue Governance Matrix
                </div>
                <div className="grid grid-cols-4 gap-4 text-[10px]">
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">1. Commercial QS</span>
                    <div className="font-bold text-slate-900">{printInvoice.preparedBy}</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">2. Chief Cashier</span>
                    <div className="font-bold text-slate-900">W/ro Senait Kebede</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">3. Finance Director</span>
                    <div className="font-bold text-slate-900">{printInvoice.approvedBy}</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block uppercase">4. Managing Director</span>
                    <div className="font-bold text-slate-900">Ato Tamirat Negash</div>
                    <div className="text-slate-400">Sig: _____________</div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="text-[9px] text-slate-500 font-sans flex items-center justify-between border-t border-slate-200 pt-2">
                <span>FORM OF/AGA/FIN/012 &bull; MODEL CR-01 &bull; TNT CONSTRUCTION &amp; TRADING ERP</span>
                <span>Page 1 of 1 &bull; Verification QR: [SECURE-INV-2026-ETH]</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
