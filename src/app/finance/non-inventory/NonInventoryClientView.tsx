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
  Plus,
  Eye,
  Check,
  RotateCcw,
  Sparkles,
  PieChart,
} from "lucide-react";
import {
  NewNonInventoryPaymentModal,
  SettleWorkAdvanceModal,
  DisburseNonInventoryModal,
  ViewNonInventoryVoucherModal,
  AuditPaymentButton,
  ApprovePaymentButton,
  ProjectOption,
  BankAccountOption,
} from "./NonInventoryModals";
import { NON_INVENTORY_CATEGORIES } from "./constants";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";

export interface SerializedNonInventoryPayment {
  id: string;
  requestNo: string;
  requestDate: string;
  category: string;
  title: string;
  description: string;
  payeeType: string;
  payeeName: string;
  payeePhone?: string | null;
  payeeDepartment?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  projectCode?: string | null;
  department?: string | null;
  amount: number;
  vatAmount: number;
  whtAmount: number;
  netPayable: number;
  paymentMethod: string;
  bankName?: string | null;
  bankAccountNo?: string | null;
  chequeNo?: string | null;
  referenceNo?: string | null;
  status: string;
  approvalLevel: string;
  requestedBy: string;
  auditedBy?: string | null;
  auditedAt?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  disbursedBy?: string | null;
  disbursedAt?: string | null;
  isWorkAdvance: boolean;
  advanceSettledAmount: number;
  advanceBalance: number;
  settlementStatus: string;
  settlementDueDate?: string | null;
  glJournalPosted: boolean;
  glJournalRef?: string | null;
  settlements?: {
    id: string;
    settlementNo: string;
    settlementDate: string;
    spentAmount: number;
    returnedAmount: number;
    receiptNumbers?: string | null;
    expenseDetails: string;
    verifiedBy: string;
    status: string;
  }[];
}

export interface NonInventoryClientViewProps {
  initialPayments: SerializedNonInventoryPayment[];
  projects: ProjectOption[];
  bankAccounts: BankAccountOption[];
  initialCategory?: string;
}

export default function NonInventoryClientView({
  initialPayments,
  projects,
  bankAccounts,
  initialCategory,
}: NonInventoryClientViewProps) {
  const [activeTab, setActiveTab] = useState<
    "requests" | "advances" | "reports" | "approvalQueue"
  >("requests");

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(initialCategory || "ALL");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");

  // Filtered Payments
  const filteredPayments = useMemo(() => {
    return initialPayments.filter((p) => {
      const matchesSearch =
        searchQuery === "" ||
        p.requestNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.payeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.chequeNo && p.chequeNo.includes(searchQuery)) ||
        (p.referenceNo && p.referenceNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCat = categoryFilter === "ALL" || p.category === categoryFilter;
      const matchesMethod =
        paymentMethodFilter === "ALL" ||
        p.paymentMethod === paymentMethodFilter ||
        (paymentMethodFilter === "CHECK" && p.paymentMethod === "CHEQUE");
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
      const matchesProj = projectFilter === "ALL" || p.projectId === projectFilter;

      return matchesSearch && matchesCat && matchesMethod && matchesStatus && matchesProj;
    });
  }, [initialPayments, searchQuery, categoryFilter, paymentMethodFilter, statusFilter, projectFilter]);

  // Work advances only
  const workAdvances = useMemo(() => {
    return initialPayments.filter((p) => p.isWorkAdvance);
  }, [initialPayments]);

  // Executive KPI Aggregates
  const totalDisbursed = useMemo(() => {
    return initialPayments
      .filter((p) => p.status === "DISBURSED")
      .reduce((sum, p) => sum + p.netPayable, 0);
  }, [initialPayments]);

  const totalOutstandingAdvances = useMemo(() => {
    return workAdvances
      .filter((p) => p.status === "DISBURSED" && p.settlementStatus !== "FULLY_SETTLED")
      .reduce((sum, p) => sum + p.advanceBalance, 0);
  }, [workAdvances]);

  const pendingApprovalCount = useMemo(() => {
    return initialPayments.filter(
      (p) => p.status === "PENDING_AUDIT" || p.status === "PENDING_APPROVAL"
    ).length;
  }, [initialPayments]);

  // Payment method breakdowns
  const methodBreakdown = useMemo(() => {
    const disbursed = initialPayments.filter((p) => p.status === "DISBURSED");
    const cheque = disbursed
      .filter((p) => p.paymentMethod === "CHEQUE" || p.paymentMethod === "CHECK")
      .reduce((sum, p) => sum + p.netPayable, 0);
    const cash = disbursed
      .filter((p) => p.paymentMethod === "CASH")
      .reduce((sum, p) => sum + p.netPayable, 0);
    const transfer = disbursed
      .filter((p) => p.paymentMethod === "BANK_TRANSFER")
      .reduce((sum, p) => sum + p.netPayable, 0);
    return { cheque, cash, transfer };
  }, [initialPayments]);

  // Category breakdown for reporting
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, { count: number; total: number }> = {};
    for (const key of Object.keys(NON_INVENTORY_CATEGORIES)) {
      map[key] = { count: 0, total: 0 };
    }
    for (const p of initialPayments) {
      if (!map[p.category]) {
        map[p.category] = { count: 0, total: 0 };
      }
      map[p.category].count += 1;
      map[p.category].total += p.netPayable;
    }
    return map;
  }, [initialPayments]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header with Title and Global Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
              Finance &bull; Non-Inventory
            </span>
            <span className="text-gray-300 dark:text-slate-700">&bull;</span>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              Operational Advances, Per Diem, Utilities &amp; Site Cash Management
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <CreditCard className="w-7 h-7 text-blue-600" />
            Non-Inventory Payment Management
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-2xl">
            Centralized management for operational cash advances, travel allowances, fuel vouchers, utility payments, and project site disbursements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/finance/non-inventory/reports/of-028"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 rounded-xl font-bold text-xs transition"
          >
            <FileText className="w-4 h-4" />
            Official Dossier (OF-028)
          </Link>
          <Link
            href="/finance/non-inventory/reports/payment-voucher"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl font-semibold text-xs transition"
          >
            <Printer className="w-4 h-4" />
            Print Vouchers (NIP-01)
          </Link>
          <NewNonInventoryPaymentModal
            projects={projects}
            bankAccounts={bankAccounts}
            defaultCategory={initialCategory}
          />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Disbursed */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Disbursed
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-blue-600 dark:text-blue-400 font-mono">
            {(totalDisbursed / 1000).toFixed(1)} <span className="text-sm font-semibold text-gray-500 font-sans">k ETB</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 flex items-center justify-between">
            <span>Disbursed Vouchers:</span>
            <span className="font-bold text-gray-900 dark:text-white font-mono">
              {initialPayments.filter((p) => p.status === "DISBURSED").length} settled
            </span>
          </div>
        </div>

        {/* KPI 2: Outstanding Work Advances */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Outstanding Advances
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-amber-600 dark:text-amber-400 font-mono">
            {(totalOutstandingAdvances / 1000).toFixed(1)} <span className="text-sm font-semibold text-gray-500 font-sans">k ETB</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 flex items-center justify-between">
            <span>Pending Settlement:</span>
            <span className="font-bold text-amber-600 dark:text-amber-400 font-mono">
              {workAdvances.filter((p) => p.status === "DISBURSED" && p.settlementStatus !== "FULLY_SETTLED").length} active
            </span>
          </div>
        </div>

        {/* KPI 3: By Payment Instrument */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Disbursement Method
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900">
              <Landmark className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 space-y-1 text-[11px] font-mono">
            <div className="flex justify-between items-center text-amber-700 dark:text-amber-400">
              <span>Cheque:</span>
              <span className="font-bold">{(methodBreakdown.cheque / 1000).toFixed(1)}k ETB</span>
            </div>
            <div className="flex justify-between items-center text-blue-700 dark:text-blue-400">
              <span>Transfer:</span>
              <span className="font-bold">{(methodBreakdown.transfer / 1000).toFixed(1)}k ETB</span>
            </div>
            <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400">
              <span>Cash:</span>
              <span className="font-bold">{(methodBreakdown.cash / 1000).toFixed(1)}k ETB</span>
            </div>
          </div>
        </div>

        {/* KPI 4: Pending Approvals */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Approval Queue
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
            {pendingApprovalCount} <span className="text-sm font-semibold text-gray-500 font-sans">requests</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 flex items-center justify-between">
            <span>Multi-Level Authorization:</span>
            <span className="font-bold text-gray-900 dark:text-white">Active</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab("requests")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "requests"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Payment Requests ({filteredPayments.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("advances")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "advances"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Work Advance Controlling ({workAdvances.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "reports"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <PieChart className="w-4 h-4" />
            <span>Category &amp; Project Reports</span>
          </button>

          <button
            onClick={() => setActiveTab("approvalQueue")}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === "approvalQueue"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Approval &amp; Audit Queue ({pendingApprovalCount})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: ALL PAYMENT REQUESTS */}
      {activeTab === "requests" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search request no, payee, title, cheque or reference..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
            >
              <option value="ALL">All Categories</option>
              {Object.values(NON_INVENTORY_CATEGORIES).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.nameEn}
                </option>
              ))}
            </select>

            {/* Requirement 1: Selectable payment method filter */}
            <select
              value={paymentMethodFilter}
              onChange={(e) => setPaymentMethodFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white font-medium"
            >
              <option value="ALL">All Payment Methods</option>
              <option value="CHEQUE">Cheque Payment</option>
              <option value="CASH">Cash Payment</option>
              <option value="BANK_TRANSFER">Bank Transfer Payment</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING_AUDIT">Pending Audit</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="DISBURSED">Disbursed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} &bull; {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-3">Request No</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Payee / Beneficiary</th>
                    <th className="py-3 px-3">Payment Method</th>
                    <th className="py-3 px-3 text-right">Net Payable</th>
                    <th className="py-3 px-3 text-center">Approval Level</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-gray-400">
                        No non-inventory payment requests match the filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                        <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                          {p.requestNo}
                          {p.isWorkAdvance && (
                            <span className="block text-[9px] text-amber-600 font-bold uppercase">
                              [Work Advance]
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-400">
                          {formatDeterministicDate(p.requestDate)}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-gray-900 dark:text-white block">
                            {NON_INVENTORY_CATEGORIES[p.category as keyof typeof NON_INVENTORY_CATEGORIES]?.nameEn || p.category}
                          </span>
                          <span className="text-[10px] text-gray-400 truncate max-w-[160px] block">
                            {p.title}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-gray-900 dark:text-white block">
                            {p.payeeName}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            {p.department || p.payeeDepartment || "General"}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          {p.paymentMethod === "CHEQUE" || p.paymentMethod === "CHECK" ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                              Cheque Payment
                            </span>
                          ) : p.paymentMethod === "CASH" ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              Cash Payment
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                              Bank Transfer
                            </span>
                          )}
                          {p.chequeNo && (
                            <span className="block font-mono text-[9px] text-amber-600 dark:text-amber-400 mt-0.5 font-bold">
                              № {p.chequeNo}
                            </span>
                          )}
                          {p.referenceNo && (
                            <span className="block font-mono text-[9px] text-slate-500 dark:text-slate-400 mt-0.5 font-bold">
                              {p.paymentMethod === "CASH" ? "CPV: " : "FT: "}{p.referenceNo}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {p.netPayable.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                            {p.approvalLevel === "LEVEL_1" ? "L1 (Dept)" : p.approvalLevel === "LEVEL_2" ? "L2 (Audit)" : "L3 (GM)"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <ApprovalStatusBadge
                            entityType="NON_INVENTORY"
                            entityId={p.id}
                            entityTitle={p.requestNo}
                            currentStatus={p.status}
                            amount={Number(p.netPayable || p.amount)}
                          >
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                p.status === "DISBURSED" || p.status === "PAID"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                                  : p.status === "APPROVED"
                                  ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-400"
                                  : p.status === "PENDING_APPROVAL"
                                  ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-400"
                                  : p.status === "CANCELLED"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400"
                              }`}
                            >
                              {p.status === "DISBURSED" ? "Paid" : p.status}
                            </span>
                          </ApprovalStatusBadge>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <ViewNonInventoryVoucherModal payment={p} />
                            {p.status === "PENDING_AUDIT" && <AuditPaymentButton paymentId={p.id} />}
                            {p.status === "PENDING_APPROVAL" && <ApprovePaymentButton paymentId={p.id} />}
                            {p.status === "APPROVED" && <DisburseNonInventoryModal payment={p} />}
                            {p.isWorkAdvance && p.status === "DISBURSED" && p.settlementStatus !== "FULLY_SETTLED" && (
                              <SettleWorkAdvanceModal payment={p} />
                            )}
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

      {/* TAB 2: WORK ADVANCE CONTROLLING & SETTLEMENTS */}
      {activeTab === "advances" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex justify-between items-center">
            <div>
              <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                Work Advance Controlling, Settlements &amp; Recovery
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Mandatory tracking of operational cash advances disbursed to site staff, due dates, settlement receipts, and unspent cash refunds.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-3">Advance Ref</th>
                    <th className="py-3 px-3">Recipient Staff</th>
                    <th className="py-3 px-3">Project / Site</th>
                    <th className="py-3 px-3 text-right">Disbursed (ETB)</th>
                    <th className="py-3 px-3 text-right">Settled (ETB)</th>
                    <th className="py-3 px-3 text-right">Outstanding (ETB)</th>
                    <th className="py-3 px-3">Due Date</th>
                    <th className="py-3 px-3 text-center">Settlement Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {workAdvances.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-gray-400">
                        No work advances registered.
                      </td>
                    </tr>
                  ) : (
                    workAdvances.map((adv) => (
                      <tr key={adv.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                        <td className="py-3 px-3 font-mono font-bold text-amber-600 dark:text-amber-400">
                          {adv.requestNo}
                        </td>
                        <td className="py-3 px-3 font-bold text-gray-900 dark:text-white">
                          {adv.payeeName}
                          <span className="block text-[10px] text-gray-400 font-normal">{adv.department || "General"}</span>
                        </td>
                        <td className="py-3 px-3 text-gray-700 dark:text-gray-300">
                          {adv.projectName || "Central Headquarters"}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {adv.netPayable.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-emerald-600 font-bold">
                          {adv.advanceSettledAmount.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-extrabold text-amber-600">
                          {adv.advanceBalance.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-300">
                          {adv.settlementDueDate ? formatDeterministicDate(adv.settlementDueDate) : "—"}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              adv.settlementStatus === "FULLY_SETTLED"
                                ? "bg-emerald-100 text-emerald-800"
                                : adv.settlementStatus === "PARTIALLY_SETTLED"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {adv.settlementStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {adv.status === "DISBURSED" && adv.settlementStatus !== "FULLY_SETTLED" ? (
                              <SettleWorkAdvanceModal payment={adv} />
                            ) : adv.status === "APPROVED" ? (
                              <DisburseNonInventoryModal payment={adv} />
                            ) : (
                              <ViewNonInventoryVoucherModal payment={adv} />
                            )}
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

      {/* TAB 3: CATEGORY & PROJECT REPORTS */}
      {activeTab === "reports" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2 mb-2">
              <PieChart className="w-5 h-5 text-blue-600" />
              Non-Inventory Expenditure Analysis by Category &amp; Project
            </h3>
            <p className="text-xs text-gray-500 mb-6">
              Complete breakdown across the 9 statutory non-inventory expenditure classifications.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.values(NON_INVENTORY_CATEGORIES).map((cat) => {
                const data = categoryBreakdown[cat.code] || { count: 0, total: 0 };
                return (
                  <div
                    key={cat.code}
                    className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-gray-900 dark:text-white">{cat.nameEn}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                        {data.count} items
                      </span>
                    </div>
                    <span className="text-[11px] text-gray-500 block">{cat.nameAm}</span>
                    <div className="pt-2 border-t border-gray-200/60 dark:border-slate-700/60 flex justify-between items-center font-mono">
                      <span className="text-xs text-gray-400">Total Spend:</span>
                      <span className="text-sm font-extrabold text-blue-600 dark:text-blue-400">
                        {data.total.toLocaleString()} ETB
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: APPROVAL & AUDIT QUEUE */}
      {activeTab === "approvalQueue" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              Multi-Level Approval &amp; Internal Audit Queue
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Payments awaiting financial audit, department manager clearance, or executive general manager authorization based on monetary thresholds.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-3">Request No</th>
                    <th className="py-3 px-3">Title &amp; Category</th>
                    <th className="py-3 px-3">Payee</th>
                    <th className="py-3 px-3 text-right">Net Payable</th>
                    <th className="py-3 px-3 text-center">Required Level</th>
                    <th className="py-3 px-3 text-center">Current Status</th>
                    <th className="py-3 px-3 text-right">Approval Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {initialPayments.filter(
                    (p) => p.status === "PENDING_AUDIT" || p.status === "PENDING_APPROVAL"
                  ).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-gray-400">
                        No pending requests in the approval queue.
                      </td>
                    </tr>
                  ) : (
                    initialPayments
                      .filter((p) => p.status === "PENDING_AUDIT" || p.status === "PENDING_APPROVAL")
                      .map((p) => (
                        <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                          <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">
                            {p.requestNo}
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-bold text-gray-900 dark:text-white block">{p.title}</span>
                            <span className="text-[10px] text-gray-400">{p.category.replace("_", " ")}</span>
                          </td>
                          <td className="py-3 px-3 font-medium text-gray-800 dark:text-gray-200">
                            {p.payeeName}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {p.netPayable.toLocaleString()} ETB
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700">
                              {p.approvalLevel === "LEVEL_3" ? "Level 3 (GM > 250k)" : p.approvalLevel === "LEVEL_2" ? "Level 2 (Audit > 50k)" : "Level 1 (Dept)"}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <ApprovalStatusBadge
                              entityType="NON_INVENTORY"
                              entityId={p.id}
                              entityTitle={p.requestNo}
                              currentStatus={p.status}
                              amount={Number(p.netPayable || p.amount)}
                            >
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                {p.status}
                              </span>
                            </ApprovalStatusBadge>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {p.status === "PENDING_AUDIT" && <AuditPaymentButton paymentId={p.id} />}
                              {p.status === "PENDING_APPROVAL" && <ApprovePaymentButton paymentId={p.id} />}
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
    </div>
  );
}
