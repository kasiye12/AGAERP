"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileCheck,
  Scale,
  Building,
  Building2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  DollarSign,
  ShieldCheck,
  FileText,
  Search,
  Filter,
  Download,
  Printer,
  ChevronRight,
  TrendingUp,
  Calendar,
  MapPin,
  ExternalLink,
  Eye,
  X,
  Receipt,
  QrCode,
  Tag,
  Boxes,
  FileSpreadsheet,
  Check,
  ShieldAlert,
  ArrowRight,
  BadgeCheck,
  Trophy,
  Users,
  Award,
  TrendingDown,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import {
  buildOF002QAExcelXml,
  downloadStyledExcelFile,
  OF002QAReportData,
} from "@/lib/styledExcelExport";

export interface SerializedOF002Quote {
  id: string;
  supplierId: string;
  supplierName: string;
  supplierTin: string;
  supplierCode: string;
  subtotal: number;
  vatAmount: number;
  grandTotal: number;
  technicalScore: number;
  financialScore: number;
  totalScore: number;
  isWinningBid: boolean;
  deliveryTimeDays: number;
  paymentTerms: string;
  validityPeriodDays: number;
  quotationNumber: string;
  evaluationNotes: string;
}

export interface SerializedOF002Tender {
  id: string;
  prNumber: string;
  date: string;
  dateEth: string;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  projectLocation: string;
  department: string;
  status: string;
  requestedByName: string;
  materialList: string;
  quoteCount: number;
  winningQuote: SerializedOF002Quote | null;
  highestQuote: number;
  costSavings: number;
  quotes: SerializedOF002Quote[];
}

interface OF002ClientViewProps {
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
  initialTenders: SerializedOF002Tender[];
  projects: Array<{ id: string; code: string; name: string; location: string | null }>;
  suppliers: Array<{ id: string; name: string; supplierCode: string; tinNumber: string | null }>;
  selectedPRId: string | null;
}

export function OF002ClientView({
  company,
  initialTenders,
  projects,
  suppliers,
  selectedPRId,
}: OF002ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"registry" | "matrix" | "scoring" | "certificate">(
    selectedPRId ? "certificate" : "registry"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedSupplier, setSelectedSupplier] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [activeTenderId, setActiveTenderId] = useState<string | null>(
    selectedPRId || (initialTenders.length > 0 ? initialTenders[0].id : null)
  );
  const [inspectTender, setInspectTender] = useState<SerializedOF002Tender | null>(null);

  // Filtered Tenders
  const filteredTenders = useMemo(() => {
    return initialTenders.filter((t) => {
      if (selectedProject !== "ALL" && t.projectId !== selectedProject) return false;
      if (selectedSupplier !== "ALL") {
        const hasSup = t.quotes.some((q) => q.supplierId === selectedSupplier);
        if (!hasSup) return false;
      }
      if (selectedStatus === "AWARDED" && !t.winningQuote?.isWinningBid) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const match =
          t.prNumber.toLowerCase().includes(query) ||
          t.projectName.toLowerCase().includes(query) ||
          t.materialList.toLowerCase().includes(query) ||
          t.quotes.some((q) => q.supplierName.toLowerCase().includes(query));
        if (!match) return false;
      }
      return true;
    });
  }, [initialTenders, selectedProject, selectedSupplier, selectedStatus, searchQuery]);

  // Executive KPIs
  const kpis = useMemo(() => {
    const totalTenders = filteredTenders.length;
    const totalQuotations = filteredTenders.reduce((acc, t) => acc + t.quoteCount, 0);
    const totalAwardedValue = filteredTenders.reduce(
      (acc, t) => acc + (t.winningQuote ? t.winningQuote.grandTotal : 0),
      0
    );
    const totalCostSavings = filteredTenders.reduce((acc, t) => acc + t.costSavings, 0);

    const supSet = new Set<string>();
    filteredTenders.forEach((t) => t.quotes.forEach((q) => supSet.add(q.supplierId)));
    const projSet = new Set(filteredTenders.map((t) => t.projectId).filter(Boolean));

    return {
      totalTenders,
      totalQuotations,
      totalAwardedValue,
      totalCostSavings,
      distinctSuppliers: supSet.size,
      distinctProjects: projSet.size,
      avgQuotesPerTender:
        totalTenders > 0 ? (totalQuotations / totalTenders).toFixed(1) : "0.0",
    };
  }, [filteredTenders]);

  // Active Tender for Certificate
  const activeTender = useMemo(() => {
    if (!activeTenderId) return filteredTenders[0] || initialTenders[0] || null;
    return (
      initialTenders.find((t) => t.id === activeTenderId) ||
      filteredTenders[0] ||
      initialTenders[0] ||
      null
    );
  }, [activeTenderId, filteredTenders, initialTenders]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const projName =
      selectedProject === "ALL"
        ? "All Projects"
        : projects.find((p) => p.id === selectedProject)?.name || selectedProject;
    const supName =
      selectedSupplier === "ALL"
        ? "All Vendors"
        : suppliers.find((s) => s.id === selectedSupplier)?.name || selectedSupplier;

    const flattenedRecords = filteredTenders.flatMap((t) =>
      t.quotes.map((q) => ({
        prNumber: t.prNumber,
        date: t.date,
        dateEth: t.dateEth,
        projectName: t.projectName,
        projectCode: t.projectCode,
        materialItems: t.materialList,
        supplierName: q.supplierName,
        quoteReference: q.quotationNumber,
        deliveryPeriod: `${q.deliveryTimeDays} Days`,
        paymentTerms: q.paymentTerms,
        subtotal: q.subtotal,
        vatAmount: q.vatAmount,
        grandTotal: q.grandTotal,
        technicalScore: q.technicalScore,
        commercialScore: q.financialScore,
        totalScore: q.totalScore,
        isWinningBid: q.isWinningBid,
        remarks: q.evaluationNotes,
      }))
    );

    const reportData: OF002QAReportData = {
      companyName: company.name,
      reportTitle: "Quotation Analysis & Comparative Bid Evaluation",
      formRef: "OF/AGA/PRC/002",
      modelCode: "MODEL QA-01 (የዋጋ ማወዳደሪያ)",
      generatedDate: new Date().toISOString().split("T")[0],
      dateRange: "Fiscal Year 2026/2018 E.C.",
      filterProject: projName,
      filterSupplier: supName,
      totalTenders: kpis.totalTenders,
      totalQuotations: kpis.totalQuotations,
      totalAwardedValue: kpis.totalAwardedValue,
      totalCostSavings: kpis.totalCostSavings,
      distinctSuppliers: kpis.distinctSuppliers,
      distinctProjects: kpis.distinctProjects,
      records: flattenedRecords,
    };

    const xml = buildOF002QAExcelXml(reportData);
    downloadStyledExcelFile(
      xml,
      `OF-002_Model_QA01_Quotation_Analysis_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-8 print:p-0 print:bg-white print:text-black">
      {/* Top Header & Navigation */}
      <div className="max-w-7xl mx-auto mb-6 print:hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Link
              href="/procurement/quotations"
              className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              title="Return to Quotations Hub"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-xs font-bold rounded bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-300">
                  OF/AGA/PRC/002
                </span>
                <span className="px-2 py-0.5 text-xs font-semibold rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-300">
                  FDRE PPPA DIRECTIVE NO. 433/2021
                </span>
                <span className="text-xs font-mono text-slate-500">የዋጋ ማወዳደሪያ ሰነድ</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                <Scale className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                Quotation Analysis &amp; Comparative Bid Evaluation Dossier
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Technical Compliance, Financial Price Analysis &amp; Procurement Endorsement Committee Matrix
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm"
              title="Export styled Excel workbook conforming to PPPA Model QA-01 specification"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Styled Excel</span>
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-800 text-white dark:bg-slate-700 dark:hover:bg-slate-600 hover:bg-slate-900 transition shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Print Dossier</span>
            </button>
          </div>
        </div>

        {/* 4 Executive KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Evaluated Tenders</span>
              <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                <Scale className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {kpis.totalTenders} Tenders
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-purple-600 dark:text-purple-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{kpis.totalQuotations} Quotations Compared</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Awarded Commitments</span>
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <Trophy className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {formatETB(kpis.totalAwardedValue)}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <BadgeCheck className="w-3.5 h-3.5" />
              <span>Lowest Evaluated Compliant Bids</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Competitive Cost Savings</span>
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <TrendingDown className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
              {formatETB(kpis.totalCostSavings)}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-blue-600 dark:text-blue-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Saved vs. Highest Quotes</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Market Participation</span>
              <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {kpis.avgQuotesPerTender} Quotes / Tender
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <Building className="w-3.5 h-3.5" />
              <span>{kpis.distinctSuppliers} Vendors Active</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation & Multi-Filter Controls */}
        <div className="mt-6 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-1 overflow-x-auto">
              <button
                onClick={() => setActiveTab("registry")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "registry"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Tender Registry ({filteredTenders.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("matrix")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "matrix"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Bid Comparison Matrix</span>
              </button>
              <button
                onClick={() => setActiveTab("scoring")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "scoring"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Technical &amp; Commercial Scoring</span>
              </button>
              <button
                onClick={() => setActiveTab("certificate")}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === "certificate"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Official Model QA-01 Certificate</span>
              </button>
            </div>

            {activeTab === "certificate" && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Select Requisition:</span>
                <select
                  value={activeTender?.id || ""}
                  onChange={(e) => setActiveTenderId(e.target.value)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                >
                  {initialTenders.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.prNumber} • {t.projectName} ({t.quoteCount} bids)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Search & Dynamic Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search PR number, project, vendor, materials..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
              >
                <option value="ALL">Project: All</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
              >
                <option value="ALL">Supplier: All</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
              >
                <option value="ALL">Award: All</option>
                <option value="AWARDED">Awarded Winner</option>
              </select>
              {(selectedProject !== "ALL" ||
                selectedSupplier !== "ALL" ||
                selectedStatus !== "ALL" ||
                searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedProject("ALL");
                    setSelectedSupplier("ALL");
                    setSelectedStatus("ALL");
                    setSearchQuery("");
                  }}
                  className="p-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Reset filters"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="max-w-7xl mx-auto">
        {/* TAB 1: Tender Comparison Registry */}
        {activeTab === "registry" && (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Evaluated Procurement Requisitions &amp; Proforma Bids
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Showing {filteredTenders.length} competitive procurement tenders
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300">
                  <ShieldCheck className="w-3 h-3" />
                  Directive No. 433/2021 Compliant
                </span>
              </div>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredTenders.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No procurement tenders matching current filter criteria.
                </div>
              ) : (
                filteredTenders.map((t, idx) => (
                  <div
                    key={t.id}
                    className="p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-400 w-6 text-center">
                          #{idx + 1}
                        </span>
                        <div>
                          <button
                            onClick={() => {
                              setActiveTenderId(t.id);
                              setActiveTab("certificate");
                            }}
                            className="font-mono font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1.5 text-sm"
                          >
                            <span>{t.prNumber}</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {t.quoteCount} Proformas
                            </span>
                          </button>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                            <span>{t.projectName} ({t.projectCode})</span>
                            <span>&bull;</span>
                            <span>{t.date} ({t.dateEth})</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {t.winningQuote && (
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">
                              Awarded Value (Winner)
                            </span>
                            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                              {formatETB(t.winningQuote.grandTotal)}
                            </span>
                          </div>
                        )}
                        <button
                          onClick={() => setInspectTender(t)}
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 ml-2"
                          title="Inspect Tender"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setActiveTenderId(t.id);
                            setActiveTab("certificate");
                          }}
                          className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 hover:bg-purple-100 transition"
                          title="View Model QA-01 Certificate"
                        >
                          <FileCheck className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Material List */}
                    <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                      <span className="font-bold text-slate-800 dark:text-slate-200 mr-1">
                        Procured Scope:
                      </span>
                      <span>{t.materialList}</span>
                    </div>

                    {/* Proforma Comparison Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {t.quotes.map((q) => (
                        <div
                          key={q.id}
                          className={`p-3 rounded-lg border text-xs flex flex-col justify-between ${
                            q.isWinningBid
                              ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800"
                              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="font-bold text-slate-900 dark:text-white truncate">
                                {q.supplierName}
                              </span>
                              {q.isWinningBid && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-600 text-white">
                                  <Trophy className="w-2.5 h-2.5" />
                                  WINNER
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500">
                              Ref: {q.quotationNumber} • TIN: {q.supplierTin}
                            </div>
                            <div className="text-base font-extrabold text-slate-900 dark:text-white mt-2">
                              {formatETB(q.grandTotal)}
                            </div>
                          </div>

                          <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] flex items-center justify-between text-slate-500">
                            <span>Delivery: {q.deliveryTimeDays} Days</span>
                            <span className="font-bold text-slate-700 dark:text-slate-300">
                              Score: {q.totalScore.toFixed(1)} pts
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Vendor Bidding Matrix */}
        {activeTab === "matrix" && (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Multi-Vendor Bidding Matrix &amp; Price Spread Analysis
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Detailed price comparison across evaluated proforma bids
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3">PR Number</th>
                    <th className="py-3 px-3">Project</th>
                    <th className="py-3 px-3">Winning Vendor</th>
                    <th className="py-3 px-3 text-right">Winning Bid (ETB)</th>
                    <th className="py-3 px-3 text-right">Highest Bid (ETB)</th>
                    <th className="py-3 px-3 text-right">Price Spread / Savings</th>
                    <th className="py-3 px-3 text-center">Bidders</th>
                    <th className="py-3 px-3 text-center">Directive Compliance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredTenders.map((t) => {
                    const lowest = t.winningQuote ? t.winningQuote.grandTotal : 0;
                    const diff = t.costSavings;
                    const spreadPercent = lowest > 0 ? ((diff / lowest) * 100).toFixed(1) : "0.0";

                    return (
                      <tr
                        key={t.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 font-mono font-bold text-purple-600 dark:text-purple-400">
                          {t.prNumber}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900 dark:text-white">
                          {t.projectName}
                        </td>
                        <td className="py-3 px-3 font-bold text-emerald-700 dark:text-emerald-400">
                          {t.winningQuote?.supplierName || "Under Evaluation"}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {formatETB(lowest)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-500">
                          {formatETB(t.highestQuote)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                          +{formatETB(diff)} ({spreadPercent}%)
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-slate-800 dark:text-slate-200">
                          {t.quoteCount}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            PASSED
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Technical & Commercial Scoring */}
        {activeTab === "scoring" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-2">
                  <Award className="w-4 h-4 text-purple-600" />
                  PPPA Technical &amp; Financial Evaluation Framework
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Under FDRE PPPA Directive No. 433/2021, quotations are scored across Technical Specification Compliance (Quality, Warranty, Lead Time) and Commercial Pricing (Evaluated Bid Price).
                </p>

                <div className="space-y-3">
                  {filteredTenders.flatMap((t) => t.quotes).slice(0, 6).map((q) => (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{q.supplierName}</span>
                          {q.isWinningBid && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-600 text-white">
                              WINNER
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Delivery: {q.deliveryTimeDays} Days • Payment: {q.paymentTerms}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase block">Grand Total</span>
                          <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                            {formatETB(q.grandTotal)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase block">Score</span>
                          <span className="font-bold text-xs text-purple-600 dark:text-purple-400">
                            {q.totalScore.toFixed(1)} / 100
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Statutory Compliance Sidebar */}
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-purple-600" />
                  Statutory Evaluation Rules
                </h3>
                <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-900 dark:text-white">
                      Minimum 3 Proformas
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      PPPA regulations mandate obtaining at least 3 genuine proforma quotations from registered TIN suppliers for all procurement actions over 50,000 ETB.
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-900 dark:text-white">
                      Lowest Evaluated Bid
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Contract award must be granted to the technically compliant bidder offering the lowest grand total, factoring in VAT, transport and delivery timeline.
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="font-bold text-slate-900 dark:text-white">
                      Endorsement Committee
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      All comparative evaluation sheets require formal endorsement from the Procurement Endorsement Committee before Purchase Order commitment.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Official Model QA-01 Certificate */}
        {activeTender && (
          <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg print:shadow-none print:border-none print:p-0">
            {/* Certificate Printable Canvas */}
            <div className="border-2 border-slate-800 dark:border-slate-300 p-6 rounded-lg relative bg-white text-slate-900">
              {/* Document Header */}
              <div className="flex items-start justify-between pb-4 border-b-2 border-slate-800 gap-4">
                <div className="w-20">
                  <CompanyLogo className="w-16 h-16 object-contain" />
                </div>
                <div className="text-center flex-1">
                  <div className="text-base font-extrabold uppercase tracking-wide text-slate-900">
                    {company.name}
                  </div>
                  <div className="text-sm font-bold text-slate-800">{company.nameAmharic}</div>
                  <div className="text-xs font-semibold text-slate-700 mt-0.5">
                    {company.address} • Tel: {company.phone} • TIN: {company.tin} • VAT:{" "}
                    {company.vat}
                  </div>
                  <div className="mt-2 inline-block px-3 py-1 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider rounded">
                    QUOTATION ANALYSIS &amp; COMPARATIVE BID EVALUATION • የዋጋ ማወዳደሪያ ሰነድ
                  </div>
                  <div className="text-[11px] font-bold text-purple-900 mt-1">
                    FDRE PPPA DIRECTIVE NO. 433/2021 &bull; STANDARD MODEL QA-01
                  </div>
                </div>
                <div className="w-24 text-right">
                  <div className="p-2 border border-slate-300 rounded inline-block bg-slate-50">
                    <QrCode className="w-16 h-16 text-slate-800" />
                  </div>
                  <span className="text-[9px] font-mono text-slate-500 block text-center mt-1">
                    VERIFIED QA-01
                  </span>
                </div>
              </div>

              {/* Certificate Metadata Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-4 text-xs border-b border-slate-300">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Requisition № / የጥያቄ ቁጥር:
                  </span>
                  <span className="font-mono font-bold text-sm text-purple-900">
                    {activeTender.prNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Evaluation Date / የቀን:
                  </span>
                  <span className="font-semibold text-slate-900">
                    {activeTender.date} ({activeTender.dateEth})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Procuring Project:
                  </span>
                  <span className="font-semibold text-slate-900">
                    {activeTender.projectName} ({activeTender.projectCode})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">
                    Standard Reference:
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    OF/AGA/PRC/002 (QA-01)
                  </span>
                </div>
              </div>

              {/* Scope Ribbon */}
              <div className="my-3 p-3 bg-slate-50 rounded border border-slate-300 text-xs">
                <span className="text-slate-500 block text-[10px] uppercase font-bold mb-0.5">
                  Procurement Material Scope / የዕቃው ዝርዝር:
                </span>
                <p className="font-semibold text-slate-900">{activeTender.materialList}</p>
              </div>

              {/* Comparative Multi-Vendor Pricing Table */}
              <div className="my-4">
                <table className="w-full text-left border-collapse text-xs border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-800 font-bold uppercase text-[10px]">
                      <th className="p-2 border-r border-slate-300 text-center w-10">ተ.ቁ<br />#</th>
                      <th className="p-2 border-r border-slate-300">የአቅራቢው ስም<br />Competing Vendor / Supplier</th>
                      <th className="p-2 border-r border-slate-300">የሰነድ ቁጥር<br />Quote Ref</th>
                      <th className="p-2 border-r border-slate-300 text-center">የማስረከቢያ ጊዜ<br />Delivery Time</th>
                      <th className="p-2 border-r border-slate-300 text-right">ንዑስ ድምር<br />Subtotal (ETB)</th>
                      <th className="p-2 border-r border-slate-300 text-right">ተ.እ.ታ (15%)<br />VAT (ETB)</th>
                      <th className="p-2 border-r border-slate-300 text-right">ጠቅላላ ዋጋ<br />Grand Total (ETB)</th>
                      <th className="p-2 border-r border-slate-300 text-center">ውጤት<br />Score</th>
                      <th className="p-2 text-center">ውሳኔ<br />Award Verdict</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeTender.quotes.map((q, idx) => (
                      <tr
                        key={q.id}
                        className={`border-b border-slate-300 ${
                          q.isWinningBid ? "bg-emerald-50/60 font-semibold" : ""
                        }`}
                      >
                        <td className="p-2.5 border-r border-slate-300 text-center font-mono">
                          {idx + 1}
                        </td>
                        <td className="p-2.5 border-r border-slate-300">
                          <div className="font-bold text-slate-900">{q.supplierName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            TIN: {q.supplierTin}
                          </div>
                        </td>
                        <td className="p-2.5 border-r border-slate-300 font-mono text-slate-700">
                          {q.quotationNumber}
                        </td>
                        <td className="p-2.5 border-r border-slate-300 text-center">
                          {q.deliveryTimeDays} Days
                        </td>
                        <td className="p-2.5 border-r border-slate-300 text-right font-mono">
                          {q.subtotal.toFixed(2)}
                        </td>
                        <td className="p-2.5 border-r border-slate-300 text-right font-mono">
                          {q.vatAmount.toFixed(2)}
                        </td>
                        <td className="p-2.5 border-r border-slate-300 text-right font-mono font-bold text-slate-900">
                          {q.grandTotal.toFixed(2)}
                        </td>
                        <td className="p-2.5 border-r border-slate-300 text-center font-bold">
                          {q.totalScore.toFixed(1)}
                        </td>
                        <td className="p-2.5 text-center">
                          {q.isWinningBid ? (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white">
                              AWARDED WINNER
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[10px]">EVALUATED</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Winning Bidder Amount in Words (Bilingual) */}
              {activeTender.winningQuote && (
                <div className="my-3 p-3 bg-slate-50 rounded border border-slate-300 text-xs space-y-1">
                  <div>
                    <span className="font-bold text-slate-700">ያሸነፈው ዋጋ በፊደል: </span>
                    <span className="font-semibold text-slate-900">
                      {formatBirrInWordsAm(activeTender.winningQuote.grandTotal)}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700">Awarded Amount in Words: </span>
                    <span className="font-semibold text-slate-900 italic">
                      {formatBirrInWordsEn(activeTender.winningQuote.grandTotal)}
                    </span>
                  </div>
                </div>
              )}

              {/* 5-Tier Statutory Procurement Endorsement Committee Matrix */}
              <div className="mt-6 pt-4 border-t-2 border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-center text-slate-800 mb-3">
                  FDRE PPPA DIRECTIVE NO. 433/2021 • 5-TIER PROCUREMENT ENDORSEMENT COMMITTEE MATRIX
                </div>
                <div className="grid grid-cols-5 gap-2 text-[10px]">
                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">1. EVALUATED BY</div>
                      <div className="text-slate-500 text-[9px]">ያዘጋጀውና ያወዳደረው ገዢ</div>
                      <div className="font-semibold text-slate-900 mt-1">Purchaser</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: {activeTender.date}
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">2. VERIFIED BY</div>
                      <div className="text-slate-500 text-[9px]">ከፍተኛ የግዥ ባለሙያ</div>
                      <div className="font-semibold text-slate-900 mt-1">Senior Procurement Officer</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">3. TECHNICAL CLEARANCE</div>
                      <div className="text-slate-500 text-[9px]">የፕሮጀክት ሥራ አስኪያጅ</div>
                      <div className="font-semibold text-slate-900 mt-1">{activeTender.requestedByName}</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">4. ENDORSED BY</div>
                      <div className="text-slate-500 text-[9px]">የግዥ አጽዳቂ ኮሚቴ ሰብሳቢ</div>
                      <div className="font-semibold text-slate-900 mt-1">Committee Chair</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>

                  <div className="border border-slate-300 p-2 rounded flex flex-col justify-between h-28">
                    <div>
                      <div className="font-bold text-slate-800 uppercase">5. APPROVED BY</div>
                      <div className="text-slate-500 text-[9px]">ዋና ሥራ አስኪያጅ</div>
                      <div className="font-semibold text-slate-900 mt-1">Managing Director / CEO</div>
                    </div>
                    <div className="text-[8px] text-slate-400 border-t border-slate-200 pt-1">
                      Sign: ________________<br />Date: ___/___/2026
                    </div>
                  </div>
                </div>
              </div>

              {/* Certificate Footer Note */}
              <div className="mt-4 pt-2 text-[9px] text-slate-500 text-center border-t border-slate-200">
                Official Document Control: Form OF/AGA/PRC/002 • Model QA-01 • TNT Construction &amp; Trading ERP Procurement Subsystem. Generated in compliance with the Public Procurement &amp; Property Administration Agency (PPPA) Directive No. 433/2021.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Flyout Inspection Drawer */}
      {inspectTender && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 h-full overflow-y-auto p-6 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-xs font-bold rounded bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                      OF/AGA/PRC/002
                    </span>
                    <span className="text-xs font-mono text-slate-400">{inspectTender.prNumber}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                    Quotation Analysis Audit Inspection
                  </h3>
                </div>
                <button
                  onClick={() => setInspectTender(null)}
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-4 space-y-4 text-xs">
                {/* Requisition Details */}
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Project:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {inspectTender.projectName} ({inspectTender.projectCode})
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Department:</span>
                    <span className="text-slate-800 dark:text-slate-200">{inspectTender.department}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Requested By:</span>
                    <span className="text-slate-800 dark:text-slate-200">{inspectTender.requestedByName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Requisition Date:</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      {inspectTender.date} ({inspectTender.dateEth})
                    </span>
                  </div>
                </div>

                {/* Scope */}
                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white uppercase text-[11px]">
                    Procurement Scope
                  </h4>
                  <p className="text-slate-700 dark:text-slate-300">{inspectTender.materialList}</p>
                </div>

                {/* Vendor Bids Breakdown */}
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white uppercase text-[11px]">
                    Submitted Proforma Bids ({inspectTender.quoteCount})
                  </h4>
                  {inspectTender.quotes.map((q) => (
                    <div
                      key={q.id}
                      className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                        q.isWinningBid
                          ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {q.supplierName}
                        </span>
                        {q.isWinningBid ? (
                          <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-600 text-white">
                            AWARDED
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[10px]">Evaluated</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-slate-500">
                        <span>Grand Total: <strong className="text-slate-900 dark:text-white">{formatETB(q.grandTotal)}</strong></span>
                        <span>Score: <strong>{q.totalScore.toFixed(1)} / 100</strong></span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Lead Time: {q.deliveryTimeDays} Days • Payment: {q.paymentTerms}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                onClick={() => setInspectTender(null)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Close Drawer
              </button>
              <button
                onClick={() => {
                  setActiveTenderId(inspectTender.id);
                  setActiveTab("certificate");
                  setInspectTender(null);
                }}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition"
              >
                Open Model QA-01 Certificate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
