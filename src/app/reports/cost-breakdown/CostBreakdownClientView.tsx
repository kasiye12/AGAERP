"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  FileText,
  Printer,
  Filter,
  BarChart3,
  Calendar,
  Search,
  ArrowUpDown,
  TrendingUp,
  TrendingDown,
  Building2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye,
  ChevronDown,
  ChevronRight,
  Layers,
  Sparkles,
  Info,
  LayoutGrid,
  Calculator,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { CategoryGroup, CostBreakdownLineItem, CostBreakdownSummary } from "./types";
import { CANONICAL_CATEGORIES, computeSummary } from "./data";
import { CostBreakdownDrawer } from "./CostBreakdownDrawer";

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface CostBreakdownClientViewProps {
  projects?: ProjectOption[];
  companySetting?: {
    companyNameEn?: string | null;
    companyNameAm?: string | null;
    logoUrl?: string | null;
    phone?: string | null;
    email?: string | null;
    tinNumber?: string | null;
    address?: string | null;
  } | null;
}

export function CostBreakdownClientView({
  projects = [],
  companySetting,
}: CostBreakdownClientViewProps) {
  // Filter States
  const [selectedProject, setSelectedProject] = useState<string>("All Projects");
  const [selectedCategory, setSelectedCategory] = useState<string>("All categories");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Drawer inspection state
  const [selectedItem, setSelectedItem] = useState<CostBreakdownLineItem | null>(null);

  // Filter application
  const filteredGroups = useMemo(() => {
    return CANONICAL_CATEGORIES.map((group) => {
      // Category filter check
      if (selectedCategory !== "All categories") {
        if (selectedCategory === "Uncategorized" && group.id !== "uncategorized") return null;
        if (selectedCategory === "A. SUB-STRUCTURE" && group.id !== "substructure") return null;
        if (selectedCategory === "B. SUPER-STRUCTURE" && group.id !== "superstructure") return null;
      }

      // Filter items within group
      const matchingItems = group.items.filter((item) => {
        // Status filter
        if (selectedStatus !== "All" && item.status !== selectedStatus) {
          return false;
        }

        // Search Query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesMeta =
            item.itemNo.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.unit.toLowerCase().includes(q);
          const matchesLabour = item.labour.some((l) => l.trade.toLowerCase().includes(q));
          const matchesMaterial = item.material.some((m) => m.desc.toLowerCase().includes(q));
          const matchesEquipment = item.equipment.some((e) => e.desc.toLowerCase().includes(q));

          if (!matchesMeta && !matchesLabour && !matchesMaterial && !matchesEquipment) {
            return false;
          }
        }

        // Date Range
        if (startDate && item.startDate) {
          if (new Date(item.startDate) < new Date(startDate)) return false;
        }
        if (endDate && item.endDate) {
          if (new Date(item.endDate) > new Date(endDate)) return false;
        }

        return true;
      });

      if (matchingItems.length === 0 && (searchQuery.trim() || selectedStatus !== "All")) {
        return null;
      }

      const rev = matchingItems.reduce((acc, i) => acc + i.revenue, 0);
      const bud = matchingItems.reduce((acc, i) => acc + i.totalBudget, 0);
      const pl = rev - bud;
      const margin = rev > 0 ? (pl / rev) * 100 : 0;

      return {
        ...group,
        totalRevenue: rev,
        totalBudget: bud,
        totalPl: pl,
        marginPercent: Number(margin.toFixed(1)),
        items: matchingItems,
      };
    }).filter(Boolean) as CategoryGroup[];
  }, [selectedCategory, selectedStatus, searchQuery, startDate, endDate]);

  // Overall Summary
  const summary: CostBreakdownSummary = useMemo(() => {
    return computeSummary(filteredGroups);
  }, [filteredGroups]);

  // Export CSV / Excel
  const handleExportExcel = () => {
    const headers = [
      "Category",
      "Item No.",
      "Description",
      "Unit",
      "Rate (ETB)",
      "Qty",
      "Revenue (ETB)",
      "Duration (Days)",
      "Start Date",
      "End Date",
      // Labour (5)
      "Labour Trade",
      "Labour No.",
      "Labour Hours",
      "Labour Wage (ETB)",
      "Labour Amount (ETB)",
      // Material (4)
      "Material Desc",
      "Material Unit",
      "Material Qty",
      "Material Rate (ETB)",
      // Equipment (6)
      "Equipment Desc",
      "Equipment Days",
      "Equipment No.",
      "Equipment Hours",
      "Equipment Rate (ETB)",
      "Equipment Amount (ETB)",
      // Financial Summary (4)
      "Total Budget (ETB)",
      "P/L (ETB)",
      "Profit %",
      "Status",
    ];

    const rows: string[] = [];

    filteredGroups.forEach((group) => {
      // Group header row
      rows.push(
        [
          `"[CATEGORY: ${group.title}]"`,
          "",
          "",
          "",
          "",
          "",
          `"Rev: ${group.totalRevenue.toFixed(2)}"`,
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          `"Bud: ${group.totalBudget.toFixed(2)}"`,
          `"P/L: ${group.totalPl.toFixed(2)}"`,
          `"${group.marginPercent}%"`,
          "",
        ].join(",")
      );

      group.items.forEach((item) => {
        const rowCount = Math.max(
          1,
          item.labour.length,
          item.material.length,
          item.equipment.length
        );

        for (let r = 0; r < rowCount; r++) {
          const l = item.labour[r] || null;
          const m = item.material[r] || null;
          const e = item.equipment[r] || null;

          const catCol = r === 0 ? `"${item.category}"` : '""';
          const itemNoCol = r === 0 ? `"${item.itemNo}"` : '""';
          const descCol = r === 0 ? `"${item.description.replace(/"/g, '""')}"` : '""';
          const unitCol = r === 0 ? `"${item.unit}"` : '""';
          const rateCol = r === 0 ? item.rate.toFixed(2) : '""';
          const qtyCol = r === 0 ? item.qty.toFixed(2) : '""';
          const revCol = r === 0 ? item.revenue.toFixed(2) : '""';
          const durCol = r === 0 ? (item.duration ? item.duration.toString() : '"-"') : '""';
          const startCol = r === 0 ? `"${item.startDate || "-"}"` : '""';
          const endCol = r === 0 ? `"${item.endDate || "-"}"` : '""';

          // Labour
          const lTrade = l ? `"${l.trade}"` : '"-"';
          const lNo = l && l.no !== null ? l.no.toFixed(1) : '"-"';
          const lHrs = l && l.hours !== null ? l.hours.toFixed(1) : '"-"';
          const lWage = l && l.wage !== null ? l.wage.toFixed(2) : '"-"';
          const lAmt = l && l.amount !== null ? l.amount.toFixed(2) : '"-"';

          // Material
          const mDesc = m ? `"${m.desc}"` : '"-"';
          const mUnit = m && m.unit ? `"${m.unit}"` : '"-"';
          const mQty = m && m.qty !== null ? m.qty.toFixed(2) : '"-"';
          const mRate = m && m.rate !== null ? m.rate.toFixed(2) : '"-"';

          // Equipment
          const eDesc = e ? `"${e.desc}"` : '"-"';
          const eDays = e && e.days !== null ? e.days.toFixed(1) : '"-"';
          const eNo = e && e.no !== null ? e.no.toString() : '"-"';
          const eHrs = e && e.hours !== null ? e.hours.toFixed(1) : '"-"';
          const eRate = e && e.rate !== null ? e.rate.toFixed(2) : '"-"';
          const eAmt = e && e.amount !== null ? e.amount.toFixed(2) : '"-"';

          // Summary
          const budCol = r === 0 ? item.totalBudget.toFixed(2) : '""';
          const plCol = r === 0 ? item.pl.toFixed(2) : '""';
          const pctCol = r === 0 ? `"${item.marginPercent}%"` : '""';
          const statusCol = r === 0 ? `"${item.status}"` : '""';

          rows.push(
            [
              catCol,
              itemNoCol,
              descCol,
              unitCol,
              rateCol,
              qtyCol,
              revCol,
              durCol,
              startCol,
              endCol,
              lTrade,
              lNo,
              lHrs,
              lWage,
              lAmt,
              mDesc,
              mUnit,
              mQty,
              mRate,
              eDesc,
              eDays,
              eNo,
              eHrs,
              eRate,
              eAmt,
              budCol,
              plCol,
              pctCol,
              statusCol,
            ].join(",")
          );
        }
      });
    });

    // Grand total row
    rows.push(
      [
        '"GRAND TOTAL:"',
        "",
        "",
        "",
        "",
        "",
        `"${summary.totalRevenue.toFixed(2)}"`,
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        `"${summary.totalBudget.toFixed(2)}"`,
        `"${summary.totalPl.toFixed(2)}"`,
        `"${summary.marginPercent}%"`,
        `"${summary.status}"`,
      ].join(",")
    );

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `30_Column_Cost_Breakdown_Report_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-3 sm:p-4 md:p-6 lg:p-8 space-y-6">
      {/* REPORTS SUITE NAVIGATION TABS */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl px-3 py-1.5 shadow-2xs overflow-x-auto print:hidden">
        <nav className="flex space-x-2 text-xs font-semibold">
          <Link
            href="/reports"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <BarChart3 className="w-3.5 h-3.5 text-slate-400" />
            <span>Reports Hub</span>
          </Link>
          <Link
            href="/reports/smart-list"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
            <span>Smart List Reports</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              Axolon
            </span>
          </Link>
          <Link
            href="/reports/cost-breakdown"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 shadow-2xs"
          >
            <Calculator className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>30-Col Cost Breakdown</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-200 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
              BOQ
            </span>
          </Link>
          <Link
            href="/reports/scheduled"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <span>Scheduled Reports</span>
          </Link>
        </nav>
      </div>

      {/* 1. TOP HEADER & EXPORT ACTIONS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800 print:hidden">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                30-Column Budget &amp; Cost Breakdown Report
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                Engineering Standard
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unit Rate BOQ vs Labour, Material &amp; Equipment Resource Cost Breakdown with Profitability Analysis
            </p>
          </div>
        </div>

        {/* Action Buttons: Excel, PDF, Print */}
        <div className="flex items-center gap-2 self-start lg:self-center">
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel</span>
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>PDF</span>
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-slate-800 hover:bg-slate-900 text-white dark:bg-slate-700 dark:hover:bg-slate-600 shadow-xs transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* 2. OFFICIAL LETTERHEAD BANNER (PRINT & ON-SCREEN HEADER) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-red-600 to-blue-700 flex items-center justify-center text-white shadow-md p-2 shrink-0">
              {companySetting?.logoUrl ? (
                <img
                  src={companySetting.logoUrl}
                  alt="Company Logo"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="text-center font-black tracking-tighter">
                  <div className="text-lg leading-none">TNT</div>
                  <div className="text-[9px] tracking-widest leading-none mt-0.5">PLC</div>
                </div>
              )}
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight font-serif">
                {companySetting?.companyNameEn || "TNT Construction and Trading"}
              </h2>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                General Contractor &amp; Engineering Services
              </p>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                +251-911-653-212 | info@tnt-constructions.com | Addis Ababa, Ethiopia | TIN:{" "}
                {companySetting?.tinNumber || "000000000"}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-800 pt-3 sm:pt-0 sm:pl-4 space-y-0.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide">
              Official Engineering Cost Breakdown
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              Project: <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedProject}</span>
            </div>
            <div className="text-[11px] text-slate-500 font-mono">
              Date: <span className="font-semibold text-slate-800 dark:text-slate-200">{new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. TOP CONTROL FILTERS BAR (EXACT MATCH TO SCREENSHOT) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs print:hidden space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 items-center">
          {/* Project Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Project
            </label>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All Projects">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
              {projects.length === 0 && (
                <>
                  <option value="Addis Ababa Corridor Development – Megenagna Bus & Taxi Terminal">
                    Addis Ababa Corridor Development – Megenagna
                  </option>
                  <option value="Awash Bridge Construction">Awash Bridge Construction</option>
                  <option value="Bole Lemi Industrial Park Phase II">Bole Lemi Industrial Park</option>
                </>
              )}
            </select>
          </div>

          {/* Category Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All categories">All categories</option>
              <option value="Uncategorized">Uncategorized</option>
              <option value="A. SUB-STRUCTURE">A. SUB-STRUCTURE</option>
              <option value="B. SUPER-STRUCTURE">B. SUPER-STRUCTURE</option>
            </select>
          </div>

          {/* Status Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Status Filter
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">All</option>
              <option value="PROFIT">PROFIT</option>
              <option value="LOSS">LOSS</option>
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="dd/mm/yyyy"
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="dd/mm/yyyy"
              className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Filter Action Button */}
          <div className="pt-5">
            <button
              onClick={() => {
                // Triggers refresh / re-evaluation
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 transition-colors"
            >
              <Filter className="w-4 h-4" />
              <span>Apply Filters</span>
            </button>
          </div>
        </div>

        {/* Live Search and Reset */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items, materials, labour, equipment..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              Showing <strong>{summary.itemCount}</strong> items (<strong>{summary.profitCount}</strong> Profit,{" "}
              <strong>{summary.lossCount}</strong> Loss)
            </span>
            {(selectedCategory !== "All categories" ||
              selectedStatus !== "All" ||
              searchQuery ||
              startDate ||
              endDate) && (
              <button
                onClick={() => {
                  setSelectedCategory("All categories");
                  setSelectedStatus("All");
                  setSearchQuery("");
                  setStartDate("");
                  setEndDate("");
                }}
                className="text-blue-600 dark:text-blue-400 hover:underline font-semibold"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. MASTER 30-COLUMN MULTI-LEVEL TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px] whitespace-nowrap">
            {/* TIER 1 & TIER 2 HEADER */}
            <thead>
              {/* TIER 1 HEADER: HIGH-LEVEL COLUMN CATEGORIES */}
              <tr className="text-white text-center font-bold uppercase tracking-wider select-none">
                {/* 10 BASE BOQ COLUMNS */}
                <th
                  colSpan={10}
                  className="bg-blue-700 dark:bg-blue-800 py-2.5 px-3 border-r border-blue-600 text-left text-xs"
                >
                  Bill of Quantities (BOQ) Metadata &amp; Contract Revenue
                </th>

                {/* 5 LABOUR BREAKDOWN COLUMNS */}
                <th
                  colSpan={5}
                  className="bg-sky-600 dark:bg-sky-700 py-2.5 px-3 border-r border-sky-500 text-xs"
                >
                  LABOUR
                </th>

                {/* 4 MATERIAL BREAKDOWN COLUMNS */}
                <th
                  colSpan={4}
                  className="bg-amber-600 dark:bg-amber-700 py-2.5 px-3 border-r border-amber-500 text-xs"
                >
                  MATERIAL
                </th>

                {/* 6 EQUIPMENT BREAKDOWN COLUMNS */}
                <th
                  colSpan={6}
                  className="bg-slate-600 dark:bg-slate-700 py-2.5 px-3 border-r border-slate-500 text-xs"
                >
                  EQUIPMENT
                </th>

                {/* 4 FINANCIAL SUMMARY COLUMNS */}
                <th
                  colSpan={4}
                  className="bg-slate-900 dark:bg-slate-950 py-2.5 px-3 text-xs"
                >
                  FINANCIAL SUMMARY
                </th>
              </tr>

              {/* TIER 2 HEADER: INDIVIDUAL 29/30 COLUMN LABELS */}
              <tr className="bg-blue-800 dark:bg-blue-900 text-white font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-300 dark:border-slate-700">
                {/* Base BOQ (10) */}
                <th className="py-2 px-2 text-center border-r border-blue-700 w-10">Cat</th>
                <th className="py-2 px-2 text-center border-r border-blue-700 w-14">Item No.</th>
                <th className="py-2 px-3 text-left border-r border-blue-700 min-w-[280px]">
                  DESCRIPTION
                </th>
                <th className="py-2 px-2 text-center border-r border-blue-700 w-12">Unit</th>
                <th className="py-2 px-2 text-right border-r border-blue-700 w-16">Rate</th>
                <th className="py-2 px-2 text-right border-r border-blue-700 w-18">Qty</th>
                <th className="py-2 px-2.5 text-right border-r border-blue-700 w-24">REVENUE</th>
                <th className="py-2 px-2 text-center border-r border-blue-700 w-12">Dur</th>
                <th className="py-2 px-2 text-center border-r border-blue-700 w-20">Start</th>
                <th className="py-2 px-2 text-center border-r border-blue-700 w-20">End</th>

                {/* LABOUR Sub-Columns (5) */}
                <th className="bg-sky-700 py-2 px-2 text-left border-r border-sky-600 min-w-[130px]">
                  TRADE
                </th>
                <th className="bg-sky-700 py-2 px-2 text-right border-r border-sky-600 w-12">NO.</th>
                <th className="bg-sky-700 py-2 px-2 text-right border-r border-sky-600 w-14">
                  HOURS
                </th>
                <th className="bg-sky-700 py-2 px-2 text-right border-r border-sky-600 w-16">
                  WAGE
                </th>
                <th className="bg-sky-700 py-2 px-2.5 text-right border-r border-sky-600 w-20">
                  AMOUNT
                </th>

                {/* MATERIAL Sub-Columns (4) */}
                <th className="bg-amber-700 py-2 px-2 text-left border-r border-amber-600 min-w-[170px]">
                  Desc
                </th>
                <th className="bg-amber-700 py-2 px-2 text-center border-r border-amber-600 w-12">
                  Unit
                </th>
                <th className="bg-amber-700 py-2 px-2 text-right border-r border-amber-600 w-16">
                  QTY
                </th>
                <th className="bg-amber-700 py-2 px-2 text-right border-r border-amber-600 w-16">
                  RATE
                </th>

                {/* EQUIPMENT Sub-Columns (6) */}
                <th className="bg-slate-700 py-2 px-2 text-left border-r border-slate-600 min-w-[140px]">
                  DESC
                </th>
                <th className="bg-slate-700 py-2 px-2 text-right border-r border-slate-600 w-12">
                  DAYS
                </th>
                <th className="bg-slate-700 py-2 px-2 text-center border-r border-slate-600 w-10">
                  NO.
                </th>
                <th className="bg-slate-700 py-2 px-2 text-right border-r border-slate-600 w-14">
                  HOURS
                </th>
                <th className="bg-slate-700 py-2 px-2 text-right border-r border-slate-600 w-16">
                  RATE
                </th>
                <th className="bg-slate-700 py-2 px-2.5 text-right border-r border-slate-600 w-20">
                  AMOUNT
                </th>

                {/* FINANCIAL SUMMARY Sub-Columns (4) */}
                <th className="bg-slate-900 py-2 px-2.5 text-right border-r border-slate-800 w-24">
                  TOTAL BUDGET
                </th>
                <th className="bg-slate-900 py-2 px-2.5 text-right border-r border-slate-800 w-24">
                  P/L
                </th>
                <th className="bg-slate-900 py-2 px-2 text-right border-r border-slate-800 w-14">
                  %
                </th>
                <th className="bg-slate-900 py-2 px-2 text-center w-20">STATUS</th>
              </tr>
            </thead>

            {/* TABLE BODY WITH CATEGORY SECTIONS */}
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredGroups.map((group) => (
                <React.Fragment key={group.id}>
                  {/* CATEGORY BAND BANNER (EXACT MATCH TO PDF/IMAGE) */}
                  <tr className="bg-slate-100 dark:bg-slate-800/90 font-bold border-t-2 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100">
                    <td colSpan={29} className="py-2 px-4 text-xs tracking-wide">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>{group.title}</span>
                        </div>
                        <div className="flex items-center gap-4 text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                          <span>
                            Rev:{" "}
                            <strong className="text-slate-900 dark:text-white">
                              {group.totalRevenue.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </strong>
                          </span>
                          <span>|</span>
                          <span>
                            Bud:{" "}
                            <strong className="text-slate-900 dark:text-white">
                              {group.totalBudget.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </strong>
                          </span>
                          <span>|</span>
                          <span
                            className={group.totalPl >= 0 ? "text-emerald-600" : "text-rose-600"}
                          >
                            P/L: {group.totalPl.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            ({group.marginPercent}%)
                          </span>
                        </div>
                      </div>
                    </td>
                  </tr>

                  {/* LINE ITEMS FOR THIS CATEGORY */}
                  {group.items.map((item, itemIdx) => {
                    const rowCount = Math.max(
                      1,
                      item.labour.length,
                      item.material.length,
                      item.equipment.length
                    );

                    return (
                      <React.Fragment key={item.id}>
                        {Array.from({ length: rowCount }).map((_, rIdx) => {
                          const l = item.labour[rIdx] || null;
                          const m = item.material[rIdx] || null;
                          const e = item.equipment[rIdx] || null;
                          const isFirstRow = rIdx === 0;

                          return (
                            <tr
                              key={`${item.id}-r${rIdx}`}
                              onClick={() => setSelectedItem(item)}
                              className={`cursor-pointer transition-colors ${
                                isFirstRow
                                  ? itemIdx % 2 === 0
                                    ? "bg-white dark:bg-slate-900 hover:bg-blue-50/40 dark:hover:bg-slate-800/60"
                                    : "bg-slate-50/40 dark:bg-slate-900/40 hover:bg-blue-50/40 dark:hover:bg-slate-800/60"
                                  : "bg-white dark:bg-slate-900 hover:bg-blue-50/40 dark:hover:bg-slate-800/60"
                              } ${rIdx === rowCount - 1 ? "border-b border-slate-200 dark:border-slate-800" : "border-b border-slate-100 dark:border-slate-800/50"}`}
                            >
                              {/* 1. Cat */}
                              <td className="py-1.5 px-2 text-center text-slate-500 font-mono">
                                {isFirstRow ? item.category || "-" : ""}
                              </td>

                              {/* 2. Item No. */}
                              <td className="py-1.5 px-2 text-center font-bold text-slate-800 dark:text-slate-200 font-mono">
                                {isFirstRow ? item.itemNo : ""}
                              </td>

                              {/* 3. DESCRIPTION */}
                              <td className="py-1.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                                {isFirstRow ? item.description : ""}
                              </td>

                              {/* 4. Unit */}
                              <td className="py-1.5 px-2 text-center text-slate-600 dark:text-slate-400 font-mono">
                                {isFirstRow ? item.unit : ""}
                              </td>

                              {/* 5. Rate */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-700 dark:text-slate-300">
                                {isFirstRow
                                  ? item.rate.toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })
                                  : ""}
                              </td>

                              {/* 6. Qty */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-700 dark:text-slate-300">
                                {isFirstRow
                                  ? item.qty.toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })
                                  : ""}
                              </td>

                              {/* 7. REVENUE */}
                              <td className="py-1.5 px-2.5 text-right font-mono font-bold text-slate-900 dark:text-slate-100 bg-blue-50/30 dark:bg-blue-950/20">
                                {isFirstRow
                                  ? item.revenue.toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })
                                  : ""}
                              </td>

                              {/* 8. Dur */}
                              <td className="py-1.5 px-2 text-center font-mono text-slate-500">
                                {isFirstRow ? item.duration ?? "-" : ""}
                              </td>

                              {/* 9. Start */}
                              <td className="py-1.5 px-2 text-center font-mono text-slate-500">
                                {isFirstRow ? item.startDate ?? "-" : ""}
                              </td>

                              {/* 10. End */}
                              <td className="py-1.5 px-2 text-center font-mono text-slate-500">
                                {isFirstRow ? item.endDate ?? "-" : ""}
                              </td>

                              {/* --- LABOUR (5 COLUMNS) --- */}
                              {/* 11. TRADE */}
                              <td className="py-1.5 px-2 text-left text-slate-700 dark:text-slate-300 font-medium">
                                {l ? l.trade : "-"}
                              </td>
                              {/* 12. NO. */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                {l && l.no !== null ? l.no.toFixed(1) : "-"}
                              </td>
                              {/* 13. HOURS */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                {l && l.hours !== null
                                  ? l.hours.toLocaleString(undefined, { minimumFractionDigits: 1 })
                                  : "-"}
                              </td>
                              {/* 14. WAGE */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                {l && l.wage !== null
                                  ? l.wage.toLocaleString(undefined, { minimumFractionDigits: 2 })
                                  : "-"}
                              </td>
                              {/* 15. AMOUNT */}
                              <td className="py-1.5 px-2.5 text-right font-mono text-slate-800 dark:text-slate-200">
                                {l && l.amount !== null
                                  ? l.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })
                                  : "-"}
                              </td>

                              {/* --- MATERIAL (4 COLUMNS) --- */}
                              {/* 16. Desc */}
                              <td className="py-1.5 px-2 text-left text-slate-700 dark:text-slate-300 font-medium">
                                {m ? m.desc : "-"}
                              </td>
                              {/* 17. Unit */}
                              <td className="py-1.5 px-2 text-center font-mono text-slate-500">
                                {m ? m.unit ?? "-" : "-"}
                              </td>
                              {/* 18. QTY */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                {m && m.qty !== null
                                  ? m.qty.toLocaleString(undefined, { maximumFractionDigits: 2 })
                                  : "-"}
                              </td>
                              {/* 19. RATE */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                {m && m.rate !== null
                                  ? m.rate.toLocaleString(undefined, { minimumFractionDigits: 2 })
                                  : "-"}
                              </td>

                              {/* --- EQUIPMENT (6 COLUMNS) --- */}
                              {/* 20. DESC */}
                              <td className="py-1.5 px-2 text-left text-slate-700 dark:text-slate-300 font-medium">
                                {e ? e.desc : "-"}
                              </td>
                              {/* 21. DAYS */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                {e && e.days !== null ? e.days.toFixed(1) : "-"}
                              </td>
                              {/* 22. NO. */}
                              <td className="py-1.5 px-2 text-center font-mono text-slate-600 dark:text-slate-400">
                                {e && e.no !== null ? e.no : "-"}
                              </td>
                              {/* 23. HOURS */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                {e && e.hours !== null
                                  ? e.hours.toLocaleString(undefined, { minimumFractionDigits: 1 })
                                  : "-"}
                              </td>
                              {/* 24. RATE */}
                              <td className="py-1.5 px-2 text-right font-mono text-slate-600 dark:text-slate-400">
                                {e && e.rate !== null
                                  ? e.rate.toLocaleString(undefined, { minimumFractionDigits: 2 })
                                  : "-"}
                              </td>
                              {/* 25. AMOUNT */}
                              <td className="py-1.5 px-2.5 text-right font-mono text-slate-800 dark:text-slate-200">
                                {e && e.amount !== null
                                  ? e.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })
                                  : "-"}
                              </td>

                              {/* --- FINANCIAL SUMMARY (4 COLUMNS) --- */}
                              {/* 26. TOTAL BUDGET */}
                              <td className="py-1.5 px-2.5 text-right font-mono font-bold text-slate-900 dark:text-slate-100 bg-slate-100/50 dark:bg-slate-800/40">
                                {isFirstRow
                                  ? item.totalBudget.toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })
                                  : ""}
                              </td>

                              {/* 27. P/L */}
                              <td
                                className={`py-1.5 px-2.5 text-right font-mono font-bold ${
                                  isFirstRow
                                    ? item.pl >= 0
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : "text-rose-600 dark:text-rose-400"
                                    : ""
                                }`}
                              >
                                {isFirstRow
                                  ? item.pl.toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })
                                  : ""}
                              </td>

                              {/* 28. % */}
                              <td
                                className={`py-1.5 px-2 text-right font-mono font-semibold ${
                                  isFirstRow
                                    ? item.pl >= 0
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : "text-rose-600 dark:text-rose-400"
                                    : ""
                                }`}
                              >
                                {isFirstRow ? `${item.marginPercent}%` : ""}
                              </td>

                              {/* 29. STATUS */}
                              <td className="py-1.5 px-2 text-center">
                                {isFirstRow && (
                                  <span
                                    className={`inline-block px-2 py-0.5 text-[9px] font-black rounded-md tracking-wider ${
                                      item.status === "PROFIT"
                                        ? "bg-emerald-600 text-white"
                                        : "bg-rose-600 text-white"
                                    }`}
                                  >
                                    {item.status}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>

            {/* GRAND TOTAL ROW (EXACT VALUES & STYLING MATCH TO SCREENSHOT & PDF) */}
            <tfoot>
              <tr className="bg-slate-900 dark:bg-black text-white font-black text-xs border-t-2 border-slate-700">
                <td colSpan={6} className="py-3 px-4 text-right tracking-wider uppercase font-sans">
                  GRAND TOTAL:
                </td>
                {/* GRAND TOTAL REVENUE */}
                <td className="py-3 px-2.5 text-right font-mono text-emerald-400 text-xs">
                  {summary.totalRevenue.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                {/* Blank middle span for duration, dates, resources (18 cols) */}
                <td colSpan={18} className="py-3 px-2 text-center text-slate-500 font-normal">
                  TNT Master Cost Control • 30-Column Matrix Summary
                </td>
                {/* TOTAL BUDGET */}
                <td className="py-3 px-2.5 text-right font-mono text-slate-200 text-xs">
                  {summary.totalBudget.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                {/* P/L */}
                <td
                  className={`py-3 px-2.5 text-right font-mono text-xs ${
                    summary.totalPl >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {summary.totalPl.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                {/* % */}
                <td className="py-3 px-2 text-right font-mono text-emerald-400 text-xs">
                  {summary.marginPercent}%
                </td>
                {/* STATUS BADGE */}
                <td className="py-3 px-2 text-center">
                  <span
                    className={`inline-block px-2.5 py-0.5 text-[9px] font-black rounded-md tracking-wider ${
                      summary.status === "PROFIT"
                        ? "bg-emerald-600 text-white"
                        : "bg-rose-600 text-white"
                    }`}
                  >
                    {summary.status}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* BOTTOM METRIC SUMMARY BANNER */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-500 shrink-0" />
            <span>
              Tip: Click on any row in the table to open the detailed Resource Cost Breakdown Drawer.
            </span>
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Generated by TNT Construction and Trading CMS • ISO 9001:2015 Compliant
          </div>
        </div>
      </div>

      {/* 5. SLIDE-OVER DRILLDOWN DRAWER */}
      {selectedItem && (
        <CostBreakdownDrawer item={selectedItem} onClose={() => setSelectedItem(null)} />
      )}
    </div>
  );
}
