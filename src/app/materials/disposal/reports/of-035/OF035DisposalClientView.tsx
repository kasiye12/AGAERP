"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Trash2,
  Gavel,
  DollarSign,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  Printer,
  X,
  Scale,
  Package,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF035DisposalExcelXml,
  downloadStyledExcelFile,
  OF035DisposalItem,
} from "@/lib/styledExcelExport";

export interface SerializedDisposalRecord {
  id: string;
  disposalNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  itemCategory: string;
  itemName: string;
  serialOrPlateNo: string | null;
  storeId: string | null;
  storeName: string;
  storeLocation: string | null;
  projectId: string | null;
  projectCode: string;
  projectName: string;
  quantity: number;
  uom: string;
  acquisitionCost: number;
  bookValue: number;
  conditionReason: string;
  disposalMethod: string;
  committeeRecommendation: string;
  committeeChairperson: string;
  technicalInspector: string;
  financeRepresentative: string;
  internalAuditWitness: string;
  boardApprovalStatus: string;
  reservePrice: number | null;
  realizedSalePrice: number | null;
  buyerName: string | null;
  buyerTin: string | null;
  netDisposalProfitLoss: number | null;
  stockBalanceDeducted: boolean;
  disposalDate: string;
  executedDate: string | null;
  securityHash: string | null;
  securityLevel: string;
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

interface OF035DisposalClientViewProps {
  records: SerializedDisposalRecord[];
  projects: ProjectOption[];
}

export function OF035DisposalClientView({
  records,
  projects,
}: OF035DisposalClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "register" | "survey" | "auction" | "governance"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  const [inspectRecord, setInspectRecord] =
    useState<SerializedDisposalRecord | null>(null);
  const [printRecord, setPrintRecord] =
    useState<SerializedDisposalRecord | null>(null);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchProj =
        selectedProjectId === "ALL" || r.projectId === selectedProjectId;
      const matchCat =
        selectedCategory === "ALL" || r.itemCategory === selectedCategory;
      const matchStat =
        selectedStatus === "ALL" || r.boardApprovalStatus === selectedStatus;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        r.disposalNo.toLowerCase().includes(q) ||
        r.itemName.toLowerCase().includes(q) ||
        (r.serialOrPlateNo && r.serialOrPlateNo.toLowerCase().includes(q)) ||
        (r.buyerName && r.buyerName.toLowerCase().includes(q)) ||
        r.projectName.toLowerCase().includes(q) ||
        r.storeName.toLowerCase().includes(q);
      return matchProj && matchCat && matchStat && matchSearch;
    });
  }, [
    records,
    selectedProjectId,
    selectedCategory,
    selectedStatus,
    searchTerm,
  ]);

  const kpis = useMemo(() => {
    const totalBookValue = filteredRecords.reduce(
      (sum, r) => sum + r.bookValue,
      0
    );
    const totalRealizedSale = filteredRecords.reduce(
      (sum, r) => sum + (r.realizedSalePrice || 0),
      0
    );
    const totalNetProfitLoss = filteredRecords.reduce(
      (sum, r) =>
        sum +
        (r.netDisposalProfitLoss !== null
          ? r.netDisposalProfitLoss
          : (r.realizedSalePrice || 0) - r.bookValue),
      0
    );
    const executedCount = filteredRecords.filter(
      (r) => r.boardApprovalStatus === "EXECUTED_ARCHIVED"
    ).length;

    return {
      totalCount: filteredRecords.length,
      totalBookValue,
      totalRealizedSale,
      totalNetProfitLoss,
      executedCount,
    };
  }, [filteredRecords]);

  const handleExportExcel = () => {
    const items: OF035DisposalItem[] = filteredRecords.map((r) => ({
      disposalNo: r.disposalNo,
      docRef: r.docRef,
      itemCategory: r.itemCategory,
      itemName: r.itemName,
      serialOrPlateNo: r.serialOrPlateNo || "N/A",
      storeName: r.storeName,
      projectName: r.projectName,
      quantity: r.quantity,
      uom: r.uom,
      acquisitionCost: r.acquisitionCost,
      bookValue: r.bookValue,
      conditionReason: r.conditionReason,
      disposalMethod: r.disposalMethod,
      reservePrice: r.reservePrice || 0,
      realizedSalePrice: r.realizedSalePrice || 0,
      netDisposalProfitLoss:
        r.netDisposalProfitLoss !== null
          ? r.netDisposalProfitLoss
          : (r.realizedSalePrice || 0) - r.bookValue,
      buyerName: r.buyerName || "—",
      buyerTin: r.buyerTin || "—",
      stockBalanceDeducted: r.stockBalanceDeducted,
      disposalDate: formatDeterministicDate(r.disposalDate),
      boardApprovalStatus: r.boardApprovalStatus,
    }));

    const selectedProjName =
      selectedProjectId === "ALL"
        ? "All Projects"
        : projects.find((p) => p.id === selectedProjectId)?.name ||
          "Selected Project";

    const xml = buildOF035DisposalExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Material Disposal Board & Store Audit",
        filterProject: selectedProjName,
        totalCount: kpis.totalCount,
        totalBookValue: kpis.totalBookValue,
        totalRealizedSale: kpis.totalRealizedSale,
        totalNetProfitLoss: kpis.totalNetProfitLoss,
        executedCount: kpis.executedCount,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm,
        companyNameEn: settings?.companyNameEn,
      }
    );

    downloadStyledExcelFile(
      xml,
      `OF-035_Material_Asset_Disposal_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "EXECUTED_ARCHIVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" /> Executed
          </span>
        );
      case "DIRECTOR_APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <ShieldCheck className="w-3 h-3" /> Director Approved
          </span>
        );
      case "COMMITTEE_RECOMMENDED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <Gavel className="w-3 h-3" /> Board Recommended
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
            <AlertTriangle className="w-3 h-3" /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Clock className="w-3 h-3" /> Survey Draft
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 border-b border-amber-800/40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  href="/materials/disposal"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Condemnation Hub
                </Link>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  FORM OF/AGA/MAT/035 &bull; MODEL MD-01
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                <Gavel className="w-7 h-7 text-amber-400 shrink-0" />
                Material &amp; Asset Condemnation Survey, Auction &amp; Disposal Dossier
              </h1>
              <p className="text-xs sm:text-sm text-amber-200/90 font-medium">
                የብልሽት፣ የጨረታ እና የተወገዱ እቃዎች መዝገብ &bull; MoF Directive No. 43/2010 &bull; FPPA Disposal Rules &bull; IFRS De-recognition
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-900/30 transition-all cursor-pointer"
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
              <div className="flex items-center justify-between text-amber-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Condemnation Surveys
                </span>
                <Trash2 className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {kpis.executedCount} Executed &bull; የተወገዱ ሰነዶች
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-blue-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Net Book Value (NBV)
                </span>
                <Package className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalBookValue.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; የተመዘገበ የንብረት ዋጋ
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-emerald-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Realized Auction Revenue
                </span>
                <DollarSign className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {kpis.totalRealizedSale.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; ከጨረታ እና ሽያጭ የተገኘ ገቢ
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-rose-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Net IFRS Gain / (Loss)
                </span>
                {kpis.totalNetProfitLoss >= 0 ? (
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-rose-400" />
                )}
              </div>
              <div
                className={`text-2xl font-black font-mono ${
                  kpis.totalNetProfitLoss >= 0
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {kpis.totalNetProfitLoss.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; IFRS De-recognition P&amp;L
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
              placeholder="Search disposal #, item name, serial/plate, buyer, or store..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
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
              <option value="CONSUMABLE_MATERIAL">Consumable Material</option>
              <option value="FIXED_ASSET">Fixed Asset</option>
              <option value="HEAVY_MACHINERY">Heavy Machinery</option>
              <option value="FLEET_VEHICLE">Fleet Vehicle</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            >
              <option value="ALL">All Board Statuses</option>
              <option value="SURVEY_DRAFT">Survey Draft</option>
              <option value="COMMITTEE_RECOMMENDED">Board Recommended</option>
              <option value="DIRECTOR_APPROVED">Director Approved</option>
              <option value="EXECUTED_ARCHIVED">Executed &amp; Archived</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Master Disposal Register
          </button>
          <button
            onClick={() => setActiveTab("survey")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "survey"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Trash2 className="w-4 h-4" />
            2. Technical Condemnation Survey (MM-MD-003)
          </button>
          <button
            onClick={() => setActiveTab("auction")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "auction"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Gavel className="w-4 h-4" />
            3. Auction &amp; IFRS De-recognition (MM-MD-007)
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "governance"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            4. Disposal Board &amp; 5-Tier Governance
          </button>
        </div>

        {/* TAB 1: MASTER REGISTER */}
        {activeTab === "register" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3.5 px-4">Disposal # &amp; Date</th>
                    <th className="py-3.5 px-4">Category &amp; Item</th>
                    <th className="py-3.5 px-4">Store &amp; Project</th>
                    <th className="py-3.5 px-4 text-right">Qty</th>
                    <th className="py-3.5 px-4 text-right">Book Value</th>
                    <th className="py-3.5 px-4 text-right">Realized Sale</th>
                    <th className="py-3.5 px-4">Board Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-12 text-center text-slate-500"
                      >
                        No Disposal Records match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((r) => (
                      <tr
                        key={r.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold">
                            {r.disposalNo}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {formatDeterministicDate(r.disposalDate)} &bull;{" "}
                            {r.docRef}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold">{r.itemName}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {r.itemCategory.replace(/_/g, " ")}{" "}
                            {r.serialOrPlateNo
                              ? `• SN/Plate: ${r.serialOrPlateNo}`
                              : ""}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div>{r.storeName}</div>
                          <div className="text-[11px] text-slate-500">
                            [{r.projectCode}] {r.projectName}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono">
                          {r.quantity} {r.uom}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono">
                          {r.bookValue.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {(r.realizedSalePrice || 0).toLocaleString(
                            undefined,
                            { minimumFractionDigits: 2 }
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {getStatusBadge(r.boardApprovalStatus)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectRecord(r)}
                              title="Inspect Survey Dossier"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPrintRecord(r)}
                              title="Print Form MD-01"
                              className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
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

        {/* TAB 2: TECHNICAL CONDEMNATION SURVEY */}
        {activeTab === "survey" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <h2 className="text-sm font-bold">
                Technical Condemnation Survey Matrix (MM-MD-002 &amp; MM-MD-003)
              </h2>
              <p className="text-xs text-slate-500">
                Engineering findings, unserviceability reasons, recommended disposal routes, and inventory stock balance write-off tracking.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Disposal # &amp; Item</th>
                    <th className="py-3 px-4">Condition Reason</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Committee Recommendation</th>
                    <th className="py-3 px-4 text-center">Stock Deducted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRecords.map((r) => (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold">
                          {r.disposalNo}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {r.itemName}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-rose-700 dark:text-rose-400">
                        {r.conditionReason.replace(/_/g, " ")}
                      </td>
                      <td className="py-3 px-4">
                        {r.disposalMethod.replace(/_/g, " ")}
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        {r.committeeRecommendation}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {r.stockBalanceDeducted ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-bold text-[10px]">
                            DEDUCTED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 font-bold text-[10px]">
                            PENDING
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: PUBLIC AUCTION & IFRS DE-RECOGNITION */}
        {activeTab === "auction" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <h2 className="text-sm font-bold">
                Public Auction Realization &amp; IFRS Gain/(Loss) Ledger (MM-MD-007)
              </h2>
              <p className="text-xs text-slate-500">
                Reserve pricing, winning auction proceeds, buyer TIN compliance, and IAS 16 / IFRS asset de-recognition gain or loss.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-sans">
                    <th className="py-3 px-4">Disposal #</th>
                    <th className="py-3 px-4 text-right">Acq. Cost</th>
                    <th className="py-3 px-4 text-right">Book Value</th>
                    <th className="py-3 px-4 text-right">Reserve Price</th>
                    <th className="py-3 px-4 text-right">Realized Sale</th>
                    <th className="py-3 px-4 text-right">Net IFRS P&amp;L</th>
                    <th className="py-3 px-4">Buyer &amp; TIN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRecords.map((r) => {
                    const pnl =
                      r.netDisposalProfitLoss !== null
                        ? r.netDisposalProfitLoss
                        : (r.realizedSalePrice || 0) - r.bookValue;
                    return (
                      <tr
                        key={r.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 px-4 font-sans">
                          <div className="font-mono font-bold">
                            {r.disposalNo}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {r.itemName}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {r.acquisitionCost.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {r.bookValue.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {(r.reservePrice || 0).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {(r.realizedSalePrice || 0).toLocaleString(
                            undefined,
                            { minimumFractionDigits: 2 }
                          )}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-bold ${
                            pnl >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {pnl.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3 px-4 font-sans">
                          <div>{r.buyerName || "—"}</div>
                          {r.buyerTin && (
                            <div className="text-[11px] text-slate-500 font-mono">
                              TIN: {r.buyerTin}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: DISPOSAL BOARD GOVERNANCE */}
        {activeTab === "governance" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">
                  MoF Directive No. 43/2010 — Quadripartite Disposal Board &amp; 5-Tier Authorization
                </h3>
                <p className="text-xs text-slate-500">
                  የንብረት ማስወገድ ኮሚቴ እና የ5-ደረጃ የማጽደቅ ሥልጣን መዋቅር
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                {
                  tier: "1. Disposal Committee Chair",
                  am: "የማስወገድ ኮሚቴ ሰብሳቢ",
                  desc: "Convenes survey inspection, verifies obsolescence/damage evidence (MM-MD-002).",
                },
                {
                  tier: "2. Chief Technical Inspector",
                  am: "የቴክኒክ መርማሪ",
                  desc: "Certifies beyond-economical-repair status & cannibalization potential (MM-MD-003).",
                },
                {
                  tier: "3. Finance Representative",
                  am: "የፋይናንስ ተወካይ",
                  desc: "Validates NBV, sets reserve auction price, and posts IFRS Gain/Loss entry.",
                },
                {
                  tier: "4. Internal Audit Witness",
                  am: "የውስጥ ኦዲት ታዛቢ",
                  desc: "Witnesses sealed tender opening, public auction compliance & buyer TIN clearance.",
                },
                {
                  tier: "5. Managing Director / CEO",
                  am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                  desc: "Issues final executive authorization (MM-MD-011) for stock/asset de-recognition.",
                },
              ].map((t, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                >
                  <div className="font-bold">{t.tier}</div>
                  <div className="text-[11px] text-amber-700 dark:text-amber-400">
                    {t.am}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {t.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {inspectRecord && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div>
                <span className="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400">
                  {inspectRecord.docRef} &bull; {inspectRecord.formCode}
                </span>
                <h3 className="text-lg font-black">
                  {inspectRecord.disposalNo}
                </h3>
              </div>
              <button
                onClick={() => setInspectRecord(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div>
                  <div className="text-slate-500">Item</div>
                  <div className="font-bold">{inspectRecord.itemName}</div>
                </div>
                <div>
                  <div className="text-slate-500">Serial / Plate</div>
                  <div className="font-mono font-bold">
                    {inspectRecord.serialOrPlateNo || "N/A"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Store / Project</div>
                  <div className="font-bold">
                    {inspectRecord.storeName} ({inspectRecord.projectCode})
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-slate-500 uppercase mb-1">
                  Committee Recommendation
                </div>
                <p>{inspectRecord.committeeRecommendation}</p>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setPrintRecord(inspectRecord);
                    setInspectRecord(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Open Official Print Certificate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL DUAL-LANGUAGE PRINT MODAL */}
      {printRecord && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-8 shadow-2xl print:shadow-none print:rounded-none print:max-w-none print:p-4">
            <div className="flex justify-end gap-2 mb-4 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Certificate
              </button>
              <button
                onClick={() => setPrintRecord(null)}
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
                  <div className="font-bold">Form: {printRecord.docRef}</div>
                  <div>Model: {printRecord.formCode}</div>
                  <div>No: {printRecord.disposalNo}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-300">
                <h2 className="text-sm font-black uppercase">
                  CONDEMNATION SURVEY &amp; ASSET DISPOSAL CERTIFICATE
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  የብልሽት እና የተወገዱ እቃዎች የምስክር ወረቀት (MoF Directive No. 43/2010)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-300 pb-3">
                <div>
                  <b>Item / የእቃው ስም:</b> {printRecord.itemName} (
                  {printRecord.itemCategory})
                </div>
                <div>
                  <b>Serial / Plate No:</b>{" "}
                  {printRecord.serialOrPlateNo || "N/A"}
                </div>
                <div>
                  <b>Store &amp; Project:</b> {printRecord.storeName} /{" "}
                  {printRecord.projectName}
                </div>
                <div>
                  <b>Quantity / ብዛት:</b> {printRecord.quantity}{" "}
                  {printRecord.uom}
                </div>
                <div>
                  <b>Condition Reason:</b>{" "}
                  {printRecord.conditionReason.replace(/_/g, " ")}
                </div>
                <div>
                  <b>Disposal Method:</b>{" "}
                  {printRecord.disposalMethod.replace(/_/g, " ")}
                </div>
              </div>

              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    <th className="border border-slate-900 p-2 text-left">
                      Valuation &amp; Auction Metric
                    </th>
                    <th className="border border-slate-900 p-2 text-right">
                      Amount (ETB)
                    </th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Original Acquisition Cost / የመግዣ ዋጋ
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {printRecord.acquisitionCost.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Current Net Book Value (NBV) / የመዝገብ ዋጋ
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {printRecord.bookValue.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Minimum Auction Reserve Price / የጨረታ መነሻ ዋጋ
                    </td>
                    <td className="border border-slate-300 p-2 text-right">
                      {(printRecord.reservePrice || 0).toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-2 font-sans">
                      Realized Auction Proceeds / የተገኘ የሽያጭ ገቢ (Buyer:{" "}
                      {printRecord.buyerName || "—"})
                    </td>
                    <td className="border border-slate-300 p-2 text-right font-bold">
                      {(printRecord.realizedSalePrice || 0).toLocaleString(
                        undefined,
                        { minimumFractionDigits: 2 }
                      )}
                    </td>
                  </tr>
                  <tr className="bg-amber-50 font-bold">
                    <td className="border border-slate-400 p-2 font-sans">
                      Net IFRS De-recognition Gain / (Loss) / የተጣራ ትርፍ ወይም ኪሳራ
                    </td>
                    <td className="border border-slate-400 p-2 text-right">
                      {(printRecord.netDisposalProfitLoss !== null
                        ? printRecord.netDisposalProfitLoss
                        : (printRecord.realizedSalePrice || 0) -
                          printRecord.bookValue
                      ).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="p-3 bg-slate-50 border border-slate-300 text-xs">
                <b>Board Recommendation:</b>{" "}
                {printRecord.committeeRecommendation}
              </div>

              <div className="grid grid-cols-5 gap-2 text-[10px]">
                {[
                  {
                    role: "1. Chair",
                    am: "ሰብሳቢ",
                    name: printRecord.committeeChairperson,
                  },
                  {
                    role: "2. Technical",
                    am: "የቴክኒክ መርማሪ",
                    name: printRecord.technicalInspector,
                  },
                  {
                    role: "3. Finance",
                    am: "ፋይናንስ",
                    name: printRecord.financeRepresentative,
                  },
                  {
                    role: "4. Internal Audit",
                    am: "ኦዲት ታዛቢ",
                    name: printRecord.internalAuditWitness,
                  },
                  {
                    role: "5. Managing Dir.",
                    am: "ዋና ሥራ አስኪያጅ",
                    name: "Final Board Sign-Off",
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
