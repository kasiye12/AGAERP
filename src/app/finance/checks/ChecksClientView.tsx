"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Printer,
  Sliders,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  AlertTriangle,
  History,
  FileCheck,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Ban,
  Building,
  DollarSign,
  Copy,
  ExternalLink,
  ChevronRight,
  Layers,
  FileText,
  AlertOctagon,
  Trash2,
  KeyRound,
  BookOpen,
  Shield,
  RotateCcw,
  CheckSquare,
  Eye,
  X,
} from "lucide-react";
import {
  RequestCheckReprintModal,
  ReviewReprintRequestModal,
  CheckAuditTrailModal,
  IssueBankCheckModal,
} from "@/components/common/CheckSecurityModals";
import {
  NewChequeBookModal,
  VoidBlankChequeModal,
  IssuedChequeClearanceModal,
  IssuedChequeBounceModal,
  IssuedChequeCancellationModal,
  IssueSecurityChequeModal,
} from "@/components/common/ChequePaymentModals";
import { CheckTemplateEditorModal } from "@/components/common/CheckTemplateEditorModal";
import { ChequePaymentsMenu } from "@/components/common/ChequePaymentsMenu";
import { DesktopPrintChequeModal } from "@/components/common/DesktopPrintChequeModal";
import { MultiplePrintChequeModal } from "@/components/common/MultiplePrintChequeModal";
import {
  PaymentVoucherModal,
  PaymentVoucherCertificateData,
} from "@/components/common/PaymentVoucherModal";
import {
  duplicateCheckTemplate,
  deleteCheckTemplate,
  setDefaultCheckTemplate,
  registerChequebookLeaves,
  returnSecurityCheque,
  linkCheckToPaymentVoucher,
  getPaymentVoucherDetails,
} from "./actions";

interface ChecksClientViewProps {
  initialChecks: any[];
  initialTemplates: any[];
  initialReprintRequests: any[];
  initialAuditLogs: any[];
  initialStats: any;
  initialChequeBooks?: any[];
  bankAccounts: any[];
  paymentVouchers: any[];
  currentUser: {
    username: string;
    role: string;
    isAdmin: boolean;
  };
}

export const ChecksClientView: React.FC<ChecksClientViewProps> = ({
  initialChecks,
  initialTemplates,
  initialReprintRequests,
  initialAuditLogs,
  initialStats,
  initialChequeBooks = [],
  bankAccounts,
  paymentVouchers,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<"register" | "chequebooks" | "security" | "templates" | "reprints" | "audit">("register");

  // Data states
  const [checks, setChecks] = useState(initialChecks);
  const [chequeBooks, setChequeBooks] = useState(initialChequeBooks);
  const [templates, setTemplates] = useState(initialTemplates);
  const [reprintRequests, setReprintRequests] = useState(initialReprintRequests);
  const [auditLogs, setAuditLogs] = useState(initialAuditLogs);
  const [stats, setStats] = useState(initialStats);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [bankFilter, setBankFilter] = useState("ALL");

  // Selection for Multiple Batch Print
  const [selectedCheckIds, setSelectedCheckIds] = useState<string[]>([]);

  // Payment Requisition & Voucher Modal State (Model PV-01)
  const [selectedVoucherForModal, setSelectedVoucherForModal] = useState<PaymentVoucherCertificateData | null>(null);
  const [linkingCheck, setLinkingCheck] = useState<any | null>(null);
  const [linkingSearch, setLinkingSearch] = useState("");
  const [isLinkingSubmitting, setIsLinkingSubmitting] = useState(false);

  // Modals state
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [isNewChequeBookModalOpen, setIsNewChequeBookModalOpen] = useState(false);
  const [isVoidBlankModalOpen, setIsVoidBlankModalOpen] = useState(false);
  const [isClearanceModalOpen, setIsClearanceModalOpen] = useState(false);
  const [isBounceModalOpen, setIsBounceModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isSecurityChequeModalOpen, setIsSecurityChequeModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any | null>(null);
  const [isDesktopPrintModalOpen, setIsDesktopPrintModalOpen] = useState(false);
  const [desktopPrintCheckId, setDesktopPrintCheckId] = useState<string | undefined>(undefined);
  const [isMultiplePrintModalOpen, setIsMultiplePrintModalOpen] = useState(false);

  const [selectedCheckForReprint, setSelectedCheckForReprint] = useState<any | null>(null);
  const [selectedRequestForReview, setSelectedRequestForReview] = useState<any | null>(null);
  const [selectedCheckForAudit, setSelectedCheckForAudit] = useState<any | null>(null);

  // Refresh page data
  const refreshData = () => {
    window.location.reload();
  };

  // Open Payment Requisition Modal (Model PV-01) for this cheque
  const handleOpenVoucher = async (check: any) => {
    if (check.paymentVoucher) {
      const pv = check.paymentVoucher;
      setSelectedVoucherForModal({
        id: pv.id,
        voucherNo: pv.voucherNo,
        voucherDate: pv.voucherDate ? new Date(pv.voucherDate).toISOString() : new Date().toISOString(),
        voucherDateEth: pv.voucherDateEth || "—",
        payeeType: pv.payeeType || "SUPPLIER",
        payeeName: pv.payeeName,
        payeeNameAmharic: pv.payeeNameAmharic,
        payeeTin: pv.payeeTin,
        payeeVatNo: pv.payeeVatNo,
        bankName: pv.bankName || check.bankAccount?.bankName,
        bankAccountNo: pv.bankAccountNo || check.bankAccount?.accountNumber,
        paymentMethod: pv.paymentMethod || "CHECK",
        checkOrReferenceNo: pv.checkOrReferenceNo || check.checkNumber,
        projectName: pv.project?.name,
        projectCode: pv.project?.code,
        supplierName: pv.supplier?.name,
        subContractorName: pv.subContractor?.name,
        invoiceRef: pv.invoiceRef,
        poNumber: pv.poNumber,
        ipcNumber: pv.ipcNumber,
        description: pv.description || check.memo || `Payment Requisition for ${pv.payeeName}`,
        category: pv.category || "MATERIAL_SUPPLY",
        grossAmount: Number(pv.grossAmount || pv.netPayable || check.amount || 0),
        vatRate: Number(pv.vatRate || 15),
        vatAmount: Number(pv.vatAmount || 0),
        totalInvoiceAmount: Number(pv.totalInvoiceAmount || pv.netPayable || check.amount || 0),
        whtRate: Number(pv.whtRate || 2),
        whtAmount: Number(pv.whtAmount || 0),
        whtReceiptNo: pv.whtReceiptNo,
        retentionRate: Number(pv.retentionRate || 0),
        retentionAmount: Number(pv.retentionAmount || 0),
        advanceRecovery: Number(pv.advanceRecovery || 0),
        otherDeductions: Number(pv.otherDeductions || 0),
        netPayable: Number(pv.netPayable || check.amount || 0),
        currency: pv.currency || "ETB",
        status: pv.status || "APPROVED",
        preparedBy: pv.preparedBy || "Finance Officer",
        auditedBy: pv.auditedBy,
        approvedBy: pv.approvedBy,
        disbursedBy: pv.disbursedBy,
        disbursedAt: pv.disbursedAt ? new Date(pv.disbursedAt).toISOString() : null,
        glJournalPosted: pv.glJournalPosted ?? false,
        glJournalRef: pv.glJournalRef,
        remarks: pv.remarks,
        createdAt: pv.createdAt ? new Date(pv.createdAt).toISOString() : new Date().toISOString(),
      });
      return;
    }

    if (check.voucherNo || check.paymentVoucherId) {
      const ref = check.paymentVoucherId || check.voucherNo;
      const res = await getPaymentVoucherDetails(ref);
      if (res.success && res.voucher) {
        const pv = res.voucher as any;
        setSelectedVoucherForModal({
          id: pv.id,
          voucherNo: pv.voucherNo,
          voucherDate: pv.voucherDate ? new Date(pv.voucherDate).toISOString() : new Date().toISOString(),
          voucherDateEth: pv.voucherDateEth || "—",
          payeeType: pv.payeeType || "SUPPLIER",
          payeeName: pv.payeeName,
          payeeNameAmharic: pv.payeeNameAmharic,
          payeeTin: pv.payeeTin,
          payeeVatNo: pv.payeeVatNo,
          bankName: pv.bankName || check.bankAccount?.bankName,
          bankAccountNo: pv.bankAccountNo || check.bankAccount?.accountNumber,
          paymentMethod: pv.paymentMethod || "CHECK",
          checkOrReferenceNo: pv.checkOrReferenceNo || check.checkNumber,
          projectName: pv.project?.name,
          projectCode: pv.project?.code,
          supplierName: pv.supplier?.name,
          subContractorName: pv.subContractor?.name,
          invoiceRef: pv.invoiceRef,
          poNumber: pv.poNumber,
          ipcNumber: pv.ipcNumber,
          description: pv.description || check.memo || `Payment Requisition for ${pv.payeeName}`,
          category: pv.category || "MATERIAL_SUPPLY",
          grossAmount: Number(pv.grossAmount || pv.netPayable || check.amount || 0),
          vatRate: Number(pv.vatRate || 15),
          vatAmount: Number(pv.vatAmount || 0),
          totalInvoiceAmount: Number(pv.totalInvoiceAmount || pv.netPayable || check.amount || 0),
          whtRate: Number(pv.whtRate || 2),
          whtAmount: Number(pv.whtAmount || 0),
          whtReceiptNo: pv.whtReceiptNo,
          retentionRate: Number(pv.retentionRate || 0),
          retentionAmount: Number(pv.retentionAmount || 0),
          advanceRecovery: Number(pv.advanceRecovery || 0),
          otherDeductions: Number(pv.otherDeductions || 0),
          netPayable: Number(pv.netPayable || check.amount || 0),
          currency: pv.currency || "ETB",
          status: pv.status || "APPROVED",
          preparedBy: pv.preparedBy || "Finance Officer",
          auditedBy: pv.auditedBy,
          approvedBy: pv.approvedBy,
          disbursedBy: pv.disbursedBy,
          disbursedAt: pv.disbursedAt ? new Date(pv.disbursedAt).toISOString() : null,
          glJournalPosted: pv.glJournalPosted ?? false,
          glJournalRef: pv.glJournalRef,
          remarks: pv.remarks,
          createdAt: pv.createdAt ? new Date(pv.createdAt).toISOString() : new Date().toISOString(),
        });
      } else {
        alert("Payment Requisition record could not be loaded.");
      }
    }
  };

  // Link cheque to an existing approved payment requisition
  const handleLinkRequisition = async (voucherId: string) => {
    if (!linkingCheck) return;
    setIsLinkingSubmitting(true);
    const res = await linkCheckToPaymentVoucher(linkingCheck.id, voucherId);
    setIsLinkingSubmitting(false);
    if (res.success && res.check) {
      setChecks((prev) =>
        prev.map((c) =>
          c.id === linkingCheck.id
            ? {
                ...c,
                ...res.check,
                paymentVoucher: paymentVouchers.find((pv) => pv.id === voucherId) || c.paymentVoucher,
              }
            : c
        )
      );
      setLinkingCheck(null);
    } else {
      alert(res.error || "Failed to link payment requisition.");
    }
  };

  // Handle actions from the Cheque Payments menu
  const handleMenuAction = (key: string) => {
    switch (key) {
      case "PAYMENT_ENTRY":
        setIsIssueModalOpen(true);
        break;
      case "NEW_CHEQUEBOOK":
        setIsNewChequeBookModalOpen(true);
        break;
      case "REGISTER_CHEQUES":
        setActiveTab("chequebooks");
        break;
      case "VOID_BLANK":
        setIsVoidBlankModalOpen(true);
        break;
      case "CLEARANCE":
        setIsClearanceModalOpen(true);
        break;
      case "BOUNCE":
        setIsBounceModalOpen(true);
        break;
      case "CANCELLATION":
        setIsCancelModalOpen(true);
        break;
      case "ISSUE_SECURITY":
        setIsSecurityChequeModalOpen(true);
        break;
      case "PRINT_CHEQUE":
        setDesktopPrintCheckId(undefined);
        setIsDesktopPrintModalOpen(true);
        break;
      case "MULTIPLE_PRINT":
        setIsMultiplePrintModalOpen(true);
        break;
      default:
        break;
    }
  };

  // Toggle selection for batch printing
  const toggleSelectCheck = (id: string) => {
    setSelectedCheckIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllEligible = () => {
    const eligible = checks.filter((c) => c.status === "ISSUED" && c.printCount === 0).map((c) => c.id);
    setSelectedCheckIds(eligible);
  };

  const clearSelection = () => {
    setSelectedCheckIds([]);
  };

  // Filter checks
  const filteredChecks = checks.filter((c) => {
    const matchesSearch =
      !searchQuery ||
      c.checkNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.payeeName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.memo?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
    const matchesBank = bankFilter === "ALL" || c.bankAccountId === bankFilter;

    return matchesSearch && matchesStatus && matchesBank;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Title with Cheque Payments Hierarchical Menu */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900 shadow-xs">
            <Printer className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Cheque Payments & Treasury Management
              </h1>
              <span className="text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 px-2.5 py-0.5 rounded-full border border-blue-200 dark:border-blue-800">
                Full Banking Suite
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              የቼክ ክፍያዎች፣ የቼክ ደብተር አስተዳደር፣ የዋስትና ቼኮች እና የህትመት ደህንነት ቁጥጥር
            </p>
          </div>
        </div>

        {/* Action Buttons & Clean Cheque Payments Menu */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsIssueModalOpen(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
            title="Issue and register a new cheque leaf"
          >
            <Plus className="w-4 h-4" />
            <span>Issue Cheque</span>
          </button>

          <ChequePaymentsMenu onAction={handleMenuAction} />

          <button
            onClick={() => {
              setEditingTemplate(null);
              setIsTemplateModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 shadow-xs flex items-center gap-1.5 transition-all"
            title="Configure and calibrate check template dimensions and field positions"
          >
            <Sliders className="w-4 h-4 text-blue-500" />
            <span className="hidden sm:inline">Templates Studio</span>
          </button>

          <Link
            href="/finance/checks/reports/of-018"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 shadow-xs flex items-center gap-1.5 transition-all"
            title="Form OF/AGA/FIN/018 • Cheque Book Register & Bank Check Disbursement Dossier"
          >
            <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="hidden sm:inline">OF-018 Dossier</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block mb-1">
            Total Cheques
          </span>
          <div className="flex items-center justify-between">
            <span className="text-lg font-black text-slate-900 dark:text-white font-mono">
              {stats.totalChecks}
            </span>
            <FileCheck className="w-4 h-4 text-blue-500 opacity-60" />
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block mb-1">
            Printed & Locked
          </span>
          <div className="flex items-center justify-between">
            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {stats.printedChecks}
            </span>
            <Lock className="w-4 h-4 text-emerald-500 opacity-60" />
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block mb-1">
            Active Chequebooks
          </span>
          <div className="flex items-center justify-between">
            <span className="text-lg font-black text-blue-600 dark:text-blue-400 font-mono">
              {chequeBooks.length}
            </span>
            <BookOpen className="w-4 h-4 text-blue-500 opacity-60" />
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block mb-1">
            Security Cheques
          </span>
          <div className="flex items-center justify-between">
            <span className="text-lg font-black text-purple-600 dark:text-purple-400 font-mono">
              {stats.securityChecks || checks.filter((c) => c.isSecurityCheck).length}
            </span>
            <Shield className="w-4 h-4 text-purple-500 opacity-60" />
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block mb-1">
            Void / Spoiled
          </span>
          <div className="flex items-center justify-between">
            <span className="text-lg font-black text-rose-600 dark:text-rose-400 font-mono">
              {checks.filter((c) => c.status === "VOID_BLANK" || c.status === "VOIDED").length}
            </span>
            <Ban className="w-4 h-4 text-rose-500 opacity-60" />
          </div>
        </div>

        <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block mb-1">
            Pending Reprints
          </span>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <span className="text-lg font-black text-amber-600 font-mono">
                {stats.pendingReprintRequests}
              </span>
              {stats.pendingReprintRequests > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              )}
            </div>
            <ShieldAlert className="w-4 h-4 text-amber-500 opacity-60" />
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center justify-between overflow-x-auto">
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setActiveTab("register")}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "register"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>Cheque Register ({checks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("chequebooks")}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "chequebooks"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Chequebooks ({chequeBooks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("security")}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "security"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Security Cheques ({checks.filter((c) => c.isSecurityCheck).length})</span>
          </button>

          <button
            onClick={() => setActiveTab("templates")}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "templates"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Bank Print Templates ({templates.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("reprints")}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "reprints"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Reprint Queue</span>
            {stats.pendingReprintRequests > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                {stats.pendingReprintRequests}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("audit")}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "audit"
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <History className="w-4 h-4" />
            <span>Audit Trail</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: CHEQUE REGISTER */}
      {/* ========================================================================= */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* Filters & Batch Controls Bar */}
          <div className="bg-white dark:bg-slate-800/90 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search check #, payee, or memo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-900 dark:border-slate-700"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-900 dark:border-slate-700 font-medium"
              >
                <option value="ALL">All Cheque Statuses</option>
                <option value="AVAILABLE">AVAILABLE (Blank Stock)</option>
                <option value="ISSUED">ISSUED (Ready to Print)</option>
                <option value="PRINTED">PRINTED (Locked)</option>
                <option value="CLEARED">CLEARED (Bank Debit)</option>
                <option value="BOUNCED">BOUNCED (Returned)</option>
                <option value="CANCELLED">CANCELLED (Stop Payment)</option>
                <option value="VOID_BLANK">VOID BLANK (Defaced)</option>
                <option value="SECURITY_HELD">SECURITY CHEQUE</option>
                <option value="REPRINT_REQUESTED">REPRINT REQUESTED</option>
              </select>

              <select
                value={bankFilter}
                onChange={(e) => setBankFilter(e.target.value)}
                className="px-3 py-2 text-xs border rounded-xl bg-white dark:bg-slate-900 dark:border-slate-700 font-medium"
              >
                <option value="ALL">All Bank Accounts</option>
                {bankAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.bankName} ({acc.accountNumber})
                  </option>
                ))}
              </select>

              {/* Batch Print Actions */}
              {selectedCheckIds.length > 0 ? (
                <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 px-3 py-1.5 rounded-xl">
                  <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
                    {selectedCheckIds.length} Selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsMultiplePrintModalOpen(true)}
                    className="px-2.5 py-1 text-xs font-black uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    Batch Print ({selectedCheckIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={selectAllEligible}
                  className="px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                  title="Select all unprinted issued checks for batch printing"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-blue-500" />
                  <span>Select Unprinted</span>
                </button>
              )}
            </div>
          </div>

          {/* Cheques Table */}
          <div className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 uppercase tracking-wider font-bold text-[10px] border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-3 px-3 w-8 text-center">
                      <span className="sr-only">Select</span>
                    </th>
                    <th className="py-3 px-4">Check Leaf №</th>
                    <th className="py-3 px-4">Payment Requisition (PV-01)</th>
                    <th className="py-3 px-4">Bank Account</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Payee / Purpose</th>
                    <th className="py-3 px-4 text-right">Amount (ETB)</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Prints</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredChecks.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-10 text-center text-slate-400">
                        No cheques found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredChecks.map((check) => {
                      const isPrinted = check.status === "PRINTED";
                      const isReprintRequested = check.status === "REPRINT_REQUESTED";
                      const isReprintAuthorized = check.status === "REPRINT_AUTHORIZED";
                      const isCleared = check.status === "CLEARED";
                      const isBounced = check.status === "BOUNCED";
                      const isCancelled = check.status === "CANCELLED";
                      const isVoidBlank = check.status === "VOID_BLANK";
                      const isSecurity = check.isSecurityCheck;
                      const isAvailable = check.status === "AVAILABLE";
                      const isFirstPrintReady = check.status === "ISSUED" && check.printCount === 0;

                      return (
                        <tr
                          key={check.id}
                          className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                            isVoidBlank
                              ? "opacity-60 bg-rose-50/30"
                              : isBounced
                              ? "bg-amber-50/30"
                              : isSecurity
                              ? "bg-purple-50/20"
                              : ""
                          }`}
                        >
                          <td className="py-3 px-3 text-center">
                            {isFirstPrintReady && (
                              <input
                                type="checkbox"
                                checked={selectedCheckIds.includes(check.id)}
                                onChange={() => toggleSelectCheck(check.id)}
                                className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 cursor-pointer"
                              />
                            )}
                          </td>

                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => {
                                setDesktopPrintCheckId(check.id);
                                setIsDesktopPrintModalOpen(true);
                              }}
                              className="flex items-center gap-1.5 font-mono font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 group transition-colors cursor-pointer text-left"
                              title="Click to open Cheque Preview & Print Window"
                            >
                              <span>№ {check.checkNumber}</span>
                              <ExternalLink className="w-2.5 h-2.5 opacity-40 group-hover:opacity-100" />
                            </button>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              ID: {check.id.slice(0, 8)}
                            </span>
                          </td>

                          {/* Dedicated Payment Requisition (PV-01) Column */}
                          <td className="py-3 px-4">
                            {check.paymentVoucher || check.voucherNo ? (
                              <button
                                type="button"
                                onClick={() => handleOpenVoucher(check)}
                                className="group text-left p-1 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors block cursor-pointer"
                                title="Click to view official Payment Requisition (Model PV-01)"
                              >
                                <div className="flex items-center gap-1 font-mono font-bold text-xs text-blue-600 dark:text-blue-400 group-hover:underline">
                                  <FileText className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                  <span>{check.paymentVoucher?.voucherNo || check.voucherNo}</span>
                                </div>
                                {check.paymentVoucher?.project && (
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate max-w-[140px]">
                                    {check.paymentVoucher.project.code || check.paymentVoucher.project.name}
                                  </span>
                                )}
                                <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                  {check.paymentVoucher?.status || "APPROVED"}
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setLinkingCheck(check);
                                  setLinkingSearch("");
                                }}
                                className="px-2 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 rounded-md border border-amber-200 dark:border-amber-800 flex items-center gap-1 transition-colors cursor-pointer"
                                title="Link this cheque to an approved payment requisition"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Link Requisition</span>
                              </button>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            <span className="font-bold block text-slate-800 dark:text-slate-200">
                              {check.bankAccount?.bankName}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              Acc: {check.bankAccount?.accountNumber}
                            </span>
                          </td>

                          <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                            {new Date(check.checkDate).toLocaleDateString("en-GB")}
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              {isSecurity && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-purple-100 text-purple-700">
                                  GUARANTEE
                                </span>
                              )}
                              <span className="font-bold text-slate-900 dark:text-white uppercase truncate max-w-xs block">
                                {check.payeeName}
                              </span>
                            </div>
                            {check.memo && (
                              <span className="text-[10px] text-slate-400 block truncate max-w-xs">
                                {check.memo}
                              </span>
                            )}
                            {check.voidBlankReason && (
                              <span className="text-[10px] text-rose-600 block truncate max-w-xs italic">
                                Defaced: {check.voidBlankReason}
                              </span>
                            )}
                            {check.bouncedReason && (
                              <span className="text-[10px] text-amber-700 block truncate max-w-xs font-bold">
                                Reason: {check.bouncedReason}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                            {Number(check.amount) > 0
                              ? Number(check.amount).toLocaleString(undefined, {
                                  minimumFractionDigits: 2,
                                })
                              : "—"}
                          </td>

                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                isAvailable
                                  ? "bg-slate-100 text-slate-600 border border-slate-300"
                                  : isFirstPrintReady
                                  ? "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                                  : isPrinted
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                  : isCleared
                                  ? "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800"
                                  : isBounced
                                  ? "bg-amber-100 text-amber-700 border border-amber-300 font-black"
                                  : isCancelled
                                  ? "bg-rose-100 text-rose-700 border border-rose-300"
                                  : isVoidBlank
                                  ? "bg-rose-950/20 text-rose-600 border border-rose-200"
                                  : isSecurity
                                  ? "bg-purple-100 text-purple-700 border border-purple-300"
                                  : isReprintRequested
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {isPrinted && <Lock className="w-3 h-3" />}
                              {isCleared && <CheckCircle2 className="w-3 h-3" />}
                              {isBounced && <AlertTriangle className="w-3 h-3" />}
                              {isCancelled && <Ban className="w-3 h-3" />}
                              {isSecurity && <Shield className="w-3 h-3" />}
                              {check.status.replace("_", " ")}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-center font-mono">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                check.printCount > 1
                                  ? "bg-amber-100 dark:bg-amber-950 text-amber-700"
                                  : check.printCount === 1
                                  ? "bg-slate-100 dark:bg-slate-800 text-slate-700"
                                  : "bg-blue-50 text-blue-600"
                              }`}
                            >
                              {check.printCount}x
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* View Linked Payment Requisition Button */}
                              {check.paymentVoucher || check.voucherNo ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenVoucher(check)}
                                  className="p-1.5 rounded-lg text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-blue-200 dark:border-blue-900 shadow-2xs transition-colors cursor-pointer"
                                  title="View Linked Payment Requisition (Model PV-01)"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLinkingCheck(check);
                                    setLinkingSearch("");
                                  }}
                                  className="p-1.5 rounded-lg text-amber-600 hover:text-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 border border-amber-200 dark:border-amber-900 shadow-2xs transition-colors cursor-pointer"
                                  title="Link Cheque to Payment Requisition"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Print Cheque via Desktop Alignment Window */}
                              {isFirstPrintReady ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDesktopPrintCheckId(check.id);
                                    setIsDesktopPrintModalOpen(true);
                                  }}
                                  className="px-2.5 py-1 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-xs flex items-center gap-1 cursor-pointer"
                                  title="Print Cheque via Ethiopian Pre-printed Alignment"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Print</span>
                                </button>
                              ) : isReprintAuthorized ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDesktopPrintCheckId(check.id);
                                    setIsDesktopPrintModalOpen(true);
                                  }}
                                  className="px-2.5 py-1 rounded-lg text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 shadow-xs flex items-center gap-1 cursor-pointer"
                                  title="Authorized Reprint via Alignment Window"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Print Reprint</span>
                                </button>
                              ) : isPrinted ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedCheckForReprint(check)}
                                  className="px-2.5 py-1 rounded-lg text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 flex items-center gap-1 cursor-pointer"
                                  title="Locked: Request Reprint Authorization"
                                >
                                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Reprint Req</span>
                                </button>
                              ) : null}

                              {/* Cheque Preview / Alignment Window button */}
                              <button
                                type="button"
                                onClick={() => {
                                  setDesktopPrintCheckId(check.id);
                                  setIsDesktopPrintModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 dark:border-slate-700 shadow-2xs transition-colors cursor-pointer"
                                title="Open Cheque Live Preview & Alignment Window"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* AUDIT TRAIL BUTTON */}
                              <button
                                type="button"
                                onClick={() => setSelectedCheckForAudit(check)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                title="View Security Audit Trail"
                              >
                                <History className="w-4 h-4" />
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

      {/* ========================================================================= */}
      {/* TAB 2: CHEQUEBOOKS REGISTER */}
      {/* ========================================================================= */}
      {activeTab === "chequebooks" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                Chequebook Inventory & Series Allocation
              </h3>
              <p className="text-xs text-slate-500">
                Manage physical chequebook leaf ranges received from bank branches.
              </p>
            </div>

            <button
              onClick={() => setIsNewChequeBookModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Register New Chequebook</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {chequeBooks.length === 0 ? (
              <div className="col-span-3 p-10 bg-white dark:bg-slate-800/90 rounded-2xl border text-center text-slate-400">
                <BookOpen className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p>No physical chequebooks registered yet.</p>
                <button
                  onClick={() => setIsNewChequeBookModalOpen(true)}
                  className="mt-3 px-3 py-1.5 bg-blue-600 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Register First Chequebook</span>
                </button>
              </div>
            ) : (
              chequeBooks.map((book) => {
                const usedPct = Math.round(((book.usedLeaves + book.voidLeaves) / book.totalLeaves) * 100) || 0;

                return (
                  <div
                    key={book.id}
                    className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-xs flex flex-col justify-between hover:border-blue-400 transition-all"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <span className="text-[10px] font-mono font-bold uppercase text-blue-600 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded">
                            {book.bookNumber}
                          </span>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-1">
                            {book.bankAccount?.bankName}
                          </h4>
                          <span className="text-[10px] text-slate-400 font-mono">
                            Acc: {book.bankAccount?.accountNumber}
                          </span>
                        </div>
                        <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                          {book.status}
                        </span>
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-800 text-[11px] space-y-1.5 font-mono mt-3">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Check Range:</span>
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            № {book.startCheckNo} — {book.endCheckNo}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Leaves Stock:</span>
                          <span className="font-bold text-blue-600">
                            {book.availableLeaves} / {book.totalLeaves} Available
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Custodian:</span>
                          <span className="font-sans font-medium text-slate-700 dark:text-slate-300 truncate">
                            {book.custodian || "Finance Vault"}
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-2">
                          <div
                            className="bg-blue-600 h-1.5 rounded-full"
                            style={{ width: `${usedPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          await registerChequebookLeaves(book.id);
                          refreshData();
                        }}
                        className="text-blue-600 font-bold hover:underline flex items-center gap-1"
                        title="Ensure all leaves in range are generated"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Generate Leaves</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsIssueModalOpen(true)}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 font-bold rounded-lg text-[11px]"
                      >
                        + Issue Cheque
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: SECURITY CHEQUES */}
      {/* ========================================================================= */}
      {activeTab === "security" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                Guarantee & Security Cheques Register
              </h3>
              <p className="text-xs text-slate-500">
                Undated or collateral checks issued for machinery rental, customs, or contract guarantees.
              </p>
            </div>

            <button
              onClick={() => setIsSecurityChequeModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 flex items-center gap-1.5 shadow-sm"
            >
              <Shield className="w-4 h-4" />
              <span>Issue Security Cheque</span>
            </button>
          </div>

          <div className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 uppercase tracking-wider font-bold text-[10px] border-b">
                <tr>
                  <th className="py-3 px-4">Check №</th>
                  <th className="py-3 px-4">Beneficiary</th>
                  <th className="py-3 px-4">Purpose</th>
                  <th className="py-3 px-4 text-right">Guarantee Amount</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {checks.filter((c) => c.isSecurityCheck).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No security or guarantee cheques recorded.
                    </td>
                  </tr>
                ) : (
                  checks.filter((c) => c.isSecurityCheck).map((sc) => (
                    <tr key={sc.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono font-bold">№ {sc.checkNumber}</td>
                      <td className="py-3 px-4 font-bold uppercase">{sc.securityBeneficiary || sc.payeeName}</td>
                      <td className="py-3 px-4 text-slate-600">{sc.securityPurpose}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-purple-600">
                        ETB {Number(sc.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {sc.securityExpiryDate ? new Date(sc.securityExpiryDate).toLocaleDateString("en-GB") : "Open / Conditional"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          sc.securityReturned ? "bg-emerald-100 text-emerald-700" : "bg-purple-100 text-purple-700"
                        }`}>
                          {sc.securityReturned ? "Returned & Retired" : "Collateral Held"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!sc.securityReturned && (
                          <button
                            type="button"
                            onClick={async () => {
                              await returnSecurityCheque(sc.id);
                              refreshData();
                            }}
                            className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200"
                          >
                            Mark Returned
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: BANK PRINT TEMPLATES */}
      {/* ========================================================================= */}
      {activeTab === "templates" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                Bank Check Print Layout Templates
              </h3>
              <p className="text-xs text-slate-500">
                Millimeter-accurate check layouts configured for Ethiopian commercial banks.
              </p>
            </div>

            <button
              onClick={() => {
                setEditingTemplate(null);
                setIsTemplateModalOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create Custom Template</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-xs flex flex-col justify-between hover:border-blue-400 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase text-blue-600 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded">
                        {tpl.code}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-1">
                        {tpl.name}
                      </h4>
                    </div>
                    {tpl.isDefault && (
                      <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full shrink-0">
                        Default
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                    {tpl.description || `Configured layout for ${tpl.bankName} check stock.`}
                  </p>

                  <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 text-[11px] space-y-1 font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Dimensions:</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {tpl.checkWidthMm}mm × {tpl.checkHeightMm}mm
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Orientation:</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {tpl.orientation} ({tpl.feedDirection})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTemplate(tpl);
                      setIsTemplateModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-blue-600 hover:bg-blue-50 flex items-center gap-1"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Calibrate & Edit</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        await duplicateCheckTemplate(tpl.id);
                        refreshData();
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                      title="Duplicate Template"
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    {!tpl.isDefault && (
                      <button
                        type="button"
                        onClick={async () => {
                          await setDefaultCheckTemplate(tpl.id);
                          refreshData();
                        }}
                        className="px-2 py-1 text-[11px] font-bold text-slate-500 hover:text-emerald-600 rounded-lg hover:bg-slate-100"
                      >
                        Set Default
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: REPRINT QUEUE */}
      {/* ========================================================================= */}
      {activeTab === "reprints" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                Check Reprint Requests & Approvals
              </h3>
              <p className="text-xs text-slate-500">
                Authorized administrators review justifications and grant single-use reprint tokens.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 uppercase tracking-wider font-bold text-[10px] border-b">
                <tr>
                  <th className="py-3 px-4">Check №</th>
                  <th className="py-3 px-4">Payee & Amount</th>
                  <th className="py-3 px-4">Requested By</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Spoiled Leaf</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Auth Token</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {reprintRequests.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      No reprint requests recorded.
                    </td>
                  </tr>
                ) : (
                  reprintRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono font-bold">№ {req.check?.checkNumber}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 dark:text-white block uppercase">
                          {req.check?.payeeName}
                        </span>
                        <span className="font-mono text-blue-600 block text-[11px]">
                          ETB {Number(req.check?.amount || 0).toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold">{req.requestedByName || req.requestedBy}</span>
                        <span className="text-[10px] text-slate-400 block">
                          {new Date(req.requestedAt).toLocaleDateString("en-GB")}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                          {req.reasonCategory}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-rose-600 font-bold">
                        {req.spoiledCheckLeafNo || "N/A"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          req.status === "PENDING"
                            ? "bg-amber-100 text-amber-700 border border-amber-300"
                            : req.status === "APPROVED"
                            ? "bg-purple-100 text-purple-700"
                            : req.status === "CONSUMED"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-blue-600">{req.authToken || "—"}</td>
                      <td className="py-3 px-4 text-right">
                        {req.status === "PENDING" && currentUser.isAdmin ? (
                          <button
                            type="button"
                            onClick={() => setSelectedRequestForReview(req)}
                            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold"
                          >
                            Review & Decide
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">{req.status}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: SECURITY AUDIT TRAIL */}
      {/* ========================================================================= */}
      {activeTab === "audit" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                Immutable Check Printing Audit Trail
              </h3>
              <p className="text-xs text-slate-500">
                Non-editable record of all check creations, prints, reprint requests, authorizations, and blocked attempts.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 uppercase tracking-wider font-bold text-[10px] border-b">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Event Type</th>
                  <th className="py-3 px-4">Check №</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Attempt #</th>
                  <th className="py-3 px-4">Audit Details & Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {auditLogs.map((log) => {
                  const isBlocked = log.printType === "BLOCKED_ATTEMPT";
                  const isReprint = log.printType === "AUTHORIZED_REPRINT";

                  return (
                    <tr key={log.id} className={`hover:bg-slate-50/80 ${isBlocked ? "bg-rose-50/40" : ""}`}>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {new Date(log.printedAt).toLocaleString("en-GB")}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold uppercase ${
                          isBlocked
                            ? "bg-rose-600 text-white"
                            : isReprint
                            ? "bg-amber-600 text-white"
                            : "bg-slate-100 text-slate-800"
                        }`}>
                          {log.printType}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold">№ {log.checkNumber || log.check?.checkNumber || "—"}</td>
                      <td className="py-3 px-4 font-mono font-bold">{log.printedByName || log.printedBy}</td>
                      <td className="py-3 px-4 font-mono">{log.attemptNumber}x</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{log.notes}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* POPUP MODALS FOR CHEQUE PAYMENTS LIFECYCLE */}
      {/* ========================================================================= */}

      {/* 1. Cheque Payment Entry Modal */}
      <IssueBankCheckModal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
        bankAccounts={bankAccounts}
        templates={templates}
        paymentVouchers={paymentVouchers}
        onIssued={refreshData}
      />

      {/* 2. New ChequeBook Modal */}
      <NewChequeBookModal
        isOpen={isNewChequeBookModalOpen}
        onClose={() => setIsNewChequeBookModalOpen(false)}
        bankAccounts={bankAccounts}
        onCreated={refreshData}
      />

      {/* 3. Void Blank Cheque Modal */}
      <VoidBlankChequeModal
        isOpen={isVoidBlankModalOpen}
        onClose={() => setIsVoidBlankModalOpen(false)}
        bankAccounts={bankAccounts}
        availableChecks={checks.filter((c) => c.status === "AVAILABLE")}
        onVoided={refreshData}
      />

      {/* 4. Issued Cheque Clearance Modal */}
      <IssuedChequeClearanceModal
        isOpen={isClearanceModalOpen}
        onClose={() => setIsClearanceModalOpen(false)}
        issuedChecks={checks}
        onCleared={refreshData}
      />

      {/* 5. Issued Cheque Bounce Modal */}
      <IssuedChequeBounceModal
        isOpen={isBounceModalOpen}
        onClose={() => setIsBounceModalOpen(false)}
        issuedChecks={checks}
        onBounced={refreshData}
      />

      {/* 6. Issued Cheque Cancellation Modal */}
      <IssuedChequeCancellationModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        issuedChecks={checks}
        onCancelled={refreshData}
      />

      {/* 7. Issue Security Cheque Modal */}
      <IssueSecurityChequeModal
        isOpen={isSecurityChequeModalOpen}
        onClose={() => setIsSecurityChequeModalOpen(false)}
        bankAccounts={bankAccounts}
        onIssued={refreshData}
      />

      {/* 8. Check Template Editor Modal */}
      <CheckTemplateEditorModal
        isOpen={isTemplateModalOpen}
        onClose={() => {
          setIsTemplateModalOpen(false);
          setEditingTemplate(null);
        }}
        template={editingTemplate}
        onSaved={refreshData}
      />

      {/* 9. Request Check Reprint Modal */}
      <RequestCheckReprintModal
        isOpen={Boolean(selectedCheckForReprint)}
        onClose={() => setSelectedCheckForReprint(null)}
        check={selectedCheckForReprint}
        onSubmitted={refreshData}
      />

      {/* 10. Review Reprint Request Modal */}
      <ReviewReprintRequestModal
        isOpen={Boolean(selectedRequestForReview)}
        onClose={() => setSelectedRequestForReview(null)}
        request={selectedRequestForReview}
        onReviewed={refreshData}
      />

      {/* 11. Check Audit Trail Modal */}
      <CheckAuditTrailModal
        isOpen={Boolean(selectedCheckForAudit)}
        onClose={() => setSelectedCheckForAudit(null)}
        check={selectedCheckForAudit}
      />

      {/* 12. Desktop Axolon-Style Print Cheque & Select Cheque Window */}
      <DesktopPrintChequeModal
        isOpen={isDesktopPrintModalOpen}
        onClose={() => setIsDesktopPrintModalOpen(false)}
        availableChecks={checks}
        templates={templates}
        defaultTemplateId={templates.find((t) => t.isDefault)?.id || templates[0]?.id}
        initialSelectedCheckId={desktopPrintCheckId}
        onPrinted={refreshData}
      />

      {/* 13. Desktop Multiple Print Cheque Modal */}
      <MultiplePrintChequeModal
        isOpen={isMultiplePrintModalOpen}
        onClose={() => setIsMultiplePrintModalOpen(false)}
        availableChecks={checks}
        templates={templates}
        bankAccounts={bankAccounts}
        chequeBooks={chequeBooks}
        defaultTemplateId={templates.find((t) => t.isDefault)?.id || templates[0]?.id}
        onPrinted={refreshData}
      />

      {/* 14. Payment Requisition Link Modal */}
      {linkingCheck && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Link Cheque № {linkingCheck.checkNumber} to Payment Requisition
                  </h3>
                  <p className="text-xs text-slate-500">
                    Cheque ID: {linkingCheck.id.slice(0, 10)} • Payee: {linkingCheck.payeeName} • Amount: ETB {Number(linkingCheck.amount || 0).toLocaleString()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLinkingCheck(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search requisitions by PV number, payee, or project..."
                  value={linkingSearch}
                  onChange={(e) => setLinkingSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                />
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {paymentVouchers
                  .filter((pv) => {
                    if (!linkingSearch) return true;
                    const q = linkingSearch.toLowerCase();
                    return (
                      pv.voucherNo?.toLowerCase().includes(q) ||
                      pv.payeeName?.toLowerCase().includes(q) ||
                      pv.project?.name?.toLowerCase().includes(q) ||
                      pv.project?.code?.toLowerCase().includes(q)
                    );
                  })
                  .map((pv) => (
                    <div
                      key={pv.id}
                      className="p-3 hover:bg-blue-50/50 dark:hover:bg-slate-800/60 flex items-center justify-between transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400">
                            {pv.voucherNo}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {pv.status}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-900 dark:text-white mt-0.5">
                          {pv.payeeName}
                        </p>
                        {pv.project && (
                          <p className="text-[10px] text-slate-500">
                            Project: {pv.project.code || pv.project.name}
                          </p>
                        )}
                        <p className="text-[10px] font-mono text-emerald-600 font-bold">
                          Net: ETB {Number(pv.netPayable || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isLinkingSubmitting}
                        onClick={() => handleLinkRequisition(pv.id)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                      >
                        <FileCheck className="w-3.5 h-3.5" />
                        <span>{isLinkingSubmitting ? "Linking..." : "Select & Link"}</span>
                      </button>
                    </div>
                  ))}
                {paymentVouchers.length === 0 && (
                  <div className="p-4 text-center text-xs text-slate-400">
                    No approved payment requisitions available to link.
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setLinkingCheck(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 15. Payment Requisition & Voucher Modal (Model PV-01) */}
      <PaymentVoucherModal
        data={selectedVoucherForModal}
        isOpen={Boolean(selectedVoucherForModal)}
        onClose={() => setSelectedVoucherForModal(null)}
      />
    </div>
  );
};
