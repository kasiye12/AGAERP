"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Wallet,
  Receipt,
  RefreshCw,
  Scale,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Printer,
  Search,
  Filter,
  Download,
  Building2,
  DollarSign,
  ArrowUpRight,
  ShieldAlert,
  Clock,
  Check,
  FileSpreadsheet,
  Eye,
  Edit3,
  Trash2,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  NewPettyCashVoucherModal,
  RequestReplenishmentModal,
  DisburseReplenishmentModal,
  CashCountReconciliationModal,
  OfficialPettyCashPrintModal,
  ViewPettyCashVoucherModal,
  EditPettyCashVoucherModal,
  DeletePettyCashVoucherModal,
  DeleteReplenishmentModal,
  NewSiteImprestFloatModal,
  EditSiteImprestFloatModal,
  DeleteSiteImprestFloatModal,
  PETTY_CASH_CATEGORIES,
} from "./PettyCashModals";

export function PettyCashClientView({
  floats,
  vouchers,
  replenishments,
  projects,
}: {
  floats: any[];
  vouchers: any[];
  replenishments: any[];
  projects: any[];
}) {
  const [activeTab, setActiveTab] = useState<
    "vouchers" | "replenishments" | "vaults" | "floats"
  >("vouchers");

  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [floatFilter, setFloatFilter] = useState("ALL");

  // Modal states
  const [isNewVoucherOpen, setIsNewVoucherOpen] = useState(false);
  const [isReplenishOpen, setIsReplenishOpen] = useState(false);
  const [isDisburseOpen, setIsDisburseOpen] = useState(false);
  const [isReconcileOpen, setIsReconcileOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [isNewFloatOpen, setIsNewFloatOpen] = useState(false);

  // Selected records
  const [selectedFloatForReplenish, setSelectedFloatForReplenish] = useState<any>(
    floats[0] || null
  );
  const [selectedReplenishment, setSelectedReplenishment] = useState<any>(null);
  const [selectedVoucherForPrint, setSelectedVoucherForPrint] = useState<any>(null);
  const [selectedVoucherForView, setSelectedVoucherForView] = useState<any>(null);
  const [selectedVoucherForEdit, setSelectedVoucherForEdit] = useState<any>(null);
  const [selectedVoucherForDelete, setSelectedVoucherForDelete] = useState<any>(null);
  const [selectedReplenishmentForDelete, setSelectedReplenishmentForDelete] = useState<any>(null);
  const [selectedFloatForEdit, setSelectedFloatForEdit] = useState<any>(null);
  const [selectedFloatForDelete, setSelectedFloatForDelete] = useState<any>(null);

  // Aggregate Metrics
  const totalCeilings = floats.reduce(
    (acc, f) => acc + Number(f.authorizedCeiling),
    0
  );
  const totalVaultCash = floats.reduce(
    (acc, f) => acc + Number(f.currentCashBalance),
    0
  );
  const totalUnreplenished = floats.reduce(
    (acc, f) => acc + Number(f.unreplenishedVouchersTotal),
    0
  );
  const lowFloatCount = floats.filter(
    (f) => Number(f.currentCashBalance) <= Number(f.lowFloatThreshold)
  ).length;

  // Filtered Vouchers
  const filteredVouchers = vouchers.filter((v) => {
    const matchesSearch =
      v.voucherNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.payeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = categoryFilter === "ALL" || v.category === categoryFilter;
    const matchesFloat = floatFilter === "ALL" || v.imprestFloatId === floatFilter;
    return matchesSearch && matchesCat && matchesFloat;
  });

  // Export CSV
  function exportCSV() {
    const headers = [
      "Voucher No",
      "Date",
      "Float Code",
      "Payee",
      "Category",
      "Description",
      "Amount (ETB)",
      "Receipt Ref",
      "Paid By",
      "Status",
    ];
    const rows = filteredVouchers.map((v) => [
      v.voucherNo,
      formatDeterministicDate(v.voucherDate),
      v.imprestFloat?.floatCode,
      `"${v.payeeName}"`,
      v.category,
      `"${v.description.replace(/"/g, '""')}"`,
      v.amount,
      v.receiptRef || "N/A",
      v.paidBy,
      v.status,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_Petty_Cash_Vouchers_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* 1. EXECUTIVE COMMAND BANNER */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-slate-800 text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-slate-700/60 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-700/80">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Form OF-042 / OF-043 Standard
              </span>
              <span className="text-xs text-slate-400">
                Site Cash Float & Imprest Administration
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Site Imprest & Petty Cash Float Management
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              የሳይት ጥቃቅን ወጪዎች እና የጥሬ ገንዘብ ይዞታ ቁጥጥር — Emergency site cash vouchers (Form OF-042), replenishment bundling (Form OF-043), surprise vault cash counts, and Head Office PV-01 disbursement integration.
            </p>
          </div>

          {/* Quick Action Dispatcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/finance/petty-cash/reports/of-020"
              className="px-3.5 py-2.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl shadow-lg transition flex items-center gap-1.5"
              title="Official Form OF/AGA/FIN/020 - Site Imprest Petty Cash Dossier"
            >
              <FileSpreadsheet className="w-4 h-4 text-slate-950" />
              OF-020 Imprest Dossier
            </Link>
            <button
              onClick={() => setIsNewVoucherOpen(true)}
              className="px-4 py-2.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-xl shadow transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Issue Voucher (OF-042)
            </button>
            <button
              onClick={() => {
                setSelectedFloatForReplenish(floats[0]);
                setIsReplenishOpen(true);
              }}
              className="px-4 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow transition flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Request Replenishment (OF-043)
            </button>
            <button
              onClick={() => setIsReconcileOpen(true)}
              className="px-3.5 py-2.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-xl transition flex items-center gap-2"
            >
              <Scale className="w-4 h-4 text-purple-400" />
              Surprise Cash Count
            </button>
          </div>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
              <span>Authorized Ceilings</span>
              <Building2 className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-white">
              {totalCeilings.toLocaleString()} <span className="text-xs font-sans text-slate-400">ETB</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Across {floats.length} Active Construction Sites
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
              <span>Physical Cash in Vaults</span>
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-emerald-400">
              {totalVaultCash.toLocaleString()} <span className="text-xs font-sans text-slate-400">ETB</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {((totalVaultCash / (totalCeilings || 1)) * 100).toFixed(1)}% Liquidity Available
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
              <span>Unreplenished Vouchers</span>
              <Receipt className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-amber-400">
              {totalUnreplenished.toLocaleString()} <span className="text-xs font-sans text-slate-400">ETB</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Settled Vouchers Awaiting HO Refund
            </p>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
              <span>Low Float Alarms</span>
              <AlertTriangle className="w-4 h-4 text-red-400" />
            </div>
            <div className="text-xl sm:text-2xl font-mono font-black text-red-400">
              {lowFloatCount} <span className="text-xs font-sans text-slate-400">Site(s)</span>
            </div>
            <p className="text-[11px] text-red-300 mt-1">
              {lowFloatCount > 0 ? "Safe balance below threshold" : "All sites adequately funded"}
            </p>
          </div>
        </div>
      </div>

      {/* 2. LIVE SITE FLOAT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {floats.map((fl) => {
          const cash = Number(fl.currentCashBalance);
          const ceiling = Number(fl.authorizedCeiling);
          const unreplenished = Number(fl.unreplenishedVouchersTotal);
          const threshold = Number(fl.lowFloatThreshold);
          const pct = Math.min(100, Math.max(0, (cash / ceiling) * 100));
          const isLow = cash <= threshold;

          const siteUnsettled = vouchers.filter(
            (v) => v.imprestFloatId === fl.id && v.status === "SETTLED"
          );

          return (
            <div
              key={fl.id}
              className={`p-5 rounded-2xl border transition shadow-sm bg-white space-y-4 ${
                isLow ? "border-red-300 ring-2 ring-red-100" : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-slate-900 text-sm">
                      {fl.floatCode}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isLow
                          ? "bg-red-100 text-red-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {isLow ? "LOW FLOAT ALARM" : "HEALTHY FLOAT"}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm mt-0.5">
                    {fl.project?.name || "Site"}
                  </h3>
                  <p className="text-xs text-slate-500">{fl.location}</p>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-500 block">Authorized Ceiling</span>
                  <span className="font-mono font-bold text-slate-800 text-sm">
                    {ceiling.toLocaleString()} ETB
                  </span>
                </div>
              </div>

              {/* Balance Gauge Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 font-medium">Physical Cash in Safe:</span>
                  <span className={`font-mono font-black ${isLow ? "text-red-600" : "text-emerald-700"}`}>
                    {cash.toLocaleString()} ETB ({pct.toFixed(0)}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full transition-all duration-500 ${
                      isLow ? "bg-red-500" : "bg-emerald-500"
                    }`}
                  />
                  <div
                    style={{ width: `${100 - pct}%` }}
                    className="h-full bg-amber-400 opacity-60"
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Threshold: {threshold.toLocaleString()} ETB</span>
                  <span>Unreplenished Spent: {unreplenished.toLocaleString()} ETB</span>
                </div>
              </div>

              {/* Custodian Info & Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                    Custodian / Safe Keyholder
                  </span>
                  <span className="font-semibold text-slate-800">{fl.custodianName}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedFloatForReplenish(fl);
                      setIsReplenishOpen(true);
                    }}
                    disabled={siteUnsettled.length === 0}
                    className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg font-bold text-[11px] flex items-center gap-1 transition"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Replenish ({siteUnsettled.length})
                  </button>
                  <button
                    onClick={() => {
                      setSelectedFloatForReplenish(fl);
                      setIsNewVoucherOpen(true);
                    }}
                    className="px-3 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 rounded-lg font-bold text-[11px] flex items-center gap-1 transition"
                  >
                    <Plus className="w-3 h-3" />
                    Issue PCV
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. OPERATIONAL DESKS TABS */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Tab Headers */}
        <div className="border-b border-slate-200 bg-slate-50/50 p-2 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab("vouchers")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "vouchers"
                ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Receipt className="w-4 h-4 text-amber-600" />
            Active Vouchers Register (OF-042)
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700">
              {vouchers.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("replenishments")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "replenishments"
                ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <RefreshCw className="w-4 h-4 text-blue-600" />
            Imprest Replenishment Desk (OF-043 & PV-01)
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700">
              {replenishments.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("vaults")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "vaults"
                ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Scale className="w-4 h-4 text-purple-600" />
            Vault Audits & Surprise Counts
          </button>

          <button
            onClick={() => setActiveTab("floats")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "floats"
                ? "bg-white text-slate-900 shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Building2 className="w-4 h-4 text-slate-600" />
            Site Floats Directory & Ceilings
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700">
              {floats.length}
            </span>
          </button>
        </div>

        {/* TAB 1: VOUCHERS REGISTER */}
        {activeTab === "vouchers" && (
          <div className="p-6 space-y-4">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search voucher, payee, item..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500 font-medium"
                >
                  <option value="ALL">All Expense Categories</option>
                  {Object.entries(PETTY_CASH_CATEGORIES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>

                <select
                  value={floatFilter}
                  onChange={(e) => setFloatFilter(e.target.value)}
                  className="text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500 font-medium"
                >
                  <option value="ALL">All Site Floats</option>
                  {floats.map((fl) => (
                    <option key={fl.id} value={fl.id}>
                      {fl.floatCode}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={exportCSV}
                  className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Vouchers Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                  <tr>
                    <th className="p-3">Voucher Ref</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Site / Float</th>
                    <th className="p-3">Payee / Beneficiary</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Description</th>
                    <th className="p-3 text-right">Amount (ETB)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredVouchers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400 italic">
                        No petty cash vouchers match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    filteredVouchers.map((v) => {
                      const cat =
                        PETTY_CASH_CATEGORIES[v.category] || PETTY_CASH_CATEGORIES.OTHER;
                      return (
                        <tr key={v.id} className="hover:bg-slate-50/80 transition">
                          <td className="p-3 font-mono font-bold text-slate-900">
                            {v.voucherNo}
                          </td>
                          <td className="p-3 text-slate-500 whitespace-nowrap">
                            {formatDeterministicDate(v.voucherDate)}
                          </td>
                          <td className="p-3 font-medium text-slate-800">
                            {v.imprestFloat?.floatCode}
                          </td>
                          <td className="p-3 font-semibold text-slate-900">
                            {v.payeeName}
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cat.color}`}
                            >
                              {cat.label}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600 max-w-xs truncate">
                            {v.description}
                          </td>
                          <td className="p-3 text-right font-mono font-black text-slate-900 whitespace-nowrap">
                            {Number(v.amount).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}{" "}
                            ETB
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                v.status === "SETTLED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : v.status === "INCLUDED_IN_REPLENISHMENT"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {v.status === "INCLUDED_IN_REPLENISHMENT"
                                ? "IN REPLENISHMENT"
                                : v.status}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => setSelectedVoucherForView(v)}
                                className="p-1 text-slate-500 hover:text-cyan-600 hover:bg-slate-100 rounded-lg transition"
                                title="View Voucher Dossier"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedVoucherForPrint(v);
                                  setIsPrintOpen(true);
                                }}
                                className="px-2 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1 transition"
                                title="Print Form OF-042"
                              >
                                <Printer className="w-3 h-3 text-amber-600" />
                                OF-042
                              </button>
                              {v.status !== "INCLUDED_IN_REPLENISHMENT" && (
                                <button
                                  onClick={() => setSelectedVoucherForEdit(v)}
                                  className="p-1 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                                  title="Edit Voucher"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {v.status !== "INCLUDED_IN_REPLENISHMENT" && (
                                <button
                                  onClick={() => setSelectedVoucherForDelete(v)}
                                  className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                  title="Delete Voucher"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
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

        {/* TAB 2: REPLENISHMENTS DESK */}
        {activeTab === "replenishments" && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Imprest Replenishment Requests (Form OF-043)
                </h3>
                <p className="text-xs text-slate-500">
                  Site cashier reimbursement batches pending Head Office GM/Finance review and Payment Voucher (PV-01) settlement.
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedFloatForReplenish(floats[0]);
                  setIsReplenishOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                New Replenishment Request
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                  <tr>
                    <th className="p-3">Replenishment Ref</th>
                    <th className="p-3">Date Requested</th>
                    <th className="p-3">Site Float</th>
                    <th className="p-3">Requested By</th>
                    <th className="p-3 text-center">Vouchers Count</th>
                    <th className="p-3 text-right">Amount (ETB)</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3">Linked PV-01</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {replenishments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400 italic">
                        No replenishment requests currently registered.
                      </td>
                    </tr>
                  ) : (
                    replenishments.map((rep) => (
                      <tr key={rep.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 font-mono font-bold text-slate-900">
                          {rep.replenishmentNo}
                        </td>
                        <td className="p-3 text-slate-500">
                          {formatDeterministicDate(rep.requestDate)}
                        </td>
                        <td className="p-3 font-semibold text-slate-800">
                          {rep.imprestFloat?.floatCode}
                        </td>
                        <td className="p-3 text-slate-700">{rep.requestedBy}</td>
                        <td className="p-3 text-center font-mono font-bold text-slate-900">
                          {rep.vouchersCount}
                        </td>
                        <td className="p-3 text-right font-mono font-black text-amber-900 whitespace-nowrap">
                          {Number(rep.amountRequested).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}{" "}
                          ETB
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              rep.status === "DISBURSED"
                                ? "bg-emerald-100 text-emerald-800"
                                : rep.status === "HO_VERIFIED"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {rep.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-slate-600">
                          {rep.linkedPaymentVoucherNo ? (
                            <span className="font-bold text-emerald-700">
                              {rep.linkedPaymentVoucherNo}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">None</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {rep.status !== "DISBURSED" ? (
                              <button
                                onClick={() => {
                                  setSelectedReplenishment(rep);
                                  setIsDisburseOpen(true);
                                }}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] shadow transition"
                              >
                                Approve & Disburse
                              </button>
                            ) : (
                              <span className="text-[11px] text-emerald-700 font-semibold flex items-center justify-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Disbursed
                              </span>
                            )}
                            {rep.status === "REQUESTED" && (
                              <button
                                onClick={() => setSelectedReplenishmentForDelete(rep)}
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="Cancel & Delete Replenishment Batch"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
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
        )}

        {/* TAB 3: VAULT RECONCILIATIONS & AUDITS */}
        {activeTab === "vaults" && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Surprise Vault Cash Count & Internal Audit Desk
                </h3>
                <p className="text-xs text-slate-500">
                  Standard Operating Procedure: Surprise verification of physical Ethiopian Birr banknotes against site cashbook ledger balances.
                </p>
              </div>
              <button
                onClick={() => setIsReconcileOpen(true)}
                className="px-3.5 py-2 text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white rounded-xl shadow flex items-center gap-1.5 transition"
              >
                <Scale className="w-3.5 h-3.5" />
                Conduct Surprise Audit
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {floats.map((fl) => (
                <div
                  key={fl.id}
                  className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-slate-900 block">
                        {fl.floatCode}
                      </span>
                      <span className="text-slate-500">{fl.location}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
                      Audit Status: Active
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 bg-white p-3 rounded-lg border border-slate-200">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                        Last Audit Date
                      </span>
                      <span className="font-bold text-slate-800">
                        {fl.lastAuditDate ? formatDeterministicDate(fl.lastAuditDate) : "Pending"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-semibold">
                        Last Replenishment
                      </span>
                      <span className="font-bold text-slate-800">
                        {fl.lastReplenishedDate
                          ? formatDeterministicDate(fl.lastReplenishedDate)
                          : "Initial Grant"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-600">Current Ledger Safe Balance:</span>
                    <span className="font-mono font-black text-slate-900 text-sm">
                      {Number(fl.currentCashBalance).toLocaleString()} ETB
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: FLOATS DIRECTORY */}
        {activeTab === "floats" && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Site Imprest Floats Master Directory
                </h3>
                <p className="text-xs text-slate-500">
                  Authorized project ceilings, bank accounts, and assigned site cashiers.
                </p>
              </div>
              <button
                onClick={() => setIsNewFloatOpen(true)}
                className="px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                New Site Imprest Float
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                  <tr>
                    <th className="p-3">Float Code</th>
                    <th className="p-3">Project Site</th>
                    <th className="p-3">Custodian</th>
                    <th className="p-3">Contact</th>
                    <th className="p-3">Safe Location</th>
                    <th className="p-3 text-right">Ceiling (ETB)</th>
                    <th className="p-3 text-right">Cash in Safe (ETB)</th>
                    <th className="p-3 text-right">Threshold (ETB)</th>
                    <th className="p-3">Bank Account Ref</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {floats.map((fl) => (
                    <tr key={fl.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3 font-mono font-bold text-slate-900">
                        {fl.floatCode}
                      </td>
                      <td className="p-3 font-semibold text-slate-900">
                        {fl.project?.name || "Project"}
                      </td>
                      <td className="p-3 text-slate-800">{fl.custodianName}</td>
                      <td className="p-3 font-mono text-slate-500">
                        {fl.custodianPhone || "N/A"}
                      </td>
                      <td className="p-3 text-slate-600">{fl.location}</td>
                      <td className="p-3 text-right font-mono font-bold text-slate-900">
                        {Number(fl.authorizedCeiling).toLocaleString()}
                      </td>
                      <td className="p-3 text-right font-mono font-black text-amber-700">
                        {Number(fl.currentCashBalance).toLocaleString()}
                      </td>
                      <td className="p-3 text-right font-mono text-slate-500">
                        {Number(fl.lowFloatThreshold).toLocaleString()}
                      </td>
                      <td className="p-3 text-slate-600 text-[11px]">
                        {fl.bankAccountRef || "N/A"}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedFloatForEdit(fl)}
                            className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            title="Edit Float Account"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setSelectedFloatForDelete(fl)}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Delete Float Account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
      </div>

      {/* MODALS */}
      <NewPettyCashVoucherModal
        isOpen={isNewVoucherOpen}
        onClose={() => setIsNewVoucherOpen(false)}
        floats={floats}
      />

      <RequestReplenishmentModal
        isOpen={isReplenishOpen}
        onClose={() => setIsReplenishOpen(false)}
        float={selectedFloatForReplenish}
        unsettledVouchers={vouchers.filter(
          (v) =>
            v.imprestFloatId === selectedFloatForReplenish?.id &&
            v.status === "SETTLED"
        )}
      />

      <DisburseReplenishmentModal
        isOpen={isDisburseOpen}
        onClose={() => setIsDisburseOpen(false)}
        replenishment={selectedReplenishment}
      />

      <CashCountReconciliationModal
        isOpen={isReconcileOpen}
        onClose={() => setIsReconcileOpen(false)}
        floats={floats}
      />

      <OfficialPettyCashPrintModal
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        voucher={selectedVoucherForPrint}
      />

      <ViewPettyCashVoucherModal
        isOpen={!!selectedVoucherForView}
        onClose={() => setSelectedVoucherForView(null)}
        voucher={selectedVoucherForView}
        onPrint={() => {
          setSelectedVoucherForPrint(selectedVoucherForView);
          setIsPrintOpen(true);
        }}
        onEdit={() => {
          setSelectedVoucherForEdit(selectedVoucherForView);
        }}
      />

      <EditPettyCashVoucherModal
        isOpen={!!selectedVoucherForEdit}
        onClose={() => setSelectedVoucherForEdit(null)}
        voucher={selectedVoucherForEdit}
      />

      <DeletePettyCashVoucherModal
        isOpen={!!selectedVoucherForDelete}
        onClose={() => setSelectedVoucherForDelete(null)}
        voucher={selectedVoucherForDelete}
      />

      <DeleteReplenishmentModal
        isOpen={!!selectedReplenishmentForDelete}
        onClose={() => setSelectedReplenishmentForDelete(null)}
        replenishment={selectedReplenishmentForDelete}
      />

      <NewSiteImprestFloatModal
        isOpen={isNewFloatOpen}
        onClose={() => setIsNewFloatOpen(false)}
        projects={projects}
      />

      <EditSiteImprestFloatModal
        isOpen={!!selectedFloatForEdit}
        onClose={() => setSelectedFloatForEdit(null)}
        float={selectedFloatForEdit}
      />

      <DeleteSiteImprestFloatModal
        isOpen={!!selectedFloatForDelete}
        onClose={() => setSelectedFloatForDelete(null)}
        float={selectedFloatForDelete}
      />
    </div>
  );
}
