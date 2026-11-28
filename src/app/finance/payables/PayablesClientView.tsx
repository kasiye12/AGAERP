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
  Truck,
  Edit3,
  Building2,
  ExternalLink,
  FileSpreadsheet,
} from "lucide-react";
import {
  NewPaymentVoucherModal,
  ThreeWayMatchVoucherModal,
  EditPaymentVoucherModal,
  CreateIpcPaymentVoucherModal,
  AuditVoucherButton,
  ApproveVoucherButton,
  DisburseVoucherButton,
  MarkWithholdingRemittedButton,
  DeleteVoucherButton,
  PayableSupplierOption,
  PayableSubcontractorOption,
  PayableProjectOption,
  PayablePOOption,
  PayableEPCOption,
  PayableIPCOption,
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
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCompanySettings } from "@/components/common/useCompanySettings";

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

  equipmentPaymentCertificates?: {
    id: string;
    certificateNo: string;
    certificateDateEth: string;
    agreementNo: string;
    equipmentName: string;
    equipmentCode?: string | null;
    plateNumber?: string | null;
    workingHours: number;
    agreedHourlyRate: number;
    advanceRecoveryAmount: number;
    netPayable: number;
  }[];
}

interface PayablesClientViewProps {
  vouchers: SerializedPaymentVoucher[];
  suppliers: PayableSupplierOption[];
  subcontractors: PayableSubcontractorOption[];
  projects: PayableProjectOption[];
  purchaseOrders?: PayablePOOption[];
  equipmentPaymentCertificates?: PayableEPCOption[];
  subcontractorPaymentCertificates?: PayableIPCOption[];
  initialPaymentMethod?: string;
  initialSearch?: string;
}

export default function PayablesClientView({
  vouchers,
  suppliers,
  subcontractors,
  projects,
  purchaseOrders = [],
  equipmentPaymentCertificates = [],
  subcontractorPaymentCertificates = [],
  initialPaymentMethod,
  initialSearch,
}: PayablesClientViewProps) {
  const settings = useCompanySettings();
  const [activeTab, setActiveTab] = useState<
    "vouchers" | "threeway" | "subcontractor" | "withholding" | "aging" | "legal"
  >("vouchers");
  const [searchQuery, setSearchQuery] = useState(initialSearch || "");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState(initialPaymentMethod || "ALL");
  const [whtSearchQuery, setWhtSearchQuery] = useState("");
  const [whtStatusFilter, setWhtStatusFilter] = useState("ALL");

  // Subcontractor IPC Settlement States
  const [selectedIpcForModal, setSelectedIpcForModal] = useState<PayableIPCOption | null>(null);
  const [isIpcVoucherModalOpen, setIsIpcVoucherModalOpen] = useState(false);
  const [ipcSearchQuery, setIpcSearchQuery] = useState("");
  const [ipcProjectFilter, setIpcProjectFilter] = useState("ALL");
  const [ipcSuccessMessage, setIpcSuccessMessage] = useState<string | null>(null);

  // Certificate Modal States
  const [selectedVoucherForModal, setSelectedVoucherForModal] = useState<PaymentVoucherCertificateData | null>(null);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);

  const [selectedWhtForModal, setSelectedWhtForModal] = useState<WithholdingTaxReceiptCertificateData | null>(null);
  const [isWhtModalOpen, setIsWhtModalOpen] = useState(false);

  const [editingVoucher, setEditingVoucher] = useState<SerializedPaymentVoucher | null>(null);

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
        v.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.equipmentPaymentCertificates &&
          v.equipmentPaymentCertificates.some(
            (epc) =>
              epc.certificateNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
              epc.agreementNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
              epc.equipmentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
              (epc.equipmentCode && epc.equipmentCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
              (epc.plateNumber && epc.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()))
          ));

      const matchesStatus = statusFilter === "ALL" || v.status === statusFilter;
      const matchesCategory = categoryFilter === "ALL" || v.category === categoryFilter;
      const matchesPaymentMethod =
        paymentMethodFilter === "ALL" ||
        v.paymentMethod === paymentMethodFilter ||
        (paymentMethodFilter === "CHECK" && v.paymentMethod === "CHEQUE");

      return matchesSearch && matchesStatus && matchesCategory && matchesPaymentMethod;
    });
  }, [vouchers, searchQuery, statusFilter, categoryFilter, paymentMethodFilter]);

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
        withholdingAgentName: settings.companyNameEn,
        withholdingAgentTin: settings.tinNumber,
        createdAt: v.createdAt,
      }));
  }, [vouchers, settings.companyNameEn, settings.tinNumber]);

  // Filtered Withholding Receipts
  const filteredWithholdingReceipts = useMemo(() => {
    return withholdingReceipts.filter((r) => {
      const q = whtSearchQuery.trim().toLowerCase();
      const matchesSearch =
        q === "" ||
        r.receiptNo.toLowerCase().includes(q) ||
        r.paymentVoucherNo.toLowerCase().includes(q) ||
        r.payeeName.toLowerCase().includes(q) ||
        (r.payeeTin && r.payeeTin.toLowerCase().includes(q)) ||
        (r.morevBatchRef && r.morevBatchRef.toLowerCase().includes(q));

      let matchesStatus = true;
      if (whtStatusFilter === "REMITTED") {
        matchesStatus = r.remittedToMoREV;
      } else if (whtStatusFilter === "PENDING") {
        matchesStatus = !r.remittedToMoREV;
      } else if (whtStatusFilter === "TIN_3" || whtStatusFilter === "TIN_2") {
        matchesStatus = r.taxRate === 3 || r.taxRate === 2;
      } else if (whtStatusFilter === "NON_TIN_30") {
        matchesStatus = r.taxRate === 30;
      }

      return matchesSearch && matchesStatus;
    });
  }, [withholdingReceipts, whtSearchQuery, whtStatusFilter]);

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

  // Filtered Subcontractor IPCs
  const filteredIPCs = useMemo(() => {
    return subcontractorPaymentCertificates.filter((ipc) => {
      const query = ipcSearchQuery.toLowerCase();
      const matchesSearch =
        ipcSearchQuery === "" ||
        ipc.certificateNo.toLowerCase().includes(query) ||
        ipc.subContractorName.toLowerCase().includes(query) ||
        ipc.subContractorTrade.toLowerCase().includes(query) ||
        (ipc.projectName && ipc.projectName.toLowerCase().includes(query)) ||
        (ipc.subContractorTin && ipc.subContractorTin.includes(query)) ||
        ipc.description.toLowerCase().includes(query);
      const matchesProject = ipcProjectFilter === "ALL" || ipc.projectId === ipcProjectFilter;
      return matchesSearch && matchesProject;
    });
  }, [subcontractorPaymentCertificates, ipcSearchQuery, ipcProjectFilter]);

  const ipcMetrics = useMemo(() => {
    const totalGross = subcontractorPaymentCertificates.reduce((acc, c) => acc + c.grossAmount, 0);
    const totalAdvance = subcontractorPaymentCertificates.reduce((acc, c) => acc + c.advanceDeduction, 0);
    const totalRetention = subcontractorPaymentCertificates.reduce((acc, c) => acc + c.retentionDeduction, 0);
    const totalNet = subcontractorPaymentCertificates.reduce((acc, c) => acc + c.netPayable, 0);
    return { totalGross, totalAdvance, totalRetention, totalNet };
  }, [subcontractorPaymentCertificates]);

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
          <Link
            href="/finance/payables/reports/payment-voucher"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Official Payment Voucher Suite (OF-001)
          </Link>
          <Link
            href="/finance/payables/reports/of-024"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-lg shadow-xs transition-colors"
            title="Form OF/AGA/FIN/024 • Statutory Tax Withholding & MoREV Declaration Dossier (MODEL WHT-01)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            OF-024 Dossier
          </Link>
          <Link
            href="/finance/payables/reports/withholding-tax"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-xs transition-colors"
          >
            <FileCheck className="w-3.5 h-3.5" />
            Withholding Tax Suite (OF-002)
          </Link>
          {purchaseOrders.length > 0 && (
            <ThreeWayMatchVoucherModal purchaseOrders={purchaseOrders} />
          )}
          <NewPaymentVoucherModal
            suppliers={suppliers}
            subcontractors={subcontractors}
            projects={projects}
            equipmentPaymentCertificates={equipmentPaymentCertificates}
            subcontractorPaymentCertificates={subcontractorPaymentCertificates}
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

      {/* PENDING EPC SETTLEMENT NOTICE */}
      {equipmentPaymentCertificates.length > 0 && (
        <div className="p-4 bg-gradient-to-r from-purple-50 via-indigo-50 to-blue-50 dark:from-purple-950/40 dark:via-indigo-950/40 dark:to-blue-950/40 border border-purple-200 dark:border-purple-800/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 rounded-xl">
              <Truck className="w-5 h-5" />
            </span>
            <div>
              <div className="text-xs font-bold text-purple-950 dark:text-purple-200 flex items-center gap-2">
                <span>Certified Equipment Payment Certificates Awaiting AP Settlement (Model EPC-01)</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-purple-200/80 dark:bg-purple-900 text-purple-800 dark:text-purple-200 font-bold">
                  {equipmentPaymentCertificates.length} EPCs Pending
                </span>
              </div>
              <p className="text-[11px] text-purple-700 dark:text-purple-300 mt-0.5">
                Total Net Amount: {equipmentPaymentCertificates.reduce((sum, e) => sum + e.netPayable, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB with advance payment amortization &amp; fuel deductions.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/equipment/rentals?tab=certificates"
              className="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-700 hover:bg-purple-50 transition shadow-xs"
            >
              Inspect EPC Registry &rarr;
            </Link>
          </div>
        </div>
      )}

      {/* Official ISO Document Suite Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-950 to-slate-900 text-white p-4 rounded-2xl shadow-sm border border-emerald-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-600/30 border border-emerald-400/40 rounded-xl text-emerald-300 shrink-0">
            <Printer className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-emerald-200">
                Official ISO Document Engine • OF/AGA/FIN/001
              </span>
              <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                MoREV Art. 92 &amp; ISO 9001:2015
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Print official bounded 3-way match settlement certificates, statutory withholding declarations, and 4-tier internal control payment vouchers (Model PV-01).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/finance/payables/reports/payment-voucher"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-950 bg-emerald-300 hover:bg-emerald-200 rounded-xl shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Open Voucher Engine
          </Link>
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
          onClick={() => setActiveTab("threeway")}
          className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "threeway"
              ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>3-Way Match &amp; PO Reconciliation Desk</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 font-mono">
            {purchaseOrders.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("subcontractor")}
          className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === "subcontractor"
              ? "border-blue-600 text-blue-700 dark:text-blue-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <Building2 className="w-4 h-4 text-blue-600" />
          <span>Subcontractor IPCs</span>
          {subcontractorPaymentCertificates.length > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-mono font-bold">
              {subcontractorPaymentCertificates.length}
            </span>
          )}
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

            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <div className="w-full sm:w-48">
                <SearchableSelect
                  options={[
                    { value: "ALL", label: "All Statuses", badge: "ALL", badgeColor: "slate" },
                    { value: "DRAFT", label: "DRAFT (Pending)", badge: "DRAFT", badgeColor: "slate" },
                    { value: "AUDITED", label: "AUDITED (Cleared)", badge: "AUDITED", badgeColor: "blue" },
                    { value: "APPROVED", label: "APPROVED (Authorized)", badge: "APPROVED", badgeColor: "emerald" },
                    { value: "DISBURSED", label: "DISBURSED (Settled)", badge: "DISBURSED", badgeColor: "purple" },
                  ]}
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val)}
                  placeholder="Filter Status..."
                  allowCustom={false}
                />
              </div>

              <div className="w-full sm:w-56">
                <SearchableSelect
                  options={[
                    { value: "ALL", label: "All Categories", badge: "ALL", badgeColor: "slate" },
                    ...Object.values(EXPENDITURE_CATEGORIES).map((cat) => ({
                      value: cat.code,
                      label: cat.nameEn.split(" (")[0],
                      subLabel: cat.nameAm,
                      badge: cat.code.replace("_", " "),
                      badgeColor: "emerald" as const,
                    })),
                  ]}
                  value={categoryFilter}
                  onChange={(val) => setCategoryFilter(val)}
                  placeholder="Filter Category..."
                  allowCustom={false}
                />
              </div>

              <div className="w-full sm:w-56">
                <SearchableSelect
                  options={[
                    { value: "ALL", label: "All Payment Methods", badge: "ALL", badgeColor: "slate" },
                    { value: "CHECK", label: "Cheque Payment", subLabel: "Bank Crossed Check", badge: "CHEQUE", badgeColor: "amber" },
                    { value: "CASH", label: "Cash Payment", subLabel: "Petty / Imprest Cash", badge: "CASH", badgeColor: "emerald" },
                    { value: "BANK_TRANSFER", label: "Bank Transfer Payment", subLabel: "Direct Account Transfer", badge: "TRANSFER", badgeColor: "blue" },
                  ]}
                  value={paymentMethodFilter}
                  onChange={(val) => setPaymentMethodFilter(val)}
                  placeholder="Filter Payment Method..."
                  allowCustom={false}
                />
              </div>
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
                            <button
                              type="button"
                              onClick={() => handleOpenVoucherModal(v)}
                              className="font-bold text-emerald-900 dark:text-emerald-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:underline text-left cursor-pointer"
                              title="Click to view payment voucher certificate"
                            >
                              {v.voucherNo}
                            </button>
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
                            {v.ipcNumber && (
                              <div className="mt-1">
                                <Link
                                  href={`/contracts/certificates`}
                                  className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-blue-700 hover:text-blue-900 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900 transition-colors"
                                  title={`View Subcontractor IPC: ${v.ipcNumber}`}
                                >
                                  <FileText className="w-2.5 h-2.5 text-blue-600" />
                                  <span>{v.ipcNumber}</span>
                                </Link>
                              </div>
                            )}
                            {v.equipmentPaymentCertificates && v.equipmentPaymentCertificates.length > 0 && (
                              <div className="mt-1 space-y-0.5">
                                {v.equipmentPaymentCertificates.map((epc) => (
                                  <Link
                                    key={epc.id}
                                    href={`/equipment/rentals/certificates/${epc.id}`}
                                    className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-blue-700 hover:text-blue-900 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1 py-0.5 rounded border border-blue-200 dark:border-blue-900 transition-colors"
                                    title={`View Model EPC-01: ${epc.certificateNo} (${epc.equipmentName})`}
                                  >
                                    <Truck className="w-2.5 h-2.5 text-blue-600" />
                                    <span>{epc.certificateNo}</span>
                                  </Link>
                                ))}
                              </div>
                            )}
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
                            <div className="mt-0.5">
                              {v.paymentMethod === "CHECK" || v.paymentMethod === "CHEQUE" ? (
                                <div className="flex flex-col items-end gap-0.5">
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                    Cheque Payment
                                  </span>
                                  {v.checkOrReferenceNo ? (
                                    <Link
                                      href={`/finance/checks?search=${encodeURIComponent(v.checkOrReferenceNo)}`}
                                      className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold text-blue-600 hover:text-blue-800 dark:text-blue-400 hover:underline"
                                      title="View Linked Cheque in Cheque Management"
                                    >
                                      <span>№ {v.checkOrReferenceNo}</span>
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </Link>
                                  ) : (
                                    <Link
                                      href={`/finance/checks`}
                                      className="text-[8.5px] text-slate-400 hover:text-blue-600 italic"
                                      title="Issue or Link Cheque in Cheque Management"
                                    >
                                      + Assign Cheque
                                    </Link>
                                  )}
                                </div>
                              ) : v.paymentMethod === "CASH" ? (
                                <div className="flex flex-col items-end gap-0.5">
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                    Cash Payment
                                  </span>
                                  {v.checkOrReferenceNo && (
                                    <span className="text-[9px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                      Ref: {v.checkOrReferenceNo}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div className="flex flex-col items-end gap-0.5">
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                    Bank Transfer Payment
                                  </span>
                                  {v.checkOrReferenceNo && (
                                    <span className="text-[9px] font-mono font-bold text-blue-700 dark:text-blue-400">
                                      FT: {v.checkOrReferenceNo}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center font-sans">
                            <StatusBadge
                              status={
                                v.status === "DISBURSED" || v.status === "PAID"
                                  ? "Paid"
                                  : v.status === "APPROVED"
                                  ? "Approved"
                                  : "Pending"
                              }
                            />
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
                                  initialPaymentMethod={v.paymentMethod}
                                  initialReferenceNo={v.checkOrReferenceNo}
                                />
                              )}
                              {(v.status === "DISBURSED" || v.status === "PAID") && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold text-emerald-800 bg-emerald-100 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Paid</span>
                                </span>
                              )}

                              {/* Direct ISO Report Print Link (OF/AGA/FIN/001) */}
                              <Link
                                href={`/finance/payables/reports/payment-voucher?id=${v.id}`}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold text-emerald-900 dark:text-emerald-300 bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 rounded transition-colors shadow-xs border border-emerald-300 dark:border-emerald-800"
                                title="Print Official ISO Certificate OF/AGA/FIN/001"
                              >
                                <Printer className="w-3 h-3" />
                                <span>OF-001</span>
                              </Link>

                              {/* Official Voucher Print Modal Button */}
                              <button
                                onClick={() => handleOpenVoucherModal(v)}
                                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-bold text-white rounded transition-colors shadow-xs ${
                                  v.paymentMethod === "CASH"
                                    ? "bg-emerald-700 hover:bg-emerald-800"
                                    : v.paymentMethod === "BANK_TRANSFER"
                                    ? "bg-blue-700 hover:bg-blue-800"
                                    : "bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600"
                                }`}
                                title={
                                  v.paymentMethod === "CASH"
                                    ? "View / Print Cash Payment Voucher (Model CPV-01)"
                                    : v.paymentMethod === "BANK_TRANSFER"
                                    ? "View / Print Bank Transfer Voucher (Model BTV-01)"
                                    : "View / Print Cheque Payment Voucher (Model PV-01)"
                                }
                              >
                                <Printer className="w-3 h-3" />
                                <span>
                                  {v.paymentMethod === "CASH"
                                    ? "CPV-01"
                                    : v.paymentMethod === "BANK_TRANSFER"
                                    ? "BTV-01"
                                    : "PV-01"}
                                </span>
                              </button>

                              {/* Withholding Receipt Print Buttons */}
                              {v.whtReceiptNo && (
                                <>
                                  <Link
                                    href={`/finance/payables/reports/withholding-tax?q=${v.voucherNo}`}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold text-blue-900 dark:text-blue-300 bg-blue-100 hover:bg-blue-200 dark:bg-blue-950 dark:hover:bg-blue-900 rounded transition-colors shadow-xs border border-blue-300 dark:border-blue-800"
                                    title="Print Official Withholding Tax Certificate OF/AGA/FIN/002"
                                  >
                                    <FileCheck className="w-3 h-3" />
                                    <span>OF-002</span>
                                  </Link>
                                  <button
                                    onClick={() => handleOpenWhtFromVoucher(v.whtReceiptNo!)}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors shadow-xs"
                                    title="Print Model WHT-01 Receipt Modal"
                                  >
                                    <FileText className="w-3 h-3" />
                                    <span>WHT</span>
                                  </button>
                                </>
                              )}

                              {/* Equipment Payment Certificate Link Button */}
                              {v.equipmentPaymentCertificates && v.equipmentPaymentCertificates.length > 0 && (
                                <Link
                                  href={`/equipment/rentals/certificates/${v.equipmentPaymentCertificates[0].id}`}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors shadow-xs"
                                  title={`Open Model EPC-01 Equipment Payment Certificate (${v.equipmentPaymentCertificates[0].certificateNo})`}
                                >
                                  <Truck className="w-3 h-3" />
                                  <span>EPC</span>
                                </Link>
                              )}

                              {v.status === "DRAFT" && (
                                <button
                                  onClick={() => setEditingVoucher(v)}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold text-amber-900 dark:text-amber-300 bg-amber-100 hover:bg-amber-200 dark:bg-amber-950 dark:hover:bg-amber-900 rounded transition-colors shadow-xs border border-amber-300 dark:border-amber-800"
                                  title="Edit DRAFT Payment Voucher"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Edit</span>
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

      {/* TAB: 3-WAY MATCHING & PURCHASE ORDER RECONCILIATION DESK */}
      {activeTab === "threeway" && (
        <div className="space-y-4">
          <div className="p-4 bg-gradient-to-r from-emerald-950/40 via-teal-950/30 to-slate-900 rounded-xl border border-emerald-500/30 text-xs text-emerald-200">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-sm text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Three-Way Matching Protocol Audit Register
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30 font-mono">
                    PO ↔ Model 19 GRN ↔ Commercial Tax Invoice
                  </span>
                </h4>
                <p className="text-[11px] text-emerald-300/80 mt-1 max-w-3xl leading-relaxed">
                  Under FDRE Ministry of Finance Directive No. 43/2010 and Income Tax Proclamation No. 979/2016 (Art. 92):
                  Disbursements are authorized only after three-way matching confirms zero unit price variance between
                  contracted purchase orders, storekeeper physical warehouse custody (Model 19 GRN with QA clearance),
                  and the vendor&apos;s commercial tax invoice.
                </p>
              </div>
              <div className="shrink-0">
                {purchaseOrders.length > 0 && (
                  <ThreeWayMatchVoucherModal purchaseOrders={purchaseOrders} />
                )}
              </div>
            </div>
          </div>

          {purchaseOrders.length === 0 ? (
            <div className="p-12 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <FileCheck className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">
                No Active Purchase Orders Available
              </h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                No approved or received purchase orders were found awaiting invoice reconciliation.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {purchaseOrders.map((po) => {
                const totalOrderedVal = po.subtotal;
                const totalDeliveredVal = po.lines.reduce(
                  (sum, l) => sum + (Number(l.receivedQuantity) || 0) * (Number(l.unitPrice) || 0),
                  0
                );
                const percentDelivered =
                  totalOrderedVal > 0 ? Math.min(100, Math.round((totalDeliveredVal / totalOrderedVal) * 100)) : 0;

                const allPassed =
                  po.inventoryTransactions.length > 0 &&
                  po.inventoryTransactions.every((t) => t.inspectionStatus === "PASSED");

                return (
                  <div
                    key={po.id}
                    className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-emerald-500/40 transition-all space-y-4"
                  >
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg">
                          <Receipt className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                              {po.poNumber}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                po.status === "RECEIVED"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : po.status === "PARTIALLY_RECEIVED"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              }`}
                            >
                              {po.status}
                            </span>
                            {allPassed && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> QA Passed
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
                            <span>Supplier: <strong className="text-slate-700 dark:text-slate-300">{po.supplierName}</strong></span>
                            <span>•</span>
                            <span>Project: {po.projectName || "General Operations"}</span>
                            <span>•</span>
                            <span>TIN: <span className="font-mono">{po.supplierTin || "NOT REGISTERED (30% WHT)"}</span></span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/procurement/orders/${po.id}`}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700 transition-colors"
                        >
                          View 360° Trail ➔
                        </Link>
                        <ThreeWayMatchVoucherModal purchaseOrders={purchaseOrders} defaultPoId={po.id} />
                      </div>
                    </div>

                    {/* Progress Bar & Values */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-lg border border-slate-200/60 dark:border-slate-800 text-xs">
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase font-semibold">Total PO Base Value</div>
                        <div className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200 mt-0.5">
                          ETB {totalOrderedVal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] text-slate-500 uppercase font-semibold">Delivered Value (Model 19)</div>
                        <div className="text-sm font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                          ETB {totalDeliveredVal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] text-slate-500 uppercase font-semibold">Fulfillment Rate</div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex-1 bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-emerald-600 h-2 rounded-full transition-all"
                              style={{ width: `${percentDelivered}%` }}
                            />
                          </div>
                          <span className="font-mono font-bold text-xs text-slate-700 dark:text-slate-300">
                            {percentDelivered}%
                          </span>
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] text-slate-500 uppercase font-semibold">Associated Model 19 GRNs</div>
                        <div className="font-mono text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                          {po.inventoryTransactions.length > 0
                            ? po.inventoryTransactions.map((t) => t.voucherNo).join(", ")
                            : "Awaiting Delivery"}
                        </div>
                      </div>
                    </div>

                    {/* Line Items Table */}
                    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold text-[11px]">
                          <tr>
                            <th className="p-2.5">Material Description</th>
                            <th className="p-2.5 text-right">Ordered Qty</th>
                            <th className="p-2.5 text-right">Received (Model 19)</th>
                            <th className="p-2.5 text-right">Remaining Balance</th>
                            <th className="p-2.5 text-right">Agreed Rate (ETB)</th>
                            <th className="p-2.5 text-right">Delivered Sum (ETB)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                          {po.lines.map((line) => {
                            const remaining = Math.max(0, line.quantity - line.receivedQuantity);
                            return (
                              <tr key={line.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                                <td className="p-2.5 font-medium">{line.materialName}</td>
                                <td className="p-2.5 text-right font-mono text-slate-500">{line.quantity}</td>
                                <td className="p-2.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                  {line.receivedQuantity}
                                </td>
                                <td className="p-2.5 text-right font-mono text-slate-500">{remaining}</td>
                                <td className="p-2.5 text-right font-mono">
                                  {line.unitPrice.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </td>
                                <td className="p-2.5 text-right font-mono font-bold">
                                  {(line.receivedQuantity * line.unitPrice).toLocaleString("en-US", {
                                    minimumFractionDigits: 2,
                                  })}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: SUBCONTRACTOR IPC SETTLEMENT & FIDIC AMORTIZATION DESK */}
      {activeTab === "subcontractor" && (
        <div className="space-y-4">
          {ipcSuccessMessage && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 flex items-center justify-between animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="font-semibold text-xs">{ipcSuccessMessage}</span>
              </div>
              <button
                onClick={() => setIpcSuccessMessage(null)}
                className="text-xs text-emerald-600 hover:text-emerald-800 font-bold"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Subcontractor IPC Banner */}
          <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white p-5 rounded-2xl shadow-sm border border-blue-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600/30 border border-blue-400/40 rounded-xl text-blue-300 shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-blue-200">
                    Subcontractor Interim Payment Certificate (IPC) Settlement Desk
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    FIDIC Red Book Cl. 14 • Form Model OF-060 / IPC-009
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  የንዑስ ተቋራጮች ክፍያ ሰርተፊኬቶች ማወራረጃ • Automated conversion of certified IPCs into Model PV-01 payment vouchers with advance amortization, 5% retention, contra-charges, and MoREV 2% WHT.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/contracts/certificates"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
                Certificates Registry (OF-060)
              </Link>
            </div>
          </div>

          {/* 4 IPC METRIC HERO CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Unsettled IPCs
                </span>
                <span className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                  <Building2 className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-2 font-mono">
                {subcontractorPaymentCertificates.length}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Pending Model PV-01 Voucher</div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Certified Gross Work
                </span>
                <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                  <DollarSign className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-2 font-mono">
                ETB {ipcMetrics.totalGross.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1">Before contractual deductions</div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Advance &amp; Retention
                </span>
                <span className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
                  <TrendingDown className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-2 font-mono">
                ETB {(ipcMetrics.totalAdvance + ipcMetrics.totalRetention).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                Adv: {ipcMetrics.totalAdvance.toLocaleString()} • Ret: {ipcMetrics.totalRetention.toLocaleString()}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Net Subcontract Payable
                </span>
                <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                  <CreditCard className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2 font-mono">
                ETB {ipcMetrics.totalNet.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-bold">Total Net Due to Subcontractors</div>
            </div>
          </div>

          {/* SEARCH & PROJECT FILTER BAR */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by IPC number, subcontractor, trade, project..."
                value={ipcSearchQuery}
                onChange={(e) => setIpcSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={ipcProjectFilter}
                onChange={(e) => setIpcProjectFilter(e.target.value)}
                className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* IPC REGISTER TABLE */}
          {filteredIPCs.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <Building2 className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
              <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">
                No Unsettled Subcontractor IPCs Found
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                All approved interim payment certificates have already been linked to official Model PV-01 payment vouchers, or no certificates match your current search filters.
              </p>
              <Link
                href="/contracts/certificates"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors"
              >
                <span>View All Subcontract Certificates</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="p-3">IPC Number</th>
                      <th className="p-3">Subcontractor &amp; Trade</th>
                      <th className="p-3">Project</th>
                      <th className="p-3 text-right">Gross Certified</th>
                      <th className="p-3 text-right">Advance Recovery</th>
                      <th className="p-3 text-right">Retention (5%)</th>
                      <th className="p-3 text-right">VAT &amp; WHT</th>
                      <th className="p-3 text-right">Net Payable</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-sans">
                    {filteredIPCs.map((ipc) => (
                      <tr key={ipc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="p-3">
                          <Link
                            href={`/contracts/certificates/${ipc.id}`}
                            className="font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-mono"
                          >
                            <span>{ipc.certificateNo}</span>
                            <ArrowRight className="w-3 h-3 text-slate-400" />
                          </Link>
                          <span className="text-[10px] text-slate-400 block line-clamp-1 max-w-[140px]">
                            {ipc.description}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {ipc.subContractorName}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold inline-block mt-0.5">
                            {ipc.subContractorTrade}
                          </span>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            TIN: {ipc.subContractorTin || "N/A"}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-medium text-slate-800 dark:text-slate-200 block truncate max-w-[150px]">
                            {ipc.projectName || "General Site"}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          ETB {ipc.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-right font-mono text-rose-600 dark:text-rose-400">
                          {ipc.advanceDeduction > 0 ? `- ETB ${ipc.advanceDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "ETB 0.00"}
                        </td>
                        <td className="p-3 text-right font-mono text-rose-600 dark:text-rose-400">
                          {ipc.retentionDeduction > 0 ? `- ETB ${ipc.retentionDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "ETB 0.00"}
                        </td>
                        <td className="p-3 text-right font-mono text-slate-600 dark:text-slate-400">
                          <span className="block text-emerald-600 dark:text-emerald-400 font-semibold">
                            +{ipc.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} (15%)
                          </span>
                          <span className="block text-amber-600 dark:text-amber-400">
                            -{ipc.whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} (2%)
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono font-black text-emerald-700 dark:text-emerald-400 text-sm">
                          ETB {ipc.netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-center">
                          <StatusBadge status={ipc.status} />
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedIpcForModal(ipc);
                              setIsIpcVoucherModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Generate PV-01</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WITHHOLDING TAX LEDGER (MODEL WHT-01) */}
      {activeTab === "withholding" && (
        <div className="space-y-4">
          {/* Official ISO Document Suite Banner - OF/AGA/FIN/002 */}
          <div className="bg-gradient-to-r from-blue-950 via-indigo-950 to-slate-900 text-white p-4 rounded-2xl shadow-sm border border-blue-800/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600/30 border border-blue-400/40 rounded-xl text-blue-300 shrink-0">
                <FileCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-blue-200">
                    Official ISO Withholding Tax Engine • OF/AGA/FIN/002
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    MoREV Art. 92 &amp; Art. 95 Proclamation No. 979/2016
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Print official bounded Ethiopian Ministry of Revenues Withholding Tax Certificates (Model WHT-01) with electronic tax remittance clearance.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/finance/payables/reports/withholding-tax"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-blue-950 bg-blue-300 hover:bg-blue-200 rounded-xl shadow-xs transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Open WHT Engine
              </Link>
            </div>
          </div>

          {/* MoREV Statutory Pool Header */}
          <div className="p-4 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-800 text-xs text-blue-950 dark:text-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="font-bold">Statutory Ministry of Revenues (MoREV) Withholding Tax Pool</h4>
              <p className="text-[11px] text-blue-800 dark:text-blue-300 mt-0.5">
                Proclamation No. 979/2016 Art. 92: The company is designated as a withholding agent. 2% deducted on goods (&ge; 10,000 ETB) and services (&ge; 3,000 ETB). Non-TIN payees deducted at 30%.
              </p>
            </div>
            <div className="text-left sm:text-right font-mono font-bold text-sm text-blue-900 dark:text-blue-100 shrink-0">
              Total Pool: {stats.totalWhtPool.toLocaleString()} ETB
            </div>
          </div>

          {/* SEARCH & FILTER BAR */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={whtSearchQuery}
                onChange={(e) => setWhtSearchQuery(e.target.value)}
                placeholder="Search by Receipt No, PV No, Payee Name, TIN, or e-Tax Batch Ref..."
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <div className="w-full sm:w-64">
              <SearchableSelect
                options={[
                  { value: "ALL", label: "All Receipts (All Statuses)", badge: "ALL", badgeColor: "slate" },
                  { value: "PENDING", label: "Pending Remittance to MoREV", badge: "PENDING", badgeColor: "amber" },
                  { value: "REMITTED", label: "Remitted & Clearance Verified", badge: "REMITTED", badgeColor: "emerald" },
                  { value: "TIN_3", label: "3% Standard Withholding (TIN)", badge: "3% WHT", badgeColor: "blue" },
                  { value: "NON_TIN_30", label: "30% Non-TIN Statutory Penalty", badge: "30% WHT", badgeColor: "red" },
                ]}
                value={whtStatusFilter}
                onChange={(val) => setWhtStatusFilter(val)}
                placeholder="Filter MoREV Status..."
                allowCustom={false}
              />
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
                  {filteredWithholdingReceipts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 font-sans text-xs">
                        No statutory withholding tax receipts found matching your query.
                      </td>
                    </tr>
                  ) : (
                    filteredWithholdingReceipts.map((r) => (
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
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/finance/payables/reports/withholding-tax?id=${r.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-blue-900 dark:text-blue-300 bg-blue-100 hover:bg-blue-200 dark:bg-blue-950 dark:hover:bg-blue-900 rounded transition-colors shadow-xs border border-blue-300 dark:border-blue-800"
                              title="Print Official ISO Certificate OF/AGA/FIN/002"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>OF-002</span>
                            </Link>
                            <button
                              onClick={() => handleOpenWhtModal(r)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors shadow-xs"
                              title="Preview / Print Model WHT-01 Modal"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>WHT-01</span>
                            </button>
                          </div>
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
              General Contractor aligns supplier disbursements with milestone interim payment certificates (IPC)
              certified by consulting engineers. Statutory withholding taxes (3% / 30%) are segregated upon voucher creation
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
                <strong>Supply of Goods:</strong> Requires 3% withholding from gross payment for any supply of goods exceeding ETB 10,000 in a single transaction.
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                <strong>Supply of Services:</strong> Requires 3% withholding from gross payment for subcontract works, consulting, and equipment rental exceeding ETB 3,000.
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

      {editingVoucher && (
        <EditPaymentVoucherModal
          voucher={editingVoucher}
          projects={projects}
          onClose={() => setEditingVoucher(null)}
        />
      )}

      {/* SUB-CONTRACTOR IPC TO MODEL PV-01 GENERATION MODAL */}
      <CreateIpcPaymentVoucherModal
        ipc={selectedIpcForModal}
        isOpen={isIpcVoucherModalOpen}
        onClose={() => {
          setIsIpcVoucherModalOpen(false);
          setSelectedIpcForModal(null);
        }}
        onSuccess={(voucherNo) => {
          setIpcSuccessMessage(`Payment Voucher ${voucherNo} generated and linked to Subcontractor IPC successfully!`);
          setTimeout(() => setIpcSuccessMessage(null), 6000);
        }}
      />

    </div>
  );
}
