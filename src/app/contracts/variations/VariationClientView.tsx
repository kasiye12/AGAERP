"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Layers,
  FileText,
  Clock,
  Printer,
  Download,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Scale,
  Sparkles,
  Calendar,
  Percent,
  Plus,
  Trash2,
  ExternalLink,
  Award,
  Edit,
  Eye,
  FileSpreadsheet,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  NewVariationOrderModal,
  OfficialVariationOrderPrintModal,
  DeleteVariationModal,
  EditVariationOrderModal,
  VARIATION_TYPE_META,
} from "./VariationModals";

export function VariationClientView({
  variations,
  subcontractors,
  projects,
}: {
  variations: any[];
  subcontractors: any[];
  projects: any[];
}) {
  const settings = useCompanySettings();
  const [activeTab, setActiveTab] = useState<
    "register" | "expansion" | "eot" | "legal"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedProject, setSelectedProject] = useState<string>("ALL");

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [printVo, setPrintVo] = useState<any | null>(null);
  const [editVo, setEditVo] = useState<any | null>(null);
  const [deleteVo, setDeleteVo] = useState<any | null>(null);

  // KPIs
  const totalApprovedAmount = useMemo(() => {
    return variations
      .filter((v) => v.status === "APPROVED")
      .reduce((acc, v) => acc + Number(v.amount), 0);
  }, [variations]);

  const totalBaseContractSum = useMemo(() => {
    return subcontractors.reduce(
      (acc, s) => acc + Number(s.contractSum || 0),
      0
    );
  }, [subcontractors]);

  const netExpansionPercent = useMemo(() => {
    if (totalBaseContractSum === 0) return 0;
    return (totalApprovedAmount / totalBaseContractSum) * 100;
  }, [totalApprovedAmount, totalBaseContractSum]);

  const totalEotDays = useMemo(() => {
    return variations.reduce((acc, v) => acc + (v.eotDays || 0), 0);
  }, [variations]);

  const pendingCount = useMemo(() => {
    return variations.filter((v) => v.status !== "APPROVED").length;
  }, [variations]);

  // Filtering
  const filteredVariations = useMemo(() => {
    return variations.filter((v) => {
      const matchesSearch =
        v.voNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.subContractor?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (v.boqItemRef && v.boqItemRef.toLowerCase().includes(searchTerm.toLowerCase())) ||
        v.project?.name.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType =
        selectedType === "ALL" || v.variationType === selectedType;

      const matchesProject =
        selectedProject === "ALL" || v.projectId === selectedProject;

      return matchesSearch && matchesType && matchesProject;
    });
  }, [variations, searchTerm, selectedType, selectedProject]);

  // Subcontractor Expansion Grouping
  const subExpansionList = useMemo(() => {
    return subcontractors.map((sub) => {
      const subVos = variations.filter((v) => v.subContractorId === sub.id && v.status === "APPROVED");
      const subVoSum = subVos.reduce((acc, v) => acc + Number(v.amount), 0);
      const baseSum = Number(sub.contractSum || 0);
      const revisedSum = baseSum + subVoSum;
      const growthPercent = baseSum > 0 ? (subVoSum / baseSum) * 100 : 0;
      const subEotDays = subVos.reduce((acc, v) => acc + (v.eotDays || 0), 0);

      return {
        id: sub.id,
        name: sub.name,
        trade: sub.trade,
        projectName: sub.project?.name || "Site",
        baseSum,
        subVoSum,
        revisedSum,
        growthPercent,
        subEotDays,
        voCount: subVos.length,
      };
    });
  }, [subcontractors, variations]);

  // CSV Export
  function handleExportCsv() {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += `"${settings.companyNameEn} - SUBCONTRACT VARIATION ORDERS REGISTER (FORM OF-059)"\n`;
    csvContent += `"Generated: ${new Date().toISOString().split("T")[0]}","TIN: ${settings.tinNumber}","ISO 9001:2015 & FIDIC CL. 13"\n\n`;

    const headers = [
      "VO Number",
      "Title",
      "Subcontractor",
      "Trade",
      "Project Site",
      "Variation Type",
      "BOQ Ref",
      "UOM",
      "Quantity",
      "Unit Rate (ETB)",
      "Net Amount (ETB)",
      "EoT Days",
      "Base Sum (ETB)",
      "Revised Sum (ETB)",
      "Status",
      "SI Ref",
      "Effective Date",
    ];

    csvContent += headers.map((h) => `"${h}"`).join(",") + "\n";

    filteredVariations.forEach((v) => {
      const row = [
        v.voNumber,
        v.title,
        v.subContractor?.name || "N/A",
        v.subContractor?.trade || "N/A",
        v.project?.name || "N/A",
        v.variationType,
        v.boqItemRef || "N/A",
        v.unit,
        Number(v.quantity).toFixed(2),
        Number(v.unitRate).toFixed(2),
        Number(v.amount).toFixed(2),
        (v.eotDays || 0).toString(),
        Number(v.baseContractSum).toFixed(2),
        Number(v.revisedSubcontractSum).toFixed(2),
        v.status,
        v.siteInstructionRef || "N/A",
        formatDeterministicDate(v.effectiveDate),
      ];
      csvContent += row.map((r) => `"${r}"`).join(",") + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `aga_subcontract_variations_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Executive Command Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white shadow-xl border border-indigo-800/80">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>FIDIC Subcontract (2011) Clause 13 • Official Standard Form OF-059</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-3">
              Subcontract Variation Orders &amp; Scope Adjustments
            </h1>
            <p className="text-xs text-indigo-200/90 max-w-3xl leading-relaxed">
              Institutional governance for subcontract scope additions, measured omissions, technical substitutions, price adjustments, and cumulative contract value revisions across Ethiopian construction sites.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/contracts/variations/reports/of-035"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Official OF-035 VO Dossier</span>
            </Link>

            <button
              onClick={() => setIsNewModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 rounded-xl font-bold text-xs shadow-md transition-all active:scale-98"
            >
              <Plus className="w-4 h-4" />
              <span>+ New Variation Order (OF-059)</span>
            </button>

            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold text-xs border border-white/20 transition-colors shadow-xs"
              title="Download full variation register to CSV"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-indigo-800/60 text-xs">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <span className="text-indigo-300 text-[11px] font-bold uppercase tracking-wider block">
              Total Approved Variations
            </span>
            <div className="text-xl font-black font-mono text-emerald-400">
              ETB {totalApprovedAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <span className="text-[10px] text-slate-400">Net certified contract value adjustment</span>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <span className="text-indigo-300 text-[11px] font-bold uppercase tracking-wider block">
              Net Scope Expansion
            </span>
            <div className="text-xl font-black font-mono text-amber-300">
              {netExpansionPercent >= 0 ? "+" : ""}{netExpansionPercent.toFixed(2)}%
            </div>
            <span className="text-[10px] text-slate-400">Relative to base subcontract commitments</span>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <span className="text-indigo-300 text-[11px] font-bold uppercase tracking-wider block">
              Extension of Time (EoT)
            </span>
            <div className="text-xl font-black font-mono text-cyan-300">
              {totalEotDays} Calendar Days
            </div>
            <span className="text-[10px] text-slate-400">Approved schedule relief under Cl. 13</span>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <span className="text-indigo-300 text-[11px] font-bold uppercase tracking-wider block">
              Active VOs in Pipeline
            </span>
            <div className="text-xl font-black font-mono text-white">
              {variations.length} Orders
            </div>
            <span className="text-[10px] text-slate-400">Across {subcontractors.length} active trade packages</span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl px-3 py-1.5 shadow-xs overflow-x-auto">
        <nav className="flex space-x-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === "register"
                ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Master Variation Orders Register</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
              {variations.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("expansion")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === "expansion"
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Subcontract Scope Growth Radar</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200">
              {subcontractors.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("eot")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === "eot"
                ? "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Extension of Time (EoT) Schedule</span>
          </button>

          <button
            onClick={() => setActiveTab("legal")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === "legal"
                ? "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>FIDIC Cl. 13 &amp; FPPA Regulations</span>
          </button>
        </nav>
      </div>

      {/* DESK 1: MASTER VARIATION ORDERS REGISTER */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search VO #, title, sub, BOQ..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {/* Type Filter */}
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Variation Types</option>
                <option value="ADDITION">Additions (+ ተጨማሪ)</option>
                <option value="OMISSION">Omissions (- የቀነሰ)</option>
                <option value="SUBSTITUTION">Substitutions (የተተካ)</option>
                <option value="PRICE_ESCALATION">Price Escalations (የዋጋ ማስተካከያ)</option>
                <option value="DAYWORK">Dayworks (የቀን ስራ)</option>
              </select>

              {/* Project Filter */}
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Construction Sites</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 text-left">VO Reference</th>
                  <th className="py-3 px-3.5 text-left">Title &amp; Engineering Scope</th>
                  <th className="py-3 px-3.5 text-left">Subcontractor &amp; Project</th>
                  <th className="py-3 px-3.5 text-center">Type</th>
                  <th className="py-3 px-3.5 text-center">EoT Days</th>
                  <th className="py-3 px-3.5 text-right">Net Amount (ETB)</th>
                  <th className="py-3 px-3.5 text-right">Revised Subcontract Sum</th>
                  <th className="py-3 px-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredVariations.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No subcontract variation orders found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredVariations.map((v) => {
                    const meta = VARIATION_TYPE_META[v.variationType] || VARIATION_TYPE_META.ADDITION;
                    const Icon = meta.icon;
                    const amount = Number(v.amount);

                    return (
                      <tr key={v.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3 px-3.5">
                          <span className="font-mono font-bold text-slate-900 dark:text-white block">
                            {v.voNumber}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {formatDeterministicDate(v.effectiveDate)}
                          </span>
                        </td>

                        <td className="py-3 px-3.5 max-w-xs">
                          <span className="font-bold text-slate-900 dark:text-white block truncate">
                            {v.title}
                          </span>
                          <span className="text-[11px] text-slate-500 line-clamp-1">
                            {v.description}
                          </span>
                          {v.siteInstructionRef && (
                            <span className="inline-block mt-0.5 text-[10px] font-mono text-indigo-600 dark:text-indigo-400">
                              Ref: {v.siteInstructionRef}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3.5">
                          <span className="font-semibold text-slate-900 dark:text-white block">
                            {v.subContractor?.name}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {v.project?.name}
                          </span>
                        </td>

                        <td className="py-3 px-3.5 text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badge}`}>
                            <Icon className="w-3 h-3" />
                            <span>{v.variationType}</span>
                          </span>
                        </td>

                        <td className="py-3 px-3.5 text-center font-mono">
                          {v.eotDays > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 font-bold text-[10px]">
                              <Clock className="w-3 h-3" />
                              <span>+{v.eotDays}d</span>
                            </span>
                          ) : (
                            <span className="text-slate-400">0d</span>
                          )}
                        </td>

                        <td className="py-3 px-3.5 text-right font-mono font-bold">
                          <span className={amount >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                            {amount >= 0 ? "+" : ""}ETB {amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          <span className="block text-[10px] text-slate-500 font-normal">
                            {Number(v.quantity)} {v.unit} @ {Number(v.unitRate).toLocaleString()}
                          </span>
                        </td>

                        <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                          <span>
                            ETB {Number(v.revisedSubcontractSum).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          <span className="block text-[10px] text-slate-500 font-normal">
                            Base: {Number(v.baseContractSum).toLocaleString()}
                          </span>
                        </td>

                        <td className="py-3 px-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setPrintVo(v)}
                              className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/40 transition-colors"
                              title="View 360° & Print Form OF-059 Certificate"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setEditVo(v)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              title="Edit variation order parameters"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteVo(v)}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/40 transition-colors"
                              title="Delete variation order"
                            >
                              <Trash2 className="w-4 h-4" />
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
      )}

      {/* DESK 2: SUBCONTRACT SCOPE GROWTH RADAR */}
      {activeTab === "expansion" && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900/60 text-xs text-indigo-900 dark:text-indigo-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Award className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>
                <strong>FIDIC &amp; FPPA Cumulative Scope Adjustment Limit:</strong> Under Ethiopian Public Procurement Directives, cumulative variations exceeding 15% require formal steering committee endorsement.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subExpansionList.map((sub) => {
              const isHighExpansion = sub.growthPercent > 15;

              return (
                <div
                  key={sub.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        {sub.trade}
                      </span>
                      <h3 className="font-bold text-sm text-slate-950 dark:text-white mt-0.5">
                        {sub.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" />
                        <span>{sub.projectName}</span>
                      </p>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                        isHighExpansion
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300"
                          : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300"
                      }`}
                    >
                      {sub.growthPercent >= 0 ? "+" : ""}{sub.growthPercent.toFixed(1)}% Scope
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Base Subcontract:</span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        ETB {sub.baseSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Net Approved VOs ({sub.voCount}):</span>
                      <span className={`font-mono font-bold ${sub.subVoSum >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                        {sub.subVoSum >= 0 ? "+" : ""}ETB {sub.subVoSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center font-bold">
                      <span className="text-indigo-900 dark:text-indigo-300">Revised Subcontract Sum:</span>
                      <span className="font-mono text-sm text-indigo-950 dark:text-indigo-200">
                        ETB {sub.revisedSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  {sub.subEotDays > 0 && (
                    <div className="p-2 bg-cyan-50 dark:bg-cyan-950/40 rounded-lg text-[11px] text-cyan-800 dark:text-cyan-300 flex items-center justify-between">
                      <span className="font-medium">Cumulative Time Extension:</span>
                      <strong className="font-mono">+{sub.subEotDays} Calendar Days</strong>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DESK 3: EXTENSION OF TIME (EoT) RADAR */}
      {activeTab === "eot" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Subcontract Schedule Extension of Time (EoT) Audit
              </h3>
              <p className="text-xs text-slate-500">
                Tracking formal schedule adjustments resulting from variation scope additions under FIDIC Subcontract Clause 13.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {variations
              .filter((v) => v.eotDays > 0)
              .map((v) => (
                <div
                  key={v.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {v.voNumber}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {v.subContractor?.name}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-500">{v.project?.name}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">{v.title}</p>
                    {v.justification && (
                      <p className="text-[11px] text-slate-500 italic">
                        Citation: {v.justification}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 uppercase block">Relief Granted</span>
                      <span className="font-mono font-black text-cyan-600 dark:text-cyan-400 text-sm">
                        +{v.eotDays} Days
                      </span>
                    </div>
                    <button
                      onClick={() => setPrintVo(v)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                    >
                      View Form
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* DESK 4: FIDIC CL. 13 & FPPA REGULATIONS */}
      {activeTab === "legal" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 rounded-xl">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                FIDIC Subcontract Clause 13 &amp; Ethiopian FPPA Variation Directives
              </h3>
              <p className="text-xs text-slate-500">
                Standard legal framework for variations, value engineering, and daywork rate authorizations.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="font-bold text-slate-900 dark:text-white block">
                1. FIDIC Clause 13.1 (Right to Vary)
              </span>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Variations may be initiated by the Resident Engineer or Contractor prior to the issue of the Taking-Over Certificate. Subcontractor must execute variations upon written Site Instruction (SI).
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="font-bold text-slate-900 dark:text-white block">
                2. FPPA 15% Statutory Ceiling
              </span>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Federal Public Procurement Proclamation No. 649/2009 restricts cumulative contract modifications to 15% of the original contract sum without prior endorsement by the Public Procurement Agency.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="font-bold text-slate-900 dark:text-white block">
                3. Daywork Rates &amp; Plant Hire
              </span>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Where work cannot be properly valued by measurement, Daywork schedules apply based on recorded equipment SMU machine hours and verified site labor muster sheets.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <NewVariationOrderModal
        subcontractors={subcontractors}
        projects={projects}
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
      />

      {printVo && (
        <OfficialVariationOrderPrintModal
          variation={printVo}
          isOpen={!!printVo}
          onClose={() => setPrintVo(null)}
        />
      )}

      {editVo && (
        <EditVariationOrderModal
          variation={editVo}
          isOpen={!!editVo}
          onClose={() => setEditVo(null)}
        />
      )}

      {deleteVo && (
        <DeleteVariationModal
          variation={deleteVo}
          isOpen={!!deleteVo}
          onClose={() => setDeleteVo(null)}
        />
      )}
    </div>
  );
}
