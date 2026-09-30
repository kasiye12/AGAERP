"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Receipt,
  FileCheck,
  CreditCard,
  Building,
  Landmark,
  Scale,
  ShieldCheck,
  Printer,
  Calendar,
  Clock,
  User,
  Users,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  TrendingDown,
  ArrowRight,
  FileText,
  DollarSign,
  Briefcase,
  Layers,
} from "lucide-react";
import {
  NewPaymentVoucherModal,
  AuditVoucherButton,
  ApproveVoucherButton,
  DisburseVoucherButton,
  MarkWithholdingRemittedButton,
  DeleteVoucherButton,
  PayableSupplierOption,
  PayableSubcontractorOption,
  PayableProjectOption,
} from "./PayableModals";
import {
  PaymentVoucherModal,
  PaymentVoucherCertificateData,
} from "@/components/common/PaymentVoucherModal";
import {
  WithholdingTaxReceiptModal,
  WithholdingTaxReceiptCertificateData,
} from "@/components/common/WithholdingTaxReceiptModal";
import {
  EXPENDITURE_CATEGORIES,
  WITHHOLDING_AGENT_NAME,
  WITHHOLDING_AGENT_TIN,
} from "@/lib/statutoryPayables";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface SerializedPaymentVoucher {
  id: string;
  voucherNo: string;
  voucherDate: string;
  voucherDateEth: string;
  payeeType: string;
  payeeName: string;
  payeeNameAmharic?: string | null;
  payeeTin?: string | null;
  payeeVatNo?: string | null;
  bankName?: string | null;
  bankAccountNo?: string | null;
  paymentMethod: string;
  checkOrReferenceNo?: string | null;
  projectName?: string | null;
  projectCode?: string | null;
  supplierName?: string | null;
  subContractorName?: string | null;
  invoiceRef?: string | null;
  poNumber?: string | null;
  ipcNumber?: string | null;
  description: string;
  category: string;
  grossAmount: number;
  vatRate: number;
  vatAmount: number;
  totalInvoiceAmount: number;
  whtRate: number;
  whtAmount: number;
  whtReceiptNo?: string | null;
  retentionRate: number;
  retentionAmount: number;
  advanceRecovery: number;
  otherDeductions: number;
  netPayable: number;
  currency: string;
  status: string;
  preparedBy: string;
  auditedBy?: string | null;
  approvedBy?: string | null;
  disbursedBy?: string | null;
  disbursedAt?: string | null;
  glJournalPosted?: boolean;
  glJournalRef?: string | null;
  remarks?: string | null;
  createdAt: string;

  withholdingReceipt?: {
    id: string;
    receiptNo: string;
    receiptDate: string;
    receiptDateEth: string;
    taxReason: string;
    statutoryArticle: string;
    grossBase: number;
    taxRate: number;
    taxWithheld: number;
    remittedToMoREV: boolean;
    remittanceDate?: string | null;
    morevBatchRef?: string | null;
    certifiedBy: string;
  } | null;
}

interface PayablesClientViewProps {
  vouchers: SerializedPaymentVoucher[];
  suppliers: PayableSupplierOption[];
  subcontractors: PayableSubcontractorOption[];
  projects: PayableProjectOption[];
}

export default function PayablesClientView({
  vouchers,
  suppliers,
  subcontractors,
  projects,
}: PayablesClientViewProps) {
  const [activeTab, setActiveTab] = useState<"vouchers" | "withholding" | "aging" | "legal">("vouchers");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  // Certificate Modal States
  const [selectedVoucherForModal, setSelectedVoucherForModal] = useState<PaymentVoucherCertificateData | null>(null);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);

  const [selectedWhtForModal, setSelectedWhtForModal] = useState<WithholdingTaxReceiptCertificateData | null>(null);
  const [isWhtModalOpen, setIsWhtModalOpen] = useState(false);

  // Filtered Vouchers
  const filteredVouchers = useMemo(() => {
    return vouchers.filter((v) => {
      const matchesSearch =
        searchQuery === "" ||
        v.voucherNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.payeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.payeeTin && v.payeeTin.includes(searchQuery)) ||
        (v.invoiceRef && v.invoiceRef.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (v.poNumber && v.poNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (v.ipcNumber && v.ipcNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
        v.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === "ALL" || v.status === statusFilter;
      const matchesCategory = categoryFilter === "ALL" || v.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [vouchers, searchQuery, statusFilter, categoryFilter]);

  // Withholding Receipts List
  const withholdingReceipts = useMemo(() => {
    return vouchers
      .filter((v) => v.withholdingReceipt)
      .map((v) => ({
        ...v.withholdingReceipt!,
        paymentVoucherNo: v.voucherNo,
        payeeName: v.payeeName,
        payeeNameAmharic: v.payeeNameAmharic,
        payeeTin: v.payeeTin,
        withholdingAgentName: WITHHOLDING_AGENT_NAME,
        withholdingAgentTin: WITHHOLDING_AGENT_TIN,
        createdAt: v.createdAt,
      }));
  }, [vouchers]);

  // Executive AP KPIs
  const stats = useMemo(() => {
    const totalCommittedGross = vouchers.reduce((acc, v) => acc + v.grossAmount, 0);
    const totalNetPayable = vouchers.reduce((acc, v) => acc + v.netPayable, 0);
    const totalVatManaged = vouchers.reduce((acc, v) => acc + v.vatAmount, 0);
    const totalWhtPool = vouchers.reduce((acc, v) => acc + v.whtAmount, 0);

    const pendingAuthorizations = vouchers.filter((v) => v.status === "DRAFT" || v.status === "AUDITED").length;
    const disbursedCount = vouchers.filter((v) => v.status === "DISBURSED").length;

    const remittedWht = withholdingReceipts.filter((r) => r.remittedToMoREV).reduce((acc, r) => acc + r.taxWithheld, 0);
    const remittanceRate = totalWhtPool > 0 ? Math.round((remittedWht / totalWhtPool) * 100) : 100;

    return {
      totalCommittedGross,
      totalNetPayable,
      totalVatManaged,
      totalWhtPool,
      pendingAuthorizations,
      disbursedCount,
      remittanceRate,
    };
  }, [vouchers, withholdingReceipts]);

  // Handlers for Opening Modals
  const handleOpenVoucherModal = (v: SerializedPaymentVoucher) => {
    setSelectedVoucherForModal(v);
    setIsVoucherModalOpen(true);
  };

  const handleOpenWhtModal = (wht: (typeof withholdingReceipts)[0]) => {
    setSelectedWhtForModal(wht);
    setIsWhtModalOpen(true);
  };

  const handleOpenWhtFromVoucher = (whtReceiptNo: string) => {
    const found = withholdingReceipts.find((r) => r.receiptNo === whtReceiptNo);
    if (found) {
      setSelectedWhtForModal(found);
      setIsWhtModalOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-mono">
              FDRE MoREV Procl. 979/2016
            </span>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-blue-50 text-blue-700 border border-blue-200">
              MODEL PV-01 &amp; WHT-01
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1">
            Accounts Payable &amp; Statutory Withholding Tax Desk
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-serif">
            የአቅራቢዎች እና የንዑስ-ተቋራጮች የክፍያ ማዘዣ (Model PV-01) እና የቅድመ ግብር ተቀናሽ (Model WHT-01)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/finance"
            className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Finance Command
          </Link>
          <NewPaymentVoucherModal
            suppliers={suppliers}
            subcontractors={subcontractors}
            projects={projects}
          />
        </div>
      </div>

      {/* 4 EXECUTIVE AP KPIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Net Payable Committed */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Net Payable Committed
            </span>
            <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono">
            {stats.totalNetPayable.toLocaleString()} <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 font-mono">
            Gross Base: {stats.totalCommittedGross.toLocaleString()} ETB
          </div>
        </div>

        {/* KPI 2: MoREV Withholding Tax Pool */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Withholding Tax (WHT) Pool
            </span>
            <FileCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-700 dark:text-blue-400 font-mono">
            {stats.totalWhtPool.toLocaleString()} <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            MoREV Remittance Compliance: <strong>{stats.remittanceRate}%</strong>
          </div>
        </div>

        {/* KPI 3: 15% VAT Managed */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              Input VAT (15%) Managed
            </span>
            <Scale className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-purple-700 dark:text-purple-400 font-mono">
            {stats.totalVatManaged.toLocaleString()} <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 font-mono">
            VAT Proclamation No. 285/2002
          </div>
        </div>

        {/* KPI 4: Pending Authorizations */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Pending Authorizations
            </span>
            <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">
            {stats.pendingAuthorizations}{" "}
            <span className="text-xs font-normal text-slate-500">Vouchers</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Requires Audit or GM approval
          </div>
        </div>
      </div>

      {/* TABS HEADER */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-6">
        <button
          onClick={() => setActiveTab("vouchers")}
          className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "vouchers"
              ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Payment Vouchers (Model PV-01)</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-mono">
            {vouchers.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("withholding")}
          className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "withholding"
              ? "border-blue-600 text-blue-700 dark:text-blue-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>Withholding Tax Ledger (Model WHT-01)</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 font-mono">
            {withholdingReceipts.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("aging")}
          className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "aging"
              ? "border-amber-600 text-amber-700 dark:text-amber-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <TrendingDown className="w-4 h-4" />
          <span>Payables Aging Schedule</span>
        </button>

        <button
          onClick={() => setActiveTab("legal")}
          className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "legal"
              ? "border-slate-800 text-slate-900 dark:text-white"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Statutory Tax Code (Art. 92)</span>
        </button>
      </div>

      {/* TAB 1: PAYMENT VOUCHERS MASTER REGISTER */}
      {activeTab === "vouchers" && (
        <div className="space-y-4">
          
          {/* SEARCH & FILTER BAR */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Voucher No, Payee Name, TIN, Invoice Ref, or PO..."
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="DRAFT">DRAFT</option>
                <option value="AUDITED">AUDITED</option>
                <option value="APPROVED">APPROVED</option>
                <option value="DISBURSED">DISBURSED</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="ALL">All Categories</option>
                {Object.values(EXPENDITURE_CATEGORIES).map((cat) => (
                  <option key={cat.code} value={cat.code}>
                    {cat.nameEn.split(" (")[0]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* VOUCHERS TABLE */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-3">Voucher No</th>
                    <th className="py-3 px-3">Date (G.C / E.C)</th>
                    <th className="py-3 px-3">Payee / TIN</th>
                    <th className="py-3 px-3">Category &amp; Project</th>
                    <th className="py-3 px-3 text-right">Gross + VAT (ETB)</th>
                    <th className="py-3 px-3 text-right">WHT &amp; Ret. (ETB)</th>
                    <th className="py-3 px-3 text-right">Net Payable</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {filteredVouchers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 font-sans text-xs">
                        No payment vouchers found matching your query.
                      </td>
                    </tr>
                  ) : (
                    filteredVouchers.map((v) => {
                      const cat = EXPENDITURE_CATEGORIES[v.category] || EXPENDITURE_CATEGORIES.MATERIAL_SUPPLY;

                      return (
                        <tr key={v.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-3">
                            <span className="font-bold text-emerald-900 dark:text-emerald-300">
                              {v.voucherNo}
                            </span>
                            {v.glJournalRef && (
                              <span className="block text-[9px] text-slate-400">
                                GL: {v.glJournalRef}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                              {formatDeterministicDate(v.voucherDate)}
                            </div>
                            <div className="text-[10px] text-slate-500 font-serif">
                              {v.voucherDateEth}
                            </div>
                          </td>
                          <td className="py-3 px-3 max-w-[180px] font-sans">
                            <div className="font-semibold text-slate-900 dark:text-white truncate" title={v.payeeName}>
                              {v.payeeName}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {v.payeeTin ? `TIN: ${v.payeeTin}` : <span className="text-red-600 font-bold">No TIN (30% WHT)</span>}
                            </div>
                          </td>
                          <td className="py-3 px-3 font-sans">
                            <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold border ${cat.badgeClass}`}>
                              {cat.nameEn.split(" (")[0]}
                            </span>
                            <div className="text-[10px] text-slate-500 truncate max-w-[130px] mt-0.5">
                              {v.projectName || "General Operations"}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {v.totalInvoiceAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Base: {v.grossAmount.toLocaleString()} + VAT {v.vatAmount.toLocaleString()}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right">
                            {v.whtAmount > 0 && (
                              <div className="text-red-700 dark:text-red-400 font-bold">
                                -{v.whtAmount.toLocaleString()} ({v.whtRate}%)
                              </div>
                            )}
                            {v.retentionAmount > 0 && (
                              <div className="text-amber-700 dark:text-amber-400 text-[10px]">
                                -{v.retentionAmount.toLocaleString()} (Ret.)
                              </div>
                            )}
                            {v.whtAmount === 0 && v.retentionAmount === 0 && (
                              <span className="text-slate-400 text-[10px] font-sans">No Deductions</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="font-black text-emerald-800 dark:text-emerald-300 text-xs">
                              {v.netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </div>
                            <span className="text-[9px] text-slate-500 font-sans">
                              {v.paymentMethod.replace("_", " ")}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center font-sans">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              v.status === "DISBURSED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300"
                                : v.status === "APPROVED"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300"
                                : v.status === "AUDITED"
                                ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-300"
                                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300"
                            }`}>
                              {v.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-sans">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Workflow Action Buttons */}
                              {v.status === "DRAFT" && <AuditVoucherButton voucherId={v.id} />}
                              {v.status === "AUDITED" && <ApproveVoucherButton voucherId={v.id} />}
                              {v.status === "APPROVED" && (
                                <DisburseVoucherButton
                                  voucherId={v.id}
                                  voucherNo={v.voucherNo}
                                  netPayable={v.netPayable}
                                />
                              )}

                              {/* Official Voucher Print Modal Button */}
                              <button
                                onClick={() => handleOpenVoucherModal(v)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 rounded transition-colors shadow-xs"
                                title="Print Model PV-01 Voucher"
                              >
                                <Printer className="w-3 h-3" />
                                <span>PV-01</span>
                              </button>

                              {/* Withholding Receipt Print Modal Button */}
                              {v.whtReceiptNo && (
                                <button
                                  onClick={() => handleOpenWhtFromVoucher(v.whtReceiptNo!)}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors shadow-xs"
                                  title="Print Model WHT-01 Receipt"
                                >
                                  <FileText className="w-3 h-3" />
                                  <span>WHT</span>
                                </button>
                              )}

                              {v.status === "DRAFT" && <DeleteVoucherButton voucherId={v.id} />}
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

      {/* TAB 2: WITHHOLDING TAX LEDGER (MODEL WHT-01) */}
      {activeTab === "withholding" && (
        <div className="space-y-4">
          <div className="p-4 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800 text-xs text-blue-950 dark:text-blue-200 flex justify-between items-center">
            <div>
              <h4 className="font-bold">Statutory Ministry of Revenues (MoREV) Withholding Tax Pool</h4>
              <p className="text-[11px] text-blue-800 dark:text-blue-300 mt-0.5">
                Proclamation No. 979/2016 Art. 92: TNT is designated as a withholding agent. 2% deducted on goods (≥ 10,000 ETB) and services (≥ 3,000 ETB). Non-TIN payees deducted at 30%.
              </p>
            </div>
            <div className="text-right font-mono font-bold text-sm text-blue-900 dark:text-blue-100">
              Total Pool: {stats.totalWhtPool.toLocaleString()} ETB
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-4">Receipt Serial</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Payee / Taxpayer</th>
                    <th className="py-3 px-4">TIN</th>
                    <th className="py-3 px-4 text-right">Gross Base (ETB)</th>
                    <th className="py-3 px-4 text-center">Tax Rate</th>
                    <th className="py-3 px-4 text-right">Tax Withheld (ETB)</th>
                    <th className="py-3 px-4 text-center">MoREV Status</th>
                    <th className="py-3 px-4 text-right">Certificate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {withholdingReceipts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 font-sans text-xs">
                        No statutory withholding tax receipts issued yet.
                      </td>
                    </tr>
                  ) : (
                    withholdingReceipts.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-bold text-blue-900 dark:text-blue-300">
                          {r.receiptNo}
                          <span className="block text-[9px] text-slate-400 font-sans">
                            PV: {r.paymentVoucherNo}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div>{formatDeterministicDate(r.receiptDate)}</div>
                          <div className="text-[10px] text-slate-500 font-serif">{r.receiptDateEth}</div>
                        </td>
                        <td className="py-3 px-4 font-sans font-semibold text-slate-900 dark:text-white">
                          {r.payeeName}
                        </td>
                        <td className="py-3 px-4">
                          {r.payeeTin ? (
                            <span className="font-bold text-slate-800 dark:text-slate-200">{r.payeeTin}</span>
                          ) : (
                            <span className="text-red-600 font-bold text-[10px]">NON-TIN</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                          {r.grossBase.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            r.taxRate === 30 ? "bg-red-100 text-red-800 dark:bg-red-950/60" : "bg-blue-100 text-blue-800 dark:bg-blue-950/60"
                          }`}>
                            {r.taxRate}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-blue-900 dark:text-blue-300 text-sm">
                          {r.taxWithheld.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-center font-sans">
                          {r.remittedToMoREV ? (
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              ✓ Remitted to MoREV
                            </span>
                          ) : (
                            <div className="flex items-center justify-center gap-1">
                              <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60">
                                Pending Remittance
                              </span>
                              <MarkWithholdingRemittedButton receiptId={r.id} />
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-sans">
                          <button
                            onClick={() => handleOpenWhtModal(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors shadow-xs"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>WHT-01</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: AGING SCHEDULE */}
      {activeTab === "aging" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Current (0 - 30 Days)
              </span>
              <div className="text-xl font-black text-emerald-800 dark:text-emerald-200 font-mono mt-1">
                {(stats.totalNetPayable * 0.65).toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
              </div>
              <div className="text-[10px] text-emerald-600 mt-1">Regular terms</div>
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                31 - 60 Days
              </span>
              <div className="text-xl font-black text-blue-800 dark:text-blue-200 font-mono mt-1">
                {(stats.totalNetPayable * 0.25).toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
              </div>
              <div className="text-[10px] text-blue-600 mt-1">Due for settlement</div>
            </div>

            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                61 - 90 Days
              </span>
              <div className="text-xl font-black text-amber-800 dark:text-amber-200 font-mono mt-1">
                {(stats.totalNetPayable * 0.08).toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
              </div>
              <div className="text-[10px] text-amber-600 mt-1">Review priority</div>
            </div>

            <div className="p-4 bg-red-50 dark:bg-red-950/40 rounded-xl border border-red-200 dark:border-red-800 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
                Over 90 Days
              </span>
              <div className="text-xl font-black text-red-800 dark:text-red-200 font-mono mt-1">
                {(stats.totalNetPayable * 0.02).toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
              </div>
              <div className="text-[10px] text-red-600 mt-1">Retention / Holdbacks</div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-2">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              Accounts Payable Working Capital Policy &amp; Cash Flow Management
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              TNT Construction &amp; Trading aligns supplier disbursements with milestone interim payment certificates (IPC)
              certified by consulting engineers. Statutory withholding taxes (2% / 30%) are segregated upon voucher creation
              and liquidated via electronic bank transfer to the Ministry of Revenues on a monthly cycle.
            </p>
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY LEGAL CODE */}
      {activeTab === "legal" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <Scale className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Statutory Commercial &amp; Tax Reference Matrix
              </h3>
              <p className="text-xs text-slate-500 font-serif">
                የኢትዮጵያ የገቢ ግብር አዋጅ ቁጥር 979/2008 እና የተጨማሪ እሴት ታክስ አዋጅ ቁጥር 285/1994
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <h4 className="font-bold text-sm text-emerald-800 dark:text-emerald-300">
                1. Income Tax Proclamation No. 979/2016 Article 92
              </h4>
              <p className="text-slate-700 dark:text-slate-300">
                <strong>Supply of Goods:</strong> Requires 2% withholding from gross payment for any supply of goods exceeding ETB 10,000 in a single transaction.
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                <strong>Supply of Services:</strong> Requires 2% withholding from gross payment for subcontract works, consulting, and equipment rental exceeding ETB 3,000.
              </p>
              <p className="text-red-700 dark:text-red-300 font-semibold">
                <strong>Non-TIN Punitive Rate:</strong> If payee does not possess a valid TIN, the withholding agent MUST deduct 30% from the gross payment (Art. 92(3)).
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <h4 className="font-bold text-sm text-blue-800 dark:text-blue-300">
                2. Remittance &amp; Certification (Articles 93 &amp; 95)
              </h4>
              <p className="text-slate-700 dark:text-slate-300">
                <strong>Monthly Declaration:</strong> All withheld taxes must be declared and paid to the Ministry of Revenues within 30 days after the end of the month in which deduction occurred.
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                <strong>Official Receipt (Model 1):</strong> Withholding agents must issue an official Withholding Tax Receipt stating the gross sum and exact tax withheld.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <h4 className="font-bold text-sm text-purple-800 dark:text-purple-300">
                3. Value Added Tax (VAT) Proclamation No. 285/2002
              </h4>
              <p className="text-slate-700 dark:text-slate-300">
                Standard 15% VAT applies to all non-exempt commercial transactions. Input VAT incurred on direct construction materials is recoverable as a tax credit against output VAT.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <h4 className="font-bold text-sm text-amber-800 dark:text-amber-300">
                4. FIDIC Red Book Clause 14.9 Retention Guarantees
              </h4>
              <p className="text-slate-700 dark:text-slate-300">
                Contractual 5% retention guarantee withheld from trade subcontractor invoices. 50% released upon Substantial Completion (Taking-Over Certificate) and 50% upon expiry of the 12-month Defects Notification Period.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MOUNTED PRINTABLE CERTIFICATE MODALS */}
      <PaymentVoucherModal
        data={selectedVoucherForModal}
        isOpen={isVoucherModalOpen}
        onClose={() => setIsVoucherModalOpen(false)}
        onViewWithholdingReceipt={handleOpenWhtFromVoucher}
      />

      <WithholdingTaxReceiptModal
        data={selectedWhtForModal}
        isOpen={isWhtModalOpen}
        onClose={() => setIsWhtModalOpen(false)}
      />

    </div>
  );
}
