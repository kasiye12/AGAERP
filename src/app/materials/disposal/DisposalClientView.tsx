"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Package,
  DollarSign,
  ShieldCheck,
  Building2,
  Clock,
  Printer,
  Plus,
  Search,
  Filter,
  Download,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Trash2,
  Gavel,
  Truck,
  Wrench,
  FileText,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  OfficialDisposalPrintModal,
  NewDisposalModal,
  UpdateDisposalStatusModal,
  ViewDisposalModal,
  EditDisposalModal,
  DeleteDisposalButton,
  StoreOption,
  ProjectOption,
} from "./DisposalModals";

export function DisposalClientView({
  records,
  stores,
  projects,
}: {
  records: any[];
  stores: StoreOption[];
  projects: ProjectOption[];
}) {
  const [activeTab, setActiveTab] = useState<"all" | "auction" | "survey" | "transfer">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecordForPrint, setSelectedRecordForPrint] = useState<any | null>(null);
  const [selectedRecordForStatus, setSelectedRecordForStatus] = useState<any | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  // Compute KPI summaries
  const totalBookValue = records.reduce((acc, r) => acc + Number(r.bookValue || 0), 0);
  const totalRealized = records.reduce((acc, r) => acc + Number(r.realizedSalePrice || 0), 0);
  const totalNetGainLoss = records.reduce((acc, r) => acc + Number(r.netDisposalProfitLoss || 0), 0);
  const auctionedCount = records.filter((r) => r.disposalMethod === "PUBLIC_AUCTION_SALE").length;

  // Search filtering
  const filteredRecords = records.filter((r) => {
    const q = searchQuery.toLowerCase();
    const matchQuery =
      r.disposalNo.toLowerCase().includes(q) ||
      r.itemName.toLowerCase().includes(q) ||
      r.itemCategory.toLowerCase().includes(q) ||
      (r.buyerName || "").toLowerCase().includes(q) ||
      r.conditionReason.toLowerCase().includes(q);

    if (!matchQuery) return false;

    if (activeTab === "auction") return r.disposalMethod === "PUBLIC_AUCTION_SALE";
    if (activeTab === "transfer") return r.disposalMethod === "PROJECT_TRANSFER";
    if (activeTab === "survey") return r.boardApprovalStatus !== "EXECUTED_ARCHIVED";

    return true;
  });

  const exportCsv = () => {
    const headers = [
      "Disposal No",
      "Item Category",
      "Item Name",
      "Quantity",
      "UOM",
      "Net Book Value (ETB)",
      "Reserve Price (ETB)",
      "Realized Sale (ETB)",
      "Net Gain/Loss (ETB)",
      "Disposal Method",
      "Condition Reason",
      "Disposal Date",
      "Status",
      "Buyer Name",
    ];

    const rows = filteredRecords.map((r) => [
      r.disposalNo,
      r.itemCategory,
      `"${r.itemName.replace(/"/g, '""')}"`,
      r.quantity,
      r.uom,
      r.bookValue,
      r.reservePrice,
      r.realizedSalePrice,
      r.netDisposalProfitLoss,
      r.disposalMethod,
      r.conditionReason,
      formatDeterministicDate(r.disposalDate),
      r.boardApprovalStatus,
      `"${(r.buyerName || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_Material_Disposals_MD01_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Surveyed Assets
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              {records.length} Lots
            </p>
            <span className="text-[11px] text-slate-400">Consumables & Plant</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Condemned Book Value
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(totalBookValue / 1000).toFixed(1)}k
            </p>
            <span className="text-[11px] text-slate-400">Net Balance Written Off</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <Gavel className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Auction Realization
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(totalRealized / 1000).toFixed(1)}k
            </p>
            <span className="text-[11px] text-slate-400">{auctionedCount} Public Auctions</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
            {totalNetGainLoss >= 0 ? (
              <TrendingUp className="w-6 h-6 text-emerald-600" />
            ) : (
              <TrendingDown className="w-6 h-6 text-rose-600" />
            )}
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Net Gain / Loss on Sale
            </span>
            <p
              className={`text-xl font-black ${
                totalNetGainLoss >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              ETB {(totalNetGainLoss / 1000).toFixed(1)}k
            </p>
            <span className="text-[11px] text-slate-400">IFRS Asset De-recognition</span>
          </div>
        </div>
      </div>

      {/* Action Controls & Navigation Tabs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        {/* Desk Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "all"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            All Condemnations ({records.length})
          </button>
          <button
            onClick={() => setActiveTab("auction")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "auction"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Public Auctions (MM-MD-007) ({auctionedCount})
          </button>
          <button
            onClick={() => setActiveTab("survey")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "survey"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Active Board Surveys (MM-MD-003)
          </button>
          <button
            onClick={() => setActiveTab("transfer")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "transfer"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Transfers & Scrapping (MM-MD-012)
          </button>
        </div>

        {/* Search & Intake Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search items, plates, buyers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 pl-8 pr-3 py-2 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <Link
            href="/materials/disposal/reports/of-035"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/30 hover:bg-amber-100 text-amber-800 dark:text-amber-300 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Official Dossier (OF-035)
          </Link>

          <button
            onClick={exportCsv}
            title="Export CSV"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Condemnation Survey (MD-01)
          </button>
        </div>
      </div>

      {/* Main Table Desk */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-bold">
                <th className="p-3.5">Disposal No</th>
                <th className="p-3.5">Category (MM-MD-002)</th>
                <th className="p-3.5">Item Description & Findings</th>
                <th className="p-3.5 text-right">Quantity</th>
                <th className="p-3.5 text-right">Book Value (ETB)</th>
                <th className="p-3.5 text-right">Realized (ETB)</th>
                <th className="p-3.5">Disposal Method</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
              {filteredRecords.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="p-3.5 font-mono font-bold text-amber-700 dark:text-amber-400">
                    {r.disposalNo}
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {r.itemCategory.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {r.itemName}
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-1 max-w-sm">
                      {r.conditionReason.replace(/_/g, " ")} • {r.committeeRecommendation}
                    </div>
                  </td>
                  <td className="p-3.5 text-right font-mono font-bold">
                    {Number(r.quantity)} {r.uom}
                  </td>
                  <td className="p-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                    {Number(r.bookValue).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-3.5 text-right font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    {Number(r.realizedSalePrice || 0) > 0
                      ? Number(r.realizedSalePrice).toLocaleString(undefined, { minimumFractionDigits: 2 })
                      : "-"}
                  </td>
                  <td className="p-3.5">
                    <span className="text-slate-700 dark:text-slate-300 font-semibold text-[11px]">
                      {r.disposalMethod.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.boardApprovalStatus === "EXECUTED_ARCHIVED"
                          ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          : r.boardApprovalStatus === "DIRECTOR_APPROVED"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {r.boardApprovalStatus}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <ViewDisposalModal record={r} />
                      <button
                        onClick={() => setSelectedRecordForPrint(r)}
                        title="Print Official Form MD-01 Certificate"
                        className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300 transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setSelectedRecordForStatus(r)}
                        title="Review Board Approval Status"
                        className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                      <EditDisposalModal record={r} />
                      <DeleteDisposalButton
                        disposalId={r.id}
                        disposalNo={r.disposalNo}
                        itemName={r.itemName}
                        status={r.boardApprovalStatus}
                        isStockDeducted={r.stockBalanceDeducted}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Modals */}
      {selectedRecordForPrint && (
        <OfficialDisposalPrintModal
          record={selectedRecordForPrint}
          onClose={() => setSelectedRecordForPrint(null)}
        />
      )}

      {showNewModal && (
        <NewDisposalModal
          stores={stores}
          projects={projects}
          onClose={() => setShowNewModal(false)}
        />
      )}

      {selectedRecordForStatus && (
        <UpdateDisposalStatusModal
          record={selectedRecordForStatus}
          onClose={() => setSelectedRecordForStatus(null)}
        />
      )}
    </div>
  );
}
