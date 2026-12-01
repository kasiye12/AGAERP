"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  CreditCard,
  DollarSign,
  Clock,
  Receipt,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  Printer,
  X,
  RotateCcw,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF028NipExcelXml,
  downloadStyledExcelFile,
  OF028NipItem,
} from "@/lib/styledExcelExport";

export interface SerializedWorkAdvanceSettlement {
  id: string;
  settlementNo: string;
  settlementDate: string;
  spentAmount: number;
  returnedAmount: number;
  receiptNumbers: string | null;
  expenseDetails: string;
  verifiedBy: string;
  status: string;
}

export interface SerializedNonInventoryDossier {
  id: string;
  requestNo: string;
  requestDate: string;
  requestDateEth: string | null;
  category: string;
  title: string;
  description: string;
  payeeType: string;
  payeeName: string;
  payeeDepartment: string;
  projectId: string | null;
  projectCode: string;
  projectName: string;
  amount: number;
  vatAmount: number;
  whtAmount: number;
  netPayable: number;
  paymentMethod: string;
  bankName: string | null;
  chequeNo: string | null;
  referenceNo: string;
  status: string;
  approvalLevel: string;
  requestedBy: string;
  auditedBy: string | null;
  approvedBy: string | null;
  disbursedBy: string | null;
  isWorkAdvance: boolean;
  advanceSettledAmount: number;
  advanceBalance: number;
  settlementStatus: string;
  settlementDueDate: string | null;
  glJournalPosted: boolean;
  glJournalRef: string;
  settlements: SerializedWorkAdvanceSettlement[];
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

interface OF028NipClientViewProps {
  payments: SerializedNonInventoryDossier[];
  projects: ProjectOption[];
}

export function OF028NipClientView({
  payments,
  projects,
}: OF028NipClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "register" | "advances" | "settlements" | "governance"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  const [inspectPayment, setInspectPayment] =
    useState<SerializedNonInventoryDossier | null>(null);
  const [printPayment, setPrintPayment] =
    useState<SerializedNonInventoryDossier | null>(null);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchProj =
        selectedProjectId === "ALL" || p.projectId === selectedProjectId;
      const matchCat =
        selectedCategory === "ALL" || p.category === selectedCategory;
      const matchStat =
        selectedStatus === "ALL" || p.status === selectedStatus;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.requestNo.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.payeeName.toLowerCase().includes(q) ||
        p.referenceNo.toLowerCase().includes(q) ||
        p.glJournalRef.toLowerCase().includes(q);
      return matchProj && matchCat && matchStat && matchSearch;
    });
  }, [
    payments,
    selectedProjectId,
    selectedCategory,
    selectedStatus,
    searchTerm,
  ]);

  const workAdvances = useMemo(
    () => filteredPayments.filter((p) => p.isWorkAdvance),
    [filteredPayments]
  );

  const allSettlements = useMemo(() => {
    return filteredPayments.flatMap((p) =>
      p.settlements.map((s) => ({
        requestNo: p.requestNo,
        payeeName: p.payeeName,
        ...s,
      }))
    );
  }, [filteredPayments]);

  const kpis = useMemo(() => {
    const totalDisbursed = filteredPayments
      .filter((p) => p.status === "DISBURSED")
      .reduce((sum, p) => sum + p.netPayable, 0);
    const outstandingAdvances = workAdvances
      .filter(
        (p) =>
          p.status === "DISBURSED" && p.settlementStatus !== "FULLY_SETTLED"
      )
      .reduce((sum, p) => sum + p.advanceBalance, 0);
    const totalTaxWithheld = filteredPayments.reduce(
      (sum, p) => sum + p.whtAmount,
      0
    );
    const settledCount = workAdvances.filter(
      (p) => p.settlementStatus === "FULLY_SETTLED"
    ).length;

    return {
      totalDisbursed,
      outstandingAdvances,
      totalTaxWithheld,
      settledCount,
      totalCount: filteredPayments.length,
    };
  }, [filteredPayments, workAdvances]);

  const handleExportExcel = () => {
    const items: OF028NipItem[] = filteredPayments.map((p) => ({
      requestNo: p.requestNo,
      requestDate: formatDeterministicDate(p.requestDate),
      category: p.category,
      title: p.title,
      payeeName: p.payeeName,
      projectName: `[${p.projectCode}] ${p.projectName}`,
      department: p.payeeDepartment,
      amount: p.amount,
      vatAmount: p.vatAmount,
      whtAmount: p.whtAmount,
      netPayable: p.netPayable,
      paymentMethod: p.paymentMethod,
      referenceNo: p.referenceNo,
      isWorkAdvance: p.isWorkAdvance,
      advanceSettledAmount: p.advanceSettledAmount,
      advanceBalance: p.advanceBalance,
      settlementStatus: p.settlementStatus,
      glJournalRef: p.glJournalRef,
      status: p.status,
    }));

    const selectedProjName =
      selectedProjectId === "ALL"
        ? "Enterprise Wide"
        : projects.find((pr) => pr.id === selectedProjectId)?.name ||
          "Selected Project";

    const xml = buildOF028NipExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Treasury & Non-Inventory Payables Desk",
        filterProject: selectedProjName,
        totalDisbursed: kpis.totalDisbursed,
        outstandingAdvances: kpis.outstandingAdvances,
        totalTaxWithheld: kpis.totalTaxWithheld,
        settledCount: kpis.settledCount,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm,
        companyNameEn: settings?.companyNameEn,
      }
    );

    downloadStyledExcelFile(
      xml,
      `OF-028_Non_Inventory_Payments_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "DISBURSED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" /> Disbursed
          </span>
        );
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <ShieldCheck className="w-3 h-3" /> Approved
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <Clock className="w-3 h-3" /> {status.replace(/_/g, " ")}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-blue-800/40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  href="/finance/non-inventory"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Non-Inventory Hub
                </Link>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  FORM OF/AGA/FIN/028 &bull; MODEL NIP-01
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                <CreditCard className="w-7 h-7 text-blue-400 shrink-0" />
                Non-Inventory Operational Payments &amp; Work Advance Settlement Dossier
              </h1>
              <p className="text-xs sm:text-sm text-blue-200/90 font-medium">
                የሥራ ማስኬጃ፣ የውሎ አበል እና የቅድመ-ክፍያ ማወራረጃ መዝገብ &bull; Ethiopian MoF Payment Control &amp; Tax Withholding Rules
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/30 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel (.xls)
              </button>
              <PrintButton />
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-blue-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Total Operational Disbursed
                </span>
                <DollarSign className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalDisbursed.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB across {kpis.totalCount} Vouchers
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-amber-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Outstanding Work Advances
                </span>
                <Clock className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-amber-400 font-mono">
                {kpis.outstandingAdvances.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB Unsettled Advances ({workAdvances.length} total)
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-rose-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  WHT Deducted (MoREV)
                </span>
                <Receipt className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalTaxWithheld.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; Statutory 2% / 3% Withholding Tax
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-emerald-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Advance Settlements Cleared
                </span>
                <RotateCcw className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {kpis.settledCount} / {workAdvances.length}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {allSettlements.length} Verified Settlement Receipts
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6 print:hidden">
        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search request #, title, payee, cheque/ref #, or GL ref..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            >
              <option value="ALL">All Categories</option>
              <option value="WORK_ADVANCE">Work Advance</option>
              <option value="PER_DIEM">Per Diem</option>
              <option value="TRAVEL_ACCOMMODATION">Travel &amp; Lodging</option>
              <option value="FUEL_LUBRICANT">Fuel &amp; Lubricant</option>
              <option value="TRANSPORTATION">Transportation</option>
              <option value="UTILITY">Utility Bills</option>
              <option value="OFFICE_ADMIN">Office Admin</option>
              <option value="MAINTENANCE_REPAIR">Maintenance / Repair</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING_AUDIT">Pending Audit</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="DISBURSED">Disbursed</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Master Payment Register ({filteredPayments.length})
          </button>
          <button
            onClick={() => setActiveTab("advances")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "advances"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Clock className="w-4 h-4" />
            2. Work Advance Accounts ({workAdvances.length})
          </button>
          <button
            onClick={() => setActiveTab("settlements")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "settlements"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            3. Verified Settlements ({allSettlements.length})
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "governance"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            4. 3-Level Thresholds &amp; 5-Tier Governance
          </button>
        </div>

        {/* TAB 1: MASTER REGISTER */}
        {activeTab === "register" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3.5 px-4">Request # &amp; Date</th>
                    <th className="py-3.5 px-4">Category &amp; Purpose</th>
                    <th className="py-3.5 px-4">Payee &amp; Project</th>
                    <th className="py-3.5 px-4 text-right">Net Payable (ETB)</th>
                    <th className="py-3.5 px-4">Method &amp; Ref</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredPayments.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold">{p.requestNo}</div>
                        <div className="text-[11px] text-slate-500">
                          {formatDeterministicDate(p.requestDate)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold">{p.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {p.category.replace(/_/g, " ")} &bull;{" "}
                          {p.approvalLevel}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold">{p.payeeName}</div>
                        <div className="text-[11px] text-slate-500">
                          [{p.projectCode}] {p.projectName}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold">
                        {p.netPayable.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        {p.paymentMethod} &bull; {p.referenceNo}
                      </td>
                      <td className="py-3.5 px-4">
                        {getStatusBadge(p.status)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setInspectPayment(p)}
                            title="Inspect Voucher"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setPrintPayment(p)}
                            title="Print Form OF/AGA/FIN/028"
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: WORK ADVANCES */}
        {activeTab === "advances" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-sans">
                    <th className="py-3 px-4">Request # &amp; Payee</th>
                    <th className="py-3 px-4 text-right">Issued (ETB)</th>
                    <th className="py-3 px-4 text-right">Settled (ETB)</th>
                    <th className="py-3 px-4 text-right">
                      Outstanding Balance
                    </th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4">Settlement Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {workAdvances.map((w) => (
                    <tr
                      key={w.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-sans">
                        <div className="font-mono font-bold">{w.requestNo}</div>
                        <div className="text-[11px] text-slate-500">
                          {w.payeeName} &bull; {w.title}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {w.netPayable.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right text-emerald-600">
                        {w.advanceSettledAmount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-amber-600">
                        {w.advanceBalance.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4">
                        {w.settlementDueDate
                          ? formatDeterministicDate(w.settlementDueDate)
                          : "—"}
                      </td>
                      <td className="py-3 px-4 font-sans font-bold">
                        {w.settlementStatus.replace(/_/g, " ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: SETTLEMENTS */}
        {activeTab === "settlements" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Settlement #</th>
                    <th className="py-3 px-4">Advance Ref &amp; Staff</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Spent (ETB)</th>
                    <th className="py-3 px-4 text-right">Returned Cash</th>
                    <th className="py-3 px-4">Receipts &amp; Verifier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allSettlements.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-slate-500"
                      >
                        No Work Advance Settlements recorded yet.
                      </td>
                    </tr>
                  ) : (
                    allSettlements.map((s) => (
                      <tr
                        key={s.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 px-4 font-mono font-bold">
                          {s.settlementNo}
                        </td>
                        <td className="py-3 px-4">
                          {s.requestNo} &bull; {s.payeeName}
                        </td>
                        <td className="py-3 px-4 font-mono">
                          {formatDeterministicDate(s.settlementDate)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold">
                          {s.spentAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-emerald-600">
                          {s.returnedAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4">
                          <div>{s.receiptNumbers || "Verified Receipts"}</div>
                          <div className="text-[11px] text-slate-500">
                            Verified by: {s.verifiedBy}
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

        {/* TAB 4: GOVERNANCE */}
        {activeTab === "governance" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-sm font-bold">
              3-Level Monetary Approval Matrix &amp; 5-Tier Financial Sign-Off Governance
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-bold text-blue-600">
                  LEVEL 1 (&le; 50,000 ETB)
                </div>
                <p className="text-slate-500 mt-1">
                  Per diem, petty travel &amp; local transport authorized by Department Head + Finance Manager.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-bold text-amber-600">
                  LEVEL 2 (50,001 – 250,000 ETB)
                </div>
                <p className="text-slate-500 mt-1">
                  Requires mandatory Internal Audit pre-check, CFO clearance &amp; Operations Director sign-off.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-bold text-rose-600">
                  LEVEL 3 (&gt; 250,000 ETB)
                </div>
                <p className="text-slate-500 mt-1">
                  Executive Managing Director / CEO sovereign authorization required prior to bank cheque issuance.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {inspectPayment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono font-bold text-blue-600">
                  OF/AGA/FIN/028 &bull; {inspectPayment.category}
                </span>
                <h3 className="text-lg font-black">
                  {inspectPayment.requestNo} — {inspectPayment.title}
                </h3>
              </div>
              <button
                onClick={() => setInspectPayment(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 font-mono">
                <div>
                  <div className="text-slate-500 font-sans">Gross Amount</div>
                  <div className="font-bold">
                    {inspectPayment.amount.toLocaleString()} ETB
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">Net Payable</div>
                  <div className="font-bold text-blue-600">
                    {inspectPayment.netPayable.toLocaleString()} ETB
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">Payee</div>
                  <div className="font-bold font-sans">
                    {inspectPayment.payeeName}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">GL Journal Ref</div>
                  <div className="font-bold">{inspectPayment.glJournalRef}</div>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setPrintPayment(inspectPayment);
                    setInspectPayment(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Official Payment Voucher
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL DUAL-LANGUAGE PRINT MODAL */}
      {printPayment && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-8 shadow-2xl print:shadow-none print:rounded-none print:max-w-none print:p-4">
            <div className="flex justify-end gap-2 mb-4 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Voucher
              </button>
              <button
                onClick={() => setPrintPayment(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="border-2 border-slate-900 p-4 space-y-4">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo size="md" />
                  <div>
                    <div className="text-base font-black">
                      {settings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                    </div>
                    <div className="text-sm font-bold text-slate-700 uppercase">
                      {settings?.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                    </div>
                  </div>
                </div>
                <div className="text-right text-[11px] font-mono">
                  <div className="font-bold">Form: OF/AGA/FIN/028</div>
                  <div>Model: MODEL NIP-01</div>
                  <div>No: {printPayment.requestNo}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-300">
                <h2 className="text-sm font-black uppercase">
                  NON-INVENTORY OPERATIONAL PAYMENT &amp; WORK ADVANCE VOUCHER
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  የሥራ ማስኬጃ፣ የውሎ አበል እና የቅድመ-ክፍያ ማወራረጃ ሰነድ
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-300 pb-3">
                <div>
                  <b>Payee / ተከፋይ:</b> {printPayment.payeeName} (
                  {printPayment.payeeDepartment})
                </div>
                <div>
                  <b>Project:</b> [{printPayment.projectCode}]{" "}
                  {printPayment.projectName}
                </div>
                <div>
                  <b>Category &amp; Level:</b> {printPayment.category} (
                  {printPayment.approvalLevel})
                </div>
                <div>
                  <b>Payment Method / Ref:</b> {printPayment.paymentMethod} /{" "}
                  {printPayment.referenceNo}
                </div>
              </div>

              <table className="w-full text-xs border-collapse font-mono">
                <tbody>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Gross Requested Amount / ጠቅላላ የተጠየቀ ገንዘብ
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {printPayment.amount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Plus: 15% VAT / ተጨማሪ እሴት ታክስ
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {printPayment.vatAmount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Less: Withholding Tax (WHT) / ተቀናሽ ግብር
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      (
                      {printPayment.whtAmount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                      ) ETB
                    </td>
                  </tr>
                  <tr className="bg-blue-50 font-bold">
                    <td className="border border-slate-400 p-2 font-sans">
                      NET PAYABLE AMOUNT / የተጣራ የሚከፈል ገንዘብ
                    </td>
                    <td className="border border-slate-400 p-2 text-right">
                      {printPayment.netPayable.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="grid grid-cols-5 gap-2 text-[10px]">
                {[
                  {
                    role: "1. Requested By",
                    am: "የጠየቀው",
                    name: printPayment.requestedBy,
                  },
                  {
                    role: "2. Audited By",
                    am: "ኦዲት",
                    name: printPayment.auditedBy || "Pre-Audit",
                  },
                  {
                    role: "3. Approved By",
                    am: "ያጸደቀው",
                    name: printPayment.approvedBy || "Finance / MD",
                  },
                  {
                    role: "4. Disbursed By",
                    am: "ገንዘብ ያዥ",
                    name: printPayment.disbursedBy || "Treasury",
                  },
                  {
                    role: "5. Payee Receipt",
                    am: "ተከፋይ ፊርማ",
                    name: printPayment.payeeName,
                  },
                ].map((sig, i) => (
                  <div key={i} className="border border-slate-400 p-2">
                    <div className="font-bold">{sig.role}</div>
                    <div className="text-slate-500">{sig.am}</div>
                    <div className="mt-1 font-semibold truncate">{sig.name}</div>
                    <div className="mt-5 border-t border-slate-400 pt-1 text-slate-500">
                      Sign / Date
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
