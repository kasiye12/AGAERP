"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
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
  QrCode,
  X,
  Eye,
  Check,
  AlertCircle,
  Percent,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import {
  buildOF024WHTExcelXml,
  downloadStyledExcelFile,
  OF024WHTReportData,
} from "@/lib/styledExcelExport";

export interface SerializedOF024WHTReceipt {
  id: string;
  receiptNo: string;
  receiptDate: string;
  receiptDateEth: string;
  paymentVoucherId: string;
  paymentVoucherNo: string;
  invoiceRef: string | null;
  poNumber: string | null;
  ipcNumber: string | null;
  withholdingAgentName: string;
  withholdingAgentTin: string;
  payeeName: string;
  payeeNameAmharic: string | null;
  payeeTin: string;
  payeeType: string;
  taxReason: string;
  statutoryArticle: string;
  grossBase: number;
  taxRate: number;
  taxWithheld: number;
  remittedToMoREV: boolean;
  remittanceDate: string | null;
  morevBatchRef: string | null;
  certifiedBy: string;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  paymentMethod: string;
  bankName: string | null;
  bankAccountNo: string | null;
  checkOrReferenceNo: string | null;
}

interface OF024ClientViewProps {
  company: {
    name: string;
    nameAmharic: string;
    address: string;
    tin: string;
    vat: string;
    phone: string;
    email: string;
    website: string;
  };
  initialData: SerializedOF024WHTReceipt[];
  projects: Array<{ id: string; code: string; name: string; location: string | null }>;
  selectedReceiptId: string | null;
}

export function OF024ClientView({
  company,
  initialData,
  projects,
  selectedReceiptId,
}: OF024ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"register" | "monthly" | "vendors" | "certificate">(
    selectedReceiptId ? "certificate" : "register"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedReason, setSelectedReason] = useState("ALL");
  const [activeReceiptId, setActiveReceiptId] = useState<string | null>(
    selectedReceiptId || (initialData.length > 0 ? initialData[0].id : null)
  );
  const [inspectReceipt, setInspectReceipt] = useState<SerializedOF024WHTReceipt | null>(null);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return initialData.filter((r) => {
      if (selectedProject !== "ALL" && r.projectId !== selectedProject) return false;
      if (selectedStatus === "REMITTED" && !r.remittedToMoREV) return false;
      if (selectedStatus === "PENDING" && r.remittedToMoREV) return false;
      if (selectedReason !== "ALL" && r.taxReason !== selectedReason) return false;

      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const matchesReceipt = r.receiptNo.toLowerCase().includes(query);
        const matchesPayee = r.payeeName.toLowerCase().includes(query);
        const matchesTin = r.payeeTin.toLowerCase().includes(query);
        const matchesVoucher = r.paymentVoucherNo.toLowerCase().includes(query);
        const matchesBatch = r.morevBatchRef?.toLowerCase().includes(query);
        const matchesProject = r.projectName.toLowerCase().includes(query);

        if (!matchesReceipt && !matchesPayee && !matchesTin && !matchesVoucher && !matchesBatch && !matchesProject) {
          return false;
        }
      }

      return true;
    });
  }, [initialData, selectedProject, selectedStatus, selectedReason, searchQuery]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalReceipts = filteredData.length;
    const remittedCount = filteredData.filter((r) => r.remittedToMoREV).length;
    const pendingCount = totalReceipts - remittedCount;

    const grossBase = filteredData.reduce((sum, r) => sum + r.grossBase, 0);
    const taxWithheld = filteredData.reduce((sum, r) => sum + r.taxWithheld, 0);
    const remittedAmount = filteredData
      .filter((r) => r.remittedToMoREV)
      .reduce((sum, r) => sum + r.taxWithheld, 0);
    const pendingAmount = taxWithheld - remittedAmount;
    const remittanceRate = taxWithheld > 0 ? (remittedAmount / taxWithheld) * 100 : 0;

    return {
      totalReceipts,
      remittedCount,
      pendingCount,
      grossBase,
      taxWithheld,
      remittedAmount,
      pendingAmount,
      remittanceRate,
    };
  }, [filteredData]);

  // Active Certificate Object
  const activeReceipt = useMemo(() => {
    if (!activeReceiptId) return filteredData[0] || initialData[0] || null;
    return initialData.find((r) => r.id === activeReceiptId) || initialData[0] || null;
  }, [activeReceiptId, initialData, filteredData]);

  // Monthly Aggregated Grouping for Tab 2
  const monthlySchedules = useMemo(() => {
    const groups: Record<
      string,
      {
        monthKey: string;
        receiptCount: number;
        grossBase: number;
        twoPercentWithheld: number;
        thirtyPercentWithheld: number;
        totalWithheld: number;
        remittedAmount: number;
        pendingAmount: number;
        batchRefs: Set<string>;
      }
    > = {};

    filteredData.forEach((r) => {
      const monthKey = r.receiptDate.substring(0, 7); // YYYY-MM
      if (!groups[monthKey]) {
        groups[monthKey] = {
          monthKey,
          receiptCount: 0,
          grossBase: 0,
          twoPercentWithheld: 0,
          thirtyPercentWithheld: 0,
          totalWithheld: 0,
          remittedAmount: 0,
          pendingAmount: 0,
          batchRefs: new Set(),
        };
      }

      groups[monthKey].receiptCount += 1;
      groups[monthKey].grossBase += r.grossBase;
      if (r.taxRate >= 30) {
        groups[monthKey].thirtyPercentWithheld += r.taxWithheld;
      } else {
        groups[monthKey].twoPercentWithheld += r.taxWithheld;
      }
      groups[monthKey].totalWithheld += r.taxWithheld;
      if (r.remittedToMoREV) {
        groups[monthKey].remittedAmount += r.taxWithheld;
      } else {
        groups[monthKey].pendingAmount += r.taxWithheld;
      }
      if (r.morevBatchRef) {
        groups[monthKey].batchRefs.add(r.morevBatchRef);
      }
    });

    return Object.values(groups).sort((a, b) => (b.monthKey > a.monthKey ? 1 : -1));
  }, [filteredData]);

  // Vendor Tax Ledger Grouping for Tab 3
  const vendorLedgers = useMemo(() => {
    const groups: Record<
      string,
      {
        payeeName: string;
        payeeTin: string;
        payeeType: string;
        receiptCount: number;
        grossBase: number;
        totalWithheld: number;
        remittedWithheld: number;
        pendingWithheld: number;
      }
    > = {};

    filteredData.forEach((r) => {
      const key = `${r.payeeName}__${r.payeeTin}`;
      if (!groups[key]) {
        groups[key] = {
          payeeName: r.payeeName,
          payeeTin: r.payeeTin,
          payeeType: r.payeeType,
          receiptCount: 0,
          grossBase: 0,
          totalWithheld: 0,
          remittedWithheld: 0,
          pendingWithheld: 0,
        };
      }

      groups[key].receiptCount += 1;
      groups[key].grossBase += r.grossBase;
      groups[key].totalWithheld += r.taxWithheld;
      if (r.remittedToMoREV) {
        groups[key].remittedWithheld += r.taxWithheld;
      } else {
        groups[key].pendingWithheld += r.taxWithheld;
      }
    });

    return Object.values(groups).sort((a, b) => b.totalWithheld - a.totalWithheld);
  }, [filteredData]);

  // Excel XML Export Handler
  const handleExportExcel = () => {
    const records = filteredData.map((r) => ({
      receiptNo: r.receiptNo,
      receiptDate: r.receiptDate,
      receiptDateEth: r.receiptDateEth,
      paymentVoucherNo: r.paymentVoucherNo,
      payeeName: r.payeeName,
      payeeTin: r.payeeTin,
      taxReason: r.taxReason,
      statutoryArticle: r.statutoryArticle,
      grossBase: r.grossBase,
      taxRate: r.taxRate,
      taxWithheld: r.taxWithheld,
      remittedToMoREV: r.remittedToMoREV,
      remittanceDate: r.remittanceDate || "—",
      morevBatchRef: r.morevBatchRef || "—",
      projectName: r.projectName,
      certifiedBy: r.certifiedBy,
    }));

    const reportData: OF024WHTReportData = {
      companyName: company.name,
      withholdingAgentTin: company.tin,
      reportTitle: "STATUTORY TAX WITHHOLDING & MOREV DECLARATION DOSSIER",
      formRef: "OF/AGA/FIN/024",
      modelCode: "MODEL WHT-01",
      generatedDate: new Date().toISOString().split("T")[0],
      dateRange: "Fiscal Year 2016/2017 E.C. (2024/2026 G.C.)",
      filterProject:
        selectedProject === "ALL"
          ? "All Projects"
          : projects.find((p) => p.id === selectedProject)?.name || selectedProject,
      filterStatus: selectedStatus === "ALL" ? "All Statuses" : selectedStatus,
      filterTaxReason: selectedReason === "ALL" ? "All Tax Reasons" : selectedReason,
      totalReceipts: metrics.totalReceipts,
      totalRemittedCount: metrics.remittedCount,
      totalPendingCount: metrics.pendingCount,
      totalGrossBase: metrics.grossBase,
      totalTaxWithheld: metrics.taxWithheld,
      totalRemittedAmount: metrics.remittedAmount,
      totalPendingAmount: metrics.pendingAmount,
      remittanceRate: metrics.remittanceRate,
      records,
    };

    const xml = buildOF024WHTExcelXml(reportData);
    const dateStr = new Date().toISOString().split("T")[0];
    downloadStyledExcelFile(xml, `AGA_OF024_TAX_WITHHOLDING_${dateStr}.xls`);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Banner Navigation & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs print:hidden">
        <div>
          <Link
            href="/finance/payables"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Accounts Payable Hub
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
              Form Ref: OF/AGA/FIN/024 &bull; Standard Model: MODEL WHT-01
            </span>
            <span className="px-2 py-0.5 rounded-full text-2xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
              FDRE MoREV &bull; Proclamation No. 979/2016
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mt-1 tracking-tight">
            Statutory Tax Withholding &amp; MoREV Declaration Dossier
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-3xl">
            የተቀናሽ ግብርና የታክስ ማስታወቂያ ማረጋገጫ ሠነድ &bull; Mandatory 2% supply of goods/services tax withholding,
            30% non-TIN penalty deductions, monthly Ministry of Revenues (MoREV) e-Tax remittance schedules, and 4-tier statutory tax governance matrix.
          </p>
        </div>

        {/* Global Toolbar Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl hover:bg-emerald-100 transition-colors shadow-2xs"
            title="Download formatted Excel XML report with formula totals & styling"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Export Styled Excel (.xls)
          </button>
          <button
            onClick={() => {
              setActiveTab("certificate");
              setTimeout(() => window.print(), 200);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" />
            Print Active Certificate
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              WHT Certificates
            </span>
            <span className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <FileCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {metrics.totalReceipts}
            </span>
            <span className="text-xs text-gray-500">Receipts Issued</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>
              <b className="text-emerald-600 dark:text-emerald-400">{metrics.remittedCount}</b> Remitted
            </span>
            <span>
              <b className="text-amber-600 dark:text-amber-400">{metrics.pendingCount}</b> Pending MoREV
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Taxable Gross Base
            </span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {formatETB(metrics.grossBase)}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>Subject to Art. 92 &amp; 93</span>
            <span className="text-emerald-600 font-semibold">100% Reconciled</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Tax Withheld
            </span>
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Scale className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
              {formatETB(metrics.taxWithheld)}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-gray-600 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-slate-800">
            <span>Deducted at Source</span>
            <span className="text-blue-600">Agent TIN: {company.tin}</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              MoREV Remittance Rate
            </span>
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Landmark className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-gray-900 dark:text-white">
              {metrics.remittanceRate.toFixed(1)}%
            </span>
            <span className="text-xs text-gray-500">Compliance Rate</span>
          </div>
          <div className="mt-2 w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                metrics.remittanceRate >= 100
                  ? "bg-emerald-500"
                  : metrics.remittanceRate >= 50
                  ? "bg-blue-500"
                  : "bg-amber-500"
              }`}
              style={{ width: `${Math.min(100, metrics.remittanceRate)}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-2xs text-gray-500 dark:text-gray-400">
            <span>Remitted: {formatETB(metrics.remittedAmount)}</span>
            <span>Pending: {formatETB(metrics.pendingAmount)}</span>
          </div>
        </div>
      </div>

      {/* Interactive Tabs Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-slate-800 pb-2 print:hidden">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "register"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 1: WHT Master Register ({filteredData.length})
          </button>
          <button
            onClick={() => setActiveTab("monthly")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "monthly"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 2: MoREV Monthly Remittance &amp; Tax Filing Schedule
          </button>
          <button
            onClick={() => setActiveTab("vendors")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "vendors"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 3: Vendor &amp; Subcontractor Tax Compliance Ledger
          </button>
          <button
            onClick={() => setActiveTab("certificate")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === "certificate"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800"
            }`}
          >
            Tab 4: Official Dual-Language Model WHT-01 Certificate
          </button>
        </div>

        {/* Certificate PO Selector */}
        {activeTab === "certificate" && (
          <div className="flex items-center gap-2">
            <span className="text-2xs font-bold uppercase text-gray-500">Select Certificate:</span>
            <select
              value={activeReceipt?.id || ""}
              onChange={(e) => setActiveReceiptId(e.target.value)}
              className="text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              {filteredData.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.receiptNo} — {r.payeeName} ({formatETB(r.taxWithheld)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Multi-Dimensional Filter Bar (Shown on Tabs 1, 2, 3) */}
      {activeTab !== "certificate" && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-3 print:hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Search Input */}
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search receipt #, payee name, TIN, voucher ref, MoREV batch..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Project Filter */}
            <div>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Project Sites</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Remittance Status Filter */}
            <div>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Remittance Statuses</option>
                <option value="REMITTED">Remitted to MoREV</option>
                <option value="PENDING">Pending Remittance</option>
              </select>
            </div>

            {/* Tax Reason Filter */}
            <div>
              <select
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                className="w-full py-2 px-3 text-xs bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Tax Reasons</option>
                <option value="SUPPLY_OF_GOODS">Supply of Goods (2%)</option>
                <option value="SUPPLY_OF_SERVICES">Supply of Services (2%)</option>
                <option value="RENTAL">Equipment / Vehicle Rental</option>
                <option value="NON_TIN_PENALTY">Non-TIN Penalty (30%)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: WHT MASTER REGISTER */}
      {activeTab === "register" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 text-2xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Receipt No. &amp; Date</th>
                  <th className="py-3 px-4">Payee / Beneficiary &amp; TIN</th>
                  <th className="py-3 px-4">Project &amp; Payment Voucher</th>
                  <th className="py-3 px-4">Tax Reason &amp; Article</th>
                  <th className="py-3 px-4 text-right">Gross Base (ETB)</th>
                  <th className="py-3 px-4 text-center">Rate</th>
                  <th className="py-3 px-4 text-right">Tax Withheld (ETB)</th>
                  <th className="py-3 px-4 text-center">MoREV Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-gray-400">
                      No withholding tax receipts found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((r) => (
                    <tr
                      key={r.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono font-black text-blue-600 dark:text-blue-400">
                          {r.receiptNo}
                        </div>
                        <div className="text-2xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          {r.receiptDate} &bull; {r.receiptDateEth}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">{r.payeeName}</div>
                        <div className="text-2xs text-gray-500 font-mono">
                          TIN: {r.payeeTin} &bull; {r.payeeType}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-gray-800 dark:text-slate-200">
                          {r.projectName}
                        </div>
                        <div className="text-2xs text-gray-500 font-mono flex items-center gap-1.5 mt-0.5">
                          <span className="text-indigo-600 dark:text-indigo-400">
                            PV: {r.paymentVoucherNo}
                          </span>
                          {r.invoiceRef && <span>&bull; Inv: {r.invoiceRef}</span>}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-800 dark:text-slate-200">
                          {r.taxReason.replace(/_/g, " ")}
                        </div>
                        <div className="text-2xs text-gray-500">{r.statutoryArticle}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {formatETB(r.grossBase)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`font-mono font-bold text-xs ${
                            r.taxRate >= 30 ? "text-red-600 dark:text-red-400" : "text-blue-600 dark:text-blue-400"
                          }`}
                        >
                          {r.taxRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-amber-600 dark:text-amber-400">
                        {formatETB(r.taxWithheld)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-black uppercase tracking-wider ${
                            r.remittedToMoREV
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                              : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                          }`}
                        >
                          {r.remittedToMoREV ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> Remitted
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3" /> Pending
                            </>
                          )}
                        </span>
                        {r.morevBatchRef && (
                          <div className="text-3xs text-gray-400 font-mono mt-0.5">
                            Batch: {r.morevBatchRef}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setInspectReceipt(r)}
                            className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Inspect full transaction details & voucher"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setActiveReceiptId(r.id);
                              setActiveTab("certificate");
                            }}
                            className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Open Model WHT-01 Print Certificate"
                          >
                            <FileText className="w-4 h-4" />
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
      )}

      {/* TAB 2: MOREV MONTHLY REMITTANCE & TAX FILING SCHEDULE */}
      {activeTab === "monthly" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-gray-900 dark:text-white">
                MoREV Monthly Tax Declaration &amp; Statutory Remittance Schedule
              </h3>
              <p className="text-2xs text-gray-500 dark:text-gray-400">
                Aggregated by monthly tax filing period for declaration under Council of Ministers Regulation No. 410/2017.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-xl text-2xs font-bold bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/20">
              Monthly MoREV Declaration Portal
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 text-2xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Tax Period (Month)</th>
                  <th className="py-3 px-4 text-center">Receipts Count</th>
                  <th className="py-3 px-4 text-right">Gross Taxable Base (ETB)</th>
                  <th className="py-3 px-4 text-right">2% Tax Withheld (ETB)</th>
                  <th className="py-3 px-4 text-right">30% Non-TIN Tax (ETB)</th>
                  <th className="py-3 px-4 text-right">Total Withholding Tax</th>
                  <th className="py-3 px-4 text-right">Remitted to MoREV</th>
                  <th className="py-3 px-4 text-right">Pending Remittance</th>
                  <th className="py-3 px-4 text-center">Remittance Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {monthlySchedules.map((m) => {
                  const rate = m.totalWithheld > 0 ? (m.remittedAmount / m.totalWithheld) * 100 : 0;
                  return (
                    <tr
                      key={m.monthKey}
                      className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                        {m.monthKey}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-semibold">
                        {m.receiptCount} Receipts
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold">
                        {formatETB(m.grossBase)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-blue-600 dark:text-blue-400">
                        {formatETB(m.twoPercentWithheld)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-red-600 dark:text-red-400">
                        {formatETB(m.thirtyPercentWithheld)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-amber-600 dark:text-amber-400">
                        {formatETB(m.totalWithheld)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {formatETB(m.remittedAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                        {formatETB(m.pendingAmount)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-2xs font-bold font-mono">
                            {rate.toFixed(0)}%
                          </span>
                          <div className="w-16 bg-gray-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                rate >= 100
                                  ? "bg-emerald-500"
                                  : rate > 0
                                  ? "bg-blue-500"
                                  : "bg-amber-500"
                              }`}
                              style={{ width: `${Math.min(100, rate)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: VENDOR & SUBCONTRACTOR TAX COMPLIANCE LEDGER */}
      {activeTab === "vendors" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-gray-900 dark:text-white">
                Vendor &amp; Subcontractor Cumulative Tax Withholding Ledger
              </h3>
              <p className="text-2xs text-gray-500 dark:text-gray-400">
                Auditing annual cumulative tax deductions per supplier and subcontractor TIN.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-gray-500">
              {vendorLedgers.length} Registered Payees
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 text-2xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Payee / Beneficiary Name</th>
                  <th className="py-3 px-4">Tax Identification Number (TIN)</th>
                  <th className="py-3 px-4">Payee Classification</th>
                  <th className="py-3 px-4 text-center">Receipts Count</th>
                  <th className="py-3 px-4 text-right">Cumulative Gross Base</th>
                  <th className="py-3 px-4 text-right">Cumulative Tax Withheld</th>
                  <th className="py-3 px-4 text-right">Remitted to MoREV</th>
                  <th className="py-3 px-4 text-right">Pending Remittance</th>
                  <th className="py-3 px-4 text-center">TIN Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {vendorLedgers.map((v) => (
                  <tr
                    key={`${v.payeeName}-${v.payeeTin}`}
                    className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">
                      {v.payeeName}
                    </td>
                    <td className="py-3 px-4 font-mono text-gray-700 dark:text-slate-300">
                      {v.payeeTin}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex px-2 py-0.5 rounded-md text-2xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                        {v.payeeType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold">
                      {v.receiptCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      {formatETB(v.grossBase)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-black text-amber-600 dark:text-amber-400">
                      {formatETB(v.totalWithheld)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatETB(v.remittedWithheld)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                      {formatETB(v.pendingWithheld)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-2xs font-black uppercase ${
                          v.payeeTin && v.payeeTin !== "N/A"
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                            : "bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20"
                        }`}
                      >
                        {v.payeeTin && v.payeeTin !== "N/A" ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Valid TIN
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3 h-3" /> Non-TIN
                          </>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: OFFICIAL DUAL-LANGUAGE MODEL WHT-01 CERTIFICATE */}
      {activeTab === "certificate" && activeReceipt && (
        <div className="space-y-4">
          {/* Certificate Action Bar (Print Only Hidden) */}
          <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 p-4 rounded-2xl border border-amber-200 dark:border-amber-800 print:hidden">
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-amber-600 text-white shadow-xs">
                <FileCheck className="w-5 h-5" />
              </span>
              <div>
                <h4 className="text-xs font-black text-amber-900 dark:text-amber-300">
                  Model WHT-01 Official Tax Withholding Certificate
                </h4>
                <p className="text-2xs text-amber-700 dark:text-amber-400">
                  Dual-language statutory certificate conforming to FDRE Ministry of Revenues directives.
                </p>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print Official Certificate
            </button>
          </div>

          {/* Printable Document Sheet */}
          <div className="bg-white text-slate-900 p-8 sm:p-12 rounded-2xl border border-gray-200 shadow-md print:border-none print:shadow-none print:p-0 max-w-4xl mx-auto space-y-6">
            {/* Header Block: Federal Emblem, Ministry Reference & Company Header */}
            <div className="border-b-2 border-slate-900 pb-4">
              <div className="flex justify-between items-start gap-4">
                <div className="flex items-center gap-4">
                  <CompanyLogo className="h-16 w-auto object-contain" />
                  <div>
                    <h2 className="text-xl font-black uppercase tracking-tight text-slate-900">
                      {company.name}
                    </h2>
                    <p className="text-xs text-slate-600 font-semibold">
                      {company.nameAmharic} &bull; General Contractor Category-1
                    </p>
                    <p className="text-2xs text-slate-500 mt-0.5">
                      {company.address} &bull; Tel: {company.phone}
                    </p>
                    <p className="text-2xs text-slate-500 font-mono">
                      Withholding Agent TIN: <b>{company.tin}</b> &bull; VAT: {company.vat}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="inline-block px-3 py-1 bg-slate-900 text-white font-mono font-black text-xs rounded-md uppercase tracking-wider">
                    FORM OF/AGA/FIN/024
                  </div>
                  <div className="text-2xs font-bold text-slate-600 mt-1 uppercase">
                    STANDARD MODEL: MODEL WHT-01
                  </div>
                  <div className="text-2xs text-slate-500">
                    FDRE Ministry of Revenues &bull; Proclamation No. 979/2016
                  </div>
                </div>
              </div>

              {/* Title Banner */}
              <div className="text-center mt-6">
                <h1 className="text-lg sm:text-xl font-black uppercase tracking-wider text-slate-900">
                  OFFICIAL TAX WITHHOLDING CERTIFICATE
                </h1>
                <p className="text-xs font-bold text-slate-700 mt-0.5">
                  የተቀናሽ ግብር ደረሰኝ (ሞዴል ደብሊውኤችቲ 01)
                </p>
              </div>
            </div>

            {/* Document Metadata Grid */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              {/* Left Column: Withholding Agent Details */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-2xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                  I. Withholding Agent &bull; ግብር ቀንሶ ገቢ አድራጊ
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Agent Name:</span>
                  <span className="font-bold text-slate-900">{company.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Agent TIN (የግብር ከፋይ መለያ ቁጥር):</span>
                  <span className="font-mono font-black text-slate-900">{company.tin}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Certificate No (የደረሰኝ ቁጥር):</span>
                  <span className="font-mono font-black text-blue-800">{activeReceipt.receiptNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Issue Date (G.C.):</span>
                  <span className="font-semibold text-slate-900">{activeReceipt.receiptDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">ቀን (ዓ.ም):</span>
                  <span className="font-semibold text-slate-900">{activeReceipt.receiptDateEth}</span>
                </div>
              </div>

              {/* Right Column: Payee Beneficiary Details */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-2xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                  II. Payee / Beneficiary &bull; ክፍያ የተፈጸመለት አካል
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Payee Name:</span>
                  <span className="font-bold text-slate-900">{activeReceipt.payeeName}</span>
                </div>
                {activeReceipt.payeeNameAmharic && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">የተከፋይ ስም:</span>
                    <span className="font-semibold text-slate-800">{activeReceipt.payeeNameAmharic}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-600">Payee TIN (የተከፋይ መለያ ቁጥር):</span>
                  <span className="font-mono font-bold text-slate-900">{activeReceipt.payeeTin}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Payment Voucher Ref:</span>
                  <span className="font-mono text-slate-800">{activeReceipt.paymentVoucherNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Project / Site:</span>
                  <span className="font-semibold text-slate-800">{activeReceipt.projectName}</span>
                </div>
              </div>
            </div>

            {/* Statutory Reason & Legal Proclamation Citation */}
            <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-200 text-xs flex justify-between items-center">
              <div>
                <span className="font-bold text-blue-950">Statutory Tax Reason (የግብር ዓይነት): </span>
                <span className="text-blue-900">{activeReceipt.taxReason.replace(/_/g, " ")}</span>
              </div>
              <div>
                <span className="font-bold text-blue-950">Governing Proclamation: </span>
                <span className="font-mono text-blue-900">{activeReceipt.statutoryArticle}</span>
              </div>
            </div>

            {/* Tax Computation Table */}
            <div>
              <div className="text-2xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                III. Taxable Base &amp; Withholding Deduction &bull; የታክስ ስሌት ዝርዝር
              </div>
              <table className="w-full text-left border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300 text-2xs uppercase">
                    <th className="p-2 border-r border-slate-300 w-12 text-center">Item</th>
                    <th className="p-2 border-r border-slate-300">Transaction Description / Invoice Ref</th>
                    <th className="p-2 border-r border-slate-300 w-32 text-right">Taxable Gross Base (ETB)</th>
                    <th className="p-2 border-r border-slate-300 w-24 text-center">Tax Rate %</th>
                    <th className="p-2 w-36 text-right">Tax Withheld (ETB)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-2.5 border-r border-slate-200 text-center font-mono">1</td>
                    <td className="p-2.5 border-r border-slate-200">
                      <div className="font-bold text-slate-900">
                        {activeReceipt.taxReason.replace(/_/g, " ")} — PV #{activeReceipt.paymentVoucherNo}
                      </div>
                      <div className="text-2xs text-slate-500">
                        Commercial Invoice Ref: {activeReceipt.invoiceRef || "N/A"} &bull; PO:{" "}
                        {activeReceipt.poNumber || "N/A"}
                      </div>
                    </td>
                    <td className="p-2.5 border-r border-slate-200 text-right font-mono font-bold text-slate-900">
                      {formatETB(activeReceipt.grossBase)}
                    </td>
                    <td className="p-2.5 border-r border-slate-200 text-center font-mono font-black text-blue-800">
                      {activeReceipt.taxRate.toFixed(2)}%
                    </td>
                    <td className="p-2.5 text-right font-mono font-black text-amber-700">
                      {formatETB(activeReceipt.taxWithheld)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Financial Summary & Words */}
            <div className="flex justify-end">
              <div className="w-80 space-y-1.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Total Taxable Payment (ጠቅላላ ክፍያ):</span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatETB(activeReceipt.grossBase)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 bg-amber-50 px-2 rounded-md border border-amber-300">
                  <span className="font-black text-amber-950">
                    Total Tax Withheld (የተቀነሰው ግብር):
                  </span>
                  <span className="font-mono font-black text-amber-900">
                    {formatETB(activeReceipt.taxWithheld)}
                  </span>
                </div>
              </div>
            </div>

            {/* Amount In Words (English & Amharic) */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
              <div>
                <span className="font-bold text-slate-800">Tax Withheld in Words: </span>
                <span className="italic text-slate-700">
                  {formatBirrInWordsEn(activeReceipt.taxWithheld)}
                </span>
              </div>
              <div>
                <span className="font-bold text-slate-800">የተቀነሰው ግብር በቃላት: </span>
                <span className="italic text-slate-700">
                  {formatBirrInWordsAm(activeReceipt.taxWithheld)}
                </span>
              </div>
            </div>

            {/* Statutory Certification & Legal Notice */}
            <div className="text-2xs text-slate-600 space-y-1 border-t border-slate-300 pt-3 leading-relaxed">
              <div className="font-bold text-slate-800 uppercase">
                IV. Statutory Tax Certification &amp; Compliance Notice (የህግ ግዴታና ማረጋገጫ):
              </div>
              <p>
                1. <b>Legal Mandate:</b> This withholding tax certificate is issued in compliance with Article 92
                of FDRE Federal Income Tax Proclamation No. 979/2016. The tax withheld has been deposited or will be remitted to the Ministry of Revenues within thirty (30) days from the end of the month in which the payment was effected.
              </p>
              <p>
                2. <b>Tax Credit Authorization:</b> The beneficiary is entitled to utilize this original certificate
                as official credit against their annual income tax assessment upon submission to the tax authority.
              </p>
            </div>

            {/* 4-Tier Statutory Signing Authority Matrix */}
            <div className="border-t-2 border-slate-900 pt-4">
              <div className="text-center font-bold text-2xs uppercase tracking-wider text-slate-700 mb-3">
                V. Statutory 4-Tier Approval &amp; Remittance Authority &bull; የኃላፊዎች ማረጋገጫና ፊርማ
              </div>
              <div className="grid grid-cols-4 gap-3 text-center text-2xs">
                {/* Signatory 1 */}
                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">1. PREPARED BY</div>
                    <div className="text-slate-500">Tax Accountant / AP</div>
                    <div className="text-2xs text-slate-400">ያዘጋጀው የታክስ አካውንታንት</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 2 */}
                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">2. AUDITED &amp; RECONCILED</div>
                    <div className="text-slate-500">Chief Accountant</div>
                    <div className="text-2xs text-slate-400">የመረመረው ዋና ሒሳብ ሹም</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 3 */}
                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">3. APPROVED BY</div>
                    <div className="text-slate-500">Finance Director / CFO</div>
                    <div className="text-2xs text-slate-400">ያጸደቀው የፋይናንስ ዳይሬክተር</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>

                {/* Signatory 4 */}
                <div className="border border-slate-300 p-2.5 rounded-lg flex flex-col justify-between h-28">
                  <div>
                    <div className="font-bold text-slate-800">4. REMITTED TO MoREV</div>
                    <div className="text-slate-500">Cashier / Treasury</div>
                    <div className="text-2xs text-slate-400">ወደ ገቢዎች ያስገባው ገንዘብ ያዥ</div>
                  </div>
                  <div>
                    <div className="border-b border-dotted border-slate-400 mb-1"></div>
                    <div className="text-2xs text-slate-500">Sign &amp; Date</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Document Control Footer & QR Code */}
            <div className="flex items-center justify-between text-2xs text-slate-400 border-t border-slate-200 pt-3">
              <div className="flex items-center gap-2">
                <QrCode className="w-8 h-8 text-slate-700" />
                <div>
                  <div className="font-mono font-bold text-slate-600">
                    WHT-HASH: {activeReceipt.id.substring(0, 18).toUpperCase()}
                  </div>
                  <div>Verify: ERP Audit Portal &bull; Form Ref: OF/AGA/FIN/024</div>
                </div>
              </div>
              <div className="text-right">
                <div>Original: Payee / Duplicate: MoREV Declaration / Triplicate: Book Copy</div>
                <div className="font-semibold text-slate-500">TNT Construction &amp; Trading ERP</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INSPECTION DRAWER */}
      {inspectReceipt && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs print:hidden animate-in fade-in">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 h-full shadow-2xl p-6 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-800 pb-4">
              <div>
                <span className="text-2xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Tax Withholding Traceability
                </span>
                <h3 className="text-xl font-black text-gray-900 dark:text-white mt-0.5">
                  Receipt: {inspectReceipt.receiptNo}
                </h3>
              </div>
              <button
                onClick={() => setInspectReceipt(null)}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Payee Info */}
            <div className="bg-gray-50 dark:bg-slate-800/60 p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2 text-xs">
              <div className="text-2xs text-gray-400 uppercase font-bold">Payee Details</div>
              <div className="font-bold text-base text-gray-900 dark:text-white">
                {inspectReceipt.payeeName}
              </div>
              <div className="text-gray-500 font-mono">
                TIN: <b>{inspectReceipt.payeeTin}</b> &bull; Type: {inspectReceipt.payeeType}
              </div>
            </div>

            {/* Tax Calculation */}
            <div className="bg-amber-50/50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-200 dark:border-amber-900 space-y-2 text-xs">
              <div className="text-2xs text-amber-700 dark:text-amber-400 uppercase font-bold">
                Tax Deduction Breakdown
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Taxable Gross Base:</span>
                <span className="font-mono font-bold text-gray-900 dark:text-white">
                  {formatETB(inspectReceipt.grossBase)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Withholding Tax Rate:</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                  {inspectReceipt.taxRate.toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between font-black text-amber-700 dark:text-amber-400 pt-2 border-t border-amber-200 dark:border-amber-800">
                <span>Statutory Tax Withheld:</span>
                <span className="font-mono text-base">{formatETB(inspectReceipt.taxWithheld)}</span>
              </div>
            </div>

            {/* Associated Payment Details */}
            <div className="space-y-2 text-xs">
              <h4 className="text-2xs font-black uppercase tracking-wider text-gray-500">
                Payment Voucher &amp; Banking Lineage
              </h4>
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 rounded-xl space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Voucher Number:</span>
                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {inspectReceipt.paymentVoucherNo}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Method:</span>
                  <span className="font-semibold">{inspectReceipt.paymentMethod}</span>
                </div>
                {inspectReceipt.bankName && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Bank Account:</span>
                    <span>
                      {inspectReceipt.bankName} ({inspectReceipt.bankAccountNo})
                    </span>
                  </div>
                )}
                {inspectReceipt.checkOrReferenceNo && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Check / Ref:</span>
                    <span className="font-mono">{inspectReceipt.checkOrReferenceNo}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-500">Project Site:</span>
                  <span className="font-semibold">{inspectReceipt.projectName}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-4">
              <button
                onClick={() => {
                  setActiveReceiptId(inspectReceipt.id);
                  setActiveTab("certificate");
                  setInspectReceipt(null);
                }}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors text-center"
              >
                Open Official Certificate
              </button>
              <button
                onClick={() => setInspectReceipt(null)}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
