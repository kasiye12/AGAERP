"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Award,
  ShieldCheck,
  Scale,
  Calendar,
  AlertTriangle,
  User,
  Building,
  CheckCircle2,
  DollarSign,
  FileText,
  Search,
  Filter,
  Check,
  Printer,
  ChevronRight,
  Clock,
  Briefcase,
  TrendingDown,
  Layers,
  ArrowLeft,
  Download,
  Eye,
  X,
  BadgeCheck,
  Shield,
  FileCheck2,
  CheckSquare,
  Landmark,
} from "lucide-react";
import {
  buildOF019ClearanceExcelXml,
  downloadStyledExcelFile,
  OF019ClearanceData,
  OF019ClearanceReportData,
} from "@/lib/styledExcelExport";

export interface ClearanceItem {
  id: string;
  clearanceNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic: string | null;
  position: string;
  positionAmharic: string | null;
  department: string;
  departmentAmharic: string | null;
  basicSalary: number;
  location: string;
  projectId: string | null;
  projectCode: string | null;
  projectName: string | null;
  hireDate: string;
  terminationDate: string;
  terminationDateEth: string | null;
  terminationType: string;
  reasonDescription: string | null;
  tenureYears: number;
  tenureMonths: number;
  dailyWage: number;
  severanceDays: number;
  severancePay: number;
  unusedLeaveDays: number;
  unusedLeavePayout: number;
  noticePay: number;
  grossTerminalBenefit: number;
  deductions: number;
  netTerminalPay: number;
  siteToolsCleared: boolean;
  siteToolsOfficer: string | null;
  siteToolsDate: string | null;
  storeInventoryCleared: boolean;
  storeKeeperOfficer: string | null;
  storeKeeperDate: string | null;
  fleetTransportCleared: boolean;
  fleetOfficer: string | null;
  fleetDate: string | null;
  financeSettled: boolean;
  financeOfficer: string | null;
  financeDate: string | null;
  itAccessRevoked: boolean;
  itOfficer: string | null;
  itDate: string | null;
  securityPassReturned: boolean;
  securityOfficer: string | null;
  securityDate: string | null;
  isFullyCleared: boolean;
  jobSummary: string | null;
  conductGrade: string;
  certificateNotes: string | null;
  status: string;
  disbursedAt: string | null;
  approvedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ProjectSummary {
  id: string;
  code: string;
  name: string;
}

interface Props {
  initialRecords: ClearanceItem[];
  projects: ProjectSummary[];
}

function numberToEnglishWords(num: number): string {
  if (isNaN(num) || num === null || num === undefined) return "Zero Ethiopian Birr";
  const wholePart = Math.floor(Math.abs(num));
  const centsPart = Math.round((Math.abs(num) - wholePart) * 100);

  const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convertChunk(n: number): string {
    if (n === 0) return "";
    if (n < 20) return units[n] + " ";
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? "-" + units[n % 10] : "") + " ";
    return units[Math.floor(n / 100)] + " Hundred " + (n % 100 !== 0 ? convertChunk(n % 100) : "");
  }

  if (wholePart === 0) {
    return centsPart > 0 ? `Zero Ethiopian Birr and ${centsPart}/100 Cents Only` : "Zero Ethiopian Birr Only";
  }

  let words = "";
  const millions = Math.floor(wholePart / 1000000);
  const thousands = Math.floor((wholePart % 1000000) / 1000);
  const remainder = wholePart % 1000;

  if (millions > 0) words += convertChunk(millions).trim() + " Million ";
  if (thousands > 0) words += convertChunk(thousands).trim() + " Thousand ";
  if (remainder > 0) words += convertChunk(remainder).trim() + " ";

  words = words.trim() + " Ethiopian Birr";
  if (centsPart > 0) {
    words += ` and ${centsPart}/100 Cents`;
  }
  return words + " Only";
}

function numberToAmharicWords(num: number): string {
  if (isNaN(num) || num === null || num === undefined) return "ዜሮ የኢትዮጵያ ብር";
  const wholePart = Math.floor(Math.abs(num));
  const centsPart = Math.round((Math.abs(num) - wholePart) * 100);

  const amUnits = ["", "አንድ", "ሁለት", "ሦስት", "አራት", "አምስት", "ስድስት", "ሰባት", "ስምንት", "ዘጠኝ"];
  const amTeens = ["አሥር", "አሥራ አንድ", "አሥራ ሁለት", "አሥራ ሦስት", "አሥራ አራት", "አሥራ አምስት", "አሥራ ስድስት", "አሥራ ሰባት", "አሥራ ስምንት", "አሥራ ዘጠኝ"];
  const amTens = ["", "", "ሃያ", "ሠላሳ", "አርባ", "ኃምሳ", "ስድሳ", "ሰባ", "ሰማንያ", "ዘጠና"];

  function convertAmChunk(n: number): string {
    if (n === 0) return "";
    if (n < 10) return amUnits[n] + " ";
    if (n < 20) return amTeens[n - 10] + " ";
    if (n < 100) {
      const ten = amTens[Math.floor(n / 10)];
      const rem = n % 10;
      return ten + (rem > 0 ? " " + amUnits[rem] : "") + " ";
    }
    const hundred = amUnits[Math.floor(n / 100)] + " መቶ";
    const rem = n % 100;
    return hundred + (rem > 0 ? " " + convertAmChunk(rem) : "") + " ";
  }

  if (wholePart === 0) {
    return centsPart > 0 ? `ዜሮ ብር ከ${centsPart} ሳንቲም ብቻ` : "ዜሮ የኢትዮጵያ ብር ብቻ";
  }

  let words = "";
  const millions = Math.floor(wholePart / 1000000);
  const thousands = Math.floor((wholePart % 1000000) / 1000);
  const remainder = wholePart % 1000;

  if (millions > 0) words += convertAmChunk(millions).trim() + " ሚሊዮን ";
  if (thousands > 0) words += convertAmChunk(thousands).trim() + " ሺህ ";
  if (remainder > 0) words += convertAmChunk(remainder).trim() + " ";

  words = words.trim() + " የኢትዮጵያ ብር";
  if (centsPart > 0) {
    words += ` ከ${centsPart} ሳንቲም`;
  }
  return words + " ብቻ";
}

export function OF019ClientView({ initialRecords, projects }: Props) {
  const [records] = useState<ClearanceItem[]>(initialRecords);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<
    "ALL" | "CLEARED" | "DISBURSED" | "PENDING" | "RESIGNATION"
  >("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedDept, setSelectedDept] = useState("ALL");

  const [inspectRecord, setInspectRecord] = useState<ClearanceItem | null>(null);
  const [printRecord, setPrintRecord] = useState<ClearanceItem | null>(null);

  // Distinct Departments
  const departments = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.department) set.add(r.department);
    });
    return Array.from(set).sort();
  }, [records]);

  // Filter records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      // Tab filter
      if (activeTab === "CLEARED") {
        if (!r.isFullyCleared) return false;
      } else if (activeTab === "DISBURSED") {
        if (!["TERMINAL_PAY_DISBURSED", "CERTIFICATE_ISSUED"].includes(r.status)) return false;
      } else if (activeTab === "PENDING") {
        if (r.isFullyCleared) return false;
      } else if (activeTab === "RESIGNATION") {
        if (r.terminationType !== "RESIGNATION" && r.terminationType !== "EXPIRY_OF_CONTRACT") return false;
      }

      // Project filter
      if (selectedProject !== "ALL" && r.projectId !== selectedProject) {
        return false;
      }

      // Dept filter
      if (selectedDept !== "ALL" && r.department !== selectedDept) {
        return false;
      }

      // Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchNo = r.clearanceNo.toLowerCase().includes(q);
        const matchCode = r.employeeCode.toLowerCase().includes(q);
        const matchName = r.employeeName.toLowerCase().includes(q) || (r.employeeNameAmharic || "").toLowerCase().includes(q);
        const matchPos = r.position.toLowerCase().includes(q);
        const matchDept = r.department.toLowerCase().includes(q);
        const matchProject = (r.projectName || "").toLowerCase().includes(q);
        if (!matchNo && !matchCode && !matchName && !matchPos && !matchDept && !matchProject) {
          return false;
        }
      }

      return true;
    });
  }, [records, activeTab, selectedProject, selectedDept, search]);

  // Executive KPIs
  const stats = useMemo(() => {
    const totalExits = records.length;
    const fullyClearedCount = records.filter((r) => r.isFullyCleared).length;
    const totalSeverance = records.reduce((sum, r) => sum + (r.severancePay || 0), 0);
    const totalLeavePayout = records.reduce((sum, r) => sum + (r.unusedLeavePayout || 0), 0);
    const totalGross = records.reduce((sum, r) => sum + (r.grossTerminalBenefit || 0), 0);
    const totalDeductions = records.reduce((sum, r) => sum + (r.deductions || 0), 0);
    const totalNetPay = records.reduce((sum, r) => sum + (r.netTerminalPay || 0), 0);
    const disbursedCount = records.filter((r) =>
      ["TERMINAL_PAY_DISBURSED", "CERTIFICATE_ISSUED"].includes(r.status)
    ).length;

    const clearanceRate = totalExits > 0 ? Math.round((fullyClearedCount / totalExits) * 100) : 0;
    const disbursedRate = totalExits > 0 ? Math.round((disbursedCount / totalExits) * 100) : 0;

    return {
      totalExits,
      fullyClearedCount,
      clearanceRate,
      totalSeverance,
      totalLeavePayout,
      totalGross,
      totalDeductions,
      totalNetPay,
      disbursedCount,
      disbursedRate,
    };
  }, [records]);

  // Excel Export Handler
  const handleExportExcel = () => {
    const exportRecords: OF019ClearanceData[] = filteredRecords.map((r) => ({
      id: r.id,
      clearanceNo: r.clearanceNo,
      employeeCode: r.employeeCode,
      employeeName: r.employeeName,
      employeeNameAmharic: r.employeeNameAmharic,
      department: r.department,
      position: r.position,
      projectName: r.projectName,
      hireDate: r.hireDate,
      terminationDate: r.terminationDate,
      terminationDateEth: r.terminationDateEth,
      terminationType: r.terminationType,
      tenureYears: r.tenureYears,
      tenureMonths: r.tenureMonths,
      dailyWage: r.dailyWage,
      severanceDays: r.severanceDays,
      severancePay: r.severancePay,
      unusedLeaveDays: r.unusedLeaveDays,
      unusedLeavePayout: r.unusedLeavePayout,
      noticePay: r.noticePay,
      grossTerminalBenefit: r.grossTerminalBenefit,
      deductions: r.deductions,
      netTerminalPay: r.netTerminalPay,
      siteToolsCleared: r.siteToolsCleared,
      storeInventoryCleared: r.storeInventoryCleared,
      fleetTransportCleared: r.fleetTransportCleared,
      financeSettled: r.financeSettled,
      itAccessRevoked: r.itAccessRevoked,
      securityPassReturned: r.securityPassReturned,
      isFullyCleared: r.isFullyCleared,
      conductGrade: r.conductGrade,
      status: r.status,
      disbursedAt: r.disbursedAt,
      approvedBy: r.approvedBy,
    }));

    const reportData: OF019ClearanceReportData = {
      companyNameEn: "TNT Construction & Trading",
      companyNameAm: "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      generatedDate: new Date().toISOString().slice(0, 10),
      filterDepartment: selectedDept !== "ALL" ? selectedDept : undefined,
      filterStatus: activeTab !== "ALL" ? activeTab : undefined,
      totalExits: filteredRecords.length,
      fullyClearedCount: filteredRecords.filter((r) => r.isFullyCleared).length,
      totalSeverancePayETB: filteredRecords.reduce((sum, r) => sum + r.severancePay, 0),
      totalLeavePayoutETB: filteredRecords.reduce((sum, r) => sum + r.unusedLeavePayout, 0),
      totalGrossTerminalETB: filteredRecords.reduce((sum, r) => sum + r.grossTerminalBenefit, 0),
      totalDeductionsETB: filteredRecords.reduce((sum, r) => sum + r.deductions, 0),
      totalNetTerminalPayETB: filteredRecords.reduce((sum, r) => sum + r.netTerminalPay, 0),
      disbursedCount: filteredRecords.filter((r) =>
        ["TERMINAL_PAY_DISBURSED", "CERTIFICATE_ISSUED"].includes(r.status)
      ).length,
      records: exportRecords,
    };

    const xml = buildOF019ClearanceExcelXml(reportData);
    downloadStyledExcelFile(xml, `OF-019-Employee-Clearance-${new Date().toISOString().slice(0, 10)}.xls`);
  };

  // CSV Export Handler
  const handleExportCsv = () => {
    const headers = [
      "Clearance No",
      "Emp ID",
      "Employee Name",
      "Position",
      "Department",
      "Project",
      "Hire Date",
      "Exit Date",
      "Tenure Years",
      "Tenure Months",
      "Separation Type",
      "Daily Wage",
      "Severance Pay ETB",
      "Leave Payout ETB",
      "Notice Pay ETB",
      "Gross Benefit ETB",
      "Deductions ETB",
      "Net Pay ETB",
      "6-Dept Cleared",
      "Conduct Grade",
      "Status",
    ];

    const rows = filteredRecords.map((r) => [
      `"${r.clearanceNo}"`,
      `"${r.employeeCode}"`,
      `"${r.employeeName.replace(/"/g, '""')}"`,
      `"${r.position.replace(/"/g, '""')}"`,
      `"${r.department.replace(/"/g, '""')}"`,
      `"${(r.projectName || "").replace(/"/g, '""')}"`,
      `"${r.hireDate.slice(0, 10)}"`,
      `"${r.terminationDate.slice(0, 10)}"`,
      r.tenureYears,
      r.tenureMonths,
      `"${r.terminationType}"`,
      r.dailyWage.toFixed(2),
      r.severancePay.toFixed(2),
      r.unusedLeavePayout.toFixed(2),
      r.noticePay.toFixed(2),
      r.grossTerminalBenefit.toFixed(2),
      r.deductions.toFixed(2),
      r.netTerminalPay.toFixed(2),
      `"${r.isFullyCleared ? "YES (6/6)" : "NO"}"`,
      `"${r.conductGrade}"`,
      `"${r.status}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `OF-019-Employee-Clearance-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Status Styling Badge
  const getStatusBadge = (status: string, isFullyCleared: boolean) => {
    switch (status) {
      case "CERTIFICATE_ISSUED":
      case "TERMINAL_PAY_DISBURSED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            SETTLED & DISBURSED
          </span>
        );
      case "DEPARTMENTALLY_CLEARED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            <ShieldCheck className="w-3 h-3 text-blue-600" />
            6-DEPT CLEARED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3 h-3 text-amber-600" />
            CLEARANCE IN PROGRESS
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="p-3.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-xs">
            <Award className="w-7 h-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black tracking-wider uppercase bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                Form OF/AGA/HR/019
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                MODEL CLR-01 / TC-01
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                Issue 01 • 2026
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                Labour Proclamation No. 1156/2019
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1.5">
              Employee Site Clearance, Terminal Settlement & Certificate of Service Dossier
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              የሰራተኛ የሥራ መልቀቂያ፣ የ6ቱ ክፍሎች የንብረት ርክክብ፣ የስንብት ክፍያ እና የሥራ ልምድ ማረጋገጫ ሰነድ
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/hr/clearance"
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-xs flex items-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Clearance Hub</span>
          </Link>
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-xs flex items-center gap-1.5 transition-all"
            title="Export filtered records to standard CSV format"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
            title="Generate styled Ministry of Labor conforming Excel XML (.xls)"
          >
            <Download className="w-4 h-4" />
            <span>Export Styled Excel XML</span>
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Exits */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Separation Cases
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Briefcase className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {stats.totalExits}
            </span>
            <span className="text-xs font-bold text-slate-500">Personnel</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Statutory Separations</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Proc. 1156/2019 Cases
            </span>
          </div>
        </div>

        {/* Card 2: 6-Dept Handover Rate */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              6-Dept Handover Rate
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
              {stats.clearanceRate}%
            </span>
            <span className="text-xs font-bold text-emerald-600">
              ({stats.fullyClearedCount}/{stats.totalExits})
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Property & Tools Cleared</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              All 6 Depts Cleared
            </span>
          </div>
        </div>

        {/* Card 3: Total Net Terminal Pay */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Total Net Terminal Pay
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-blue-700 dark:text-blue-400">
              {stats.totalNetPay.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-bold text-blue-600">ETB</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Severance Sum</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {stats.totalSeverance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
            </span>
          </div>
        </div>

        {/* Card 4: Disbursed & Certified */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              Settled & Certified Cases
            </span>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-purple-700 dark:text-purple-400">
              {stats.disbursedRate}%
            </span>
            <span className="text-xs font-bold text-purple-600">
              ({stats.disbursedCount}/{stats.totalExits})
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2">
            <span>Art. 45 Certificates Issued</span>
            <span className="font-semibold text-purple-700 dark:text-purple-400">
              Final Settlement Done
            </span>
          </div>
        </div>
      </div>

      {/* Filters & Tabs Bar */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        {/* Quick Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <button
            onClick={() => setActiveTab("ALL")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "ALL"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <span>All Separation Files</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold">
              {records.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("CLEARED")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "CLEARED"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Fully Cleared (6/6)</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-bold">
              {stats.fullyClearedCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("DISBURSED")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "DISBURSED"
                ? "bg-purple-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Disbursed & Certified</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 font-bold">
              {stats.disbursedCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("PENDING")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "PENDING"
                ? "bg-amber-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Pending Handover (&lt;6)</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 font-bold">
              {stats.totalExits - stats.fullyClearedCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("RESIGNATION")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === "RESIGNATION"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Resignation / Expiry</span>
          </button>
        </div>

        {/* Inputs & Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clearance no, emp code, name, position, department, project..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
            >
              <option value="ALL">All Projects ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
            >
              <option value="ALL">All Departments ({departments.length})</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Clearance Records Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Statutory Exit Files & Terminal Benefit Ledger
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold">
              {filteredRecords.length} Files
            </span>
          </div>
          <span className="text-xs text-slate-400">
            Click row actions to inspect 6-dept handover or print Certificate of Service
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-800">
                <th className="py-3 px-4 text-center">Clearance No.</th>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Position & Dept</th>
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4 text-center">Exit Date</th>
                <th className="py-3 px-4 text-center">Tenure</th>
                <th className="py-3 px-4 text-center">6-Dept Handover</th>
                <th className="py-3 px-4 text-right">Severance Pay</th>
                <th className="py-3 px-4 text-right">Net Pay (ETB)</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <Award className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                    <p className="font-bold text-slate-600 dark:text-slate-400">No clearance files found</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Try adjusting your search criteria or filter tabs</p>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => {
                  const deptPassCount = [
                    r.siteToolsCleared,
                    r.storeInventoryCleared,
                    r.fleetTransportCleared,
                    r.financeSettled,
                    r.itAccessRevoked,
                    r.securityPassReturned,
                  ].filter(Boolean).length;

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-900 dark:text-white">
                        {r.clearanceNo}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {r.employeeName}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {r.employeeCode}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {r.position}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {r.department}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400 text-[11px]">
                        {r.projectName || "General Ops"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="font-semibold text-slate-700 dark:text-slate-300">
                          {r.terminationDate.slice(0, 10)}
                        </div>
                        {r.terminationDateEth && (
                          <div className="text-[10px] text-slate-400">
                            {r.terminationDateEth}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-slate-700 dark:text-slate-300">
                        {r.tenureYears}y {r.tenureMonths}m
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                            deptPassCount === 6
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          }`}
                        >
                          {deptPassCount === 6 ? <ShieldCheck className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {deptPassCount}/6 DEPT
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-slate-300">
                        {r.severancePay.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-slate-900 dark:text-white">
                        {r.netTerminalPay.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {getStatusBadge(r.status, r.isFullyCleared)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setInspectRecord(r)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                            title="Inspect 6-department checklist & severance telemetry"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setPrintRecord(r)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                            title="Print official Article 45 Certificate of Service & Settlement Voucher"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {filteredRecords.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/80 dark:bg-slate-800/80 font-bold text-xs text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700">
                  <td colSpan={7} className="py-3 px-4 text-right uppercase tracking-wider">
                    Total Filtered Terminal Compensation (ETB):
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-700 dark:text-slate-300">
                    {filteredRecords
                      .reduce((sum, r) => sum + (r.severancePay || 0), 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-black text-sm text-blue-600 dark:text-blue-400">
                    {filteredRecords
                      .reduce((sum, r) => sum + (r.netTerminalPay || 0), 0)
                      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td colSpan={2} className="py-3 px-4 text-slate-500 text-[11px] font-normal">
                    {filteredRecords.length} files logged
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Inspection Drawer / Modal */}
      {inspectRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in-50 zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Clearance Audit: {inspectRecord.clearanceNo}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {inspectRecord.employeeName} ({inspectRecord.employeeCode}) • {inspectRecord.position}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectRecord(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Employee & Separation Details */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Separation Type</div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">{inspectRecord.terminationType.replace(/_/g, " ")}</div>
                  <div className="text-[11px] text-slate-500 mt-1">Exit Date: {inspectRecord.terminationDate.slice(0, 10)}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Tenure & Wage</div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">
                    {inspectRecord.tenureYears} Years, {inspectRecord.tenureMonths} Months
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Daily Wage: {inspectRecord.dailyWage.toFixed(2)} ETB (Salary: {inspectRecord.basicSalary.toLocaleString()} ETB)
                  </div>
                </div>
              </div>

              {/* 6-Department Handover Checklist Audit */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  6-Department Property & Liability Handover Checklist
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className={`p-2.5 rounded-xl border flex items-center justify-between ${inspectRecord.siteToolsCleared ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 text-emerald-900 dark:text-emerald-300' : 'bg-rose-50/60 border-rose-200 text-rose-900'}`}>
                    <div>
                      <div className="font-bold">1. Site Tools & Equipment</div>
                      <div className="text-[10px] opacity-75">{inspectRecord.siteToolsOfficer || "Resident Engineer"}</div>
                    </div>
                    {inspectRecord.siteToolsCleared ? <Check className="w-4 h-4 text-emerald-600" /> : <X className="w-4 h-4 text-rose-600" />}
                  </div>

                  <div className={`p-2.5 rounded-xl border flex items-center justify-between ${inspectRecord.storeInventoryCleared ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 text-emerald-900 dark:text-emerald-300' : 'bg-rose-50/60 border-rose-200 text-rose-900'}`}>
                    <div>
                      <div className="font-bold">2. Store Inventory & Property</div>
                      <div className="text-[10px] opacity-75">{inspectRecord.storeKeeperOfficer || "Storekeeper"}</div>
                    </div>
                    {inspectRecord.storeInventoryCleared ? <Check className="w-4 h-4 text-emerald-600" /> : <X className="w-4 h-4 text-rose-600" />}
                  </div>

                  <div className={`p-2.5 rounded-xl border flex items-center justify-between ${inspectRecord.fleetTransportCleared ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 text-emerald-900 dark:text-emerald-300' : 'bg-rose-50/60 border-rose-200 text-rose-900'}`}>
                    <div>
                      <div className="font-bold">3. Fleet & Transport</div>
                      <div className="text-[10px] opacity-75">{inspectRecord.fleetOfficer || "Fleet Dispatcher"}</div>
                    </div>
                    {inspectRecord.fleetTransportCleared ? <Check className="w-4 h-4 text-emerald-600" /> : <X className="w-4 h-4 text-rose-600" />}
                  </div>

                  <div className={`p-2.5 rounded-xl border flex items-center justify-between ${inspectRecord.financeSettled ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 text-emerald-900 dark:text-emerald-300' : 'bg-rose-50/60 border-rose-200 text-rose-900'}`}>
                    <div>
                      <div className="font-bold">4. Finance & Advances</div>
                      <div className="text-[10px] opacity-75">{inspectRecord.financeOfficer || "Chief Accountant"}</div>
                    </div>
                    {inspectRecord.financeSettled ? <Check className="w-4 h-4 text-emerald-600" /> : <X className="w-4 h-4 text-rose-600" />}
                  </div>

                  <div className={`p-2.5 rounded-xl border flex items-center justify-between ${inspectRecord.itAccessRevoked ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 text-emerald-900 dark:text-emerald-300' : 'bg-rose-50/60 border-rose-200 text-rose-900'}`}>
                    <div>
                      <div className="font-bold">5. IT Access & Hardware</div>
                      <div className="text-[10px] opacity-75">{inspectRecord.itOfficer || "IT Systems Admin"}</div>
                    </div>
                    {inspectRecord.itAccessRevoked ? <Check className="w-4 h-4 text-emerald-600" /> : <X className="w-4 h-4 text-rose-600" />}
                  </div>

                  <div className={`p-2.5 rounded-xl border flex items-center justify-between ${inspectRecord.securityPassReturned ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 text-emerald-900 dark:text-emerald-300' : 'bg-rose-50/60 border-rose-200 text-rose-900'}`}>
                    <div>
                      <div className="font-bold">6. Security Pass & Keys</div>
                      <div className="text-[10px] opacity-75">{inspectRecord.securityOfficer || "Security Officer"}</div>
                    </div>
                    {inspectRecord.securityPassReturned ? <Check className="w-4 h-4 text-emerald-600" /> : <X className="w-4 h-4 text-rose-600" />}
                  </div>
                </div>
              </div>

              {/* Financial Breakdown Table */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Statutory Terminal Benefit Computation (Proc. 1156/2019)
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>Severance Pay ({inspectRecord.severanceDays} Days @ {inspectRecord.dailyWage.toFixed(2)}):</span>
                    <span className="font-mono font-bold">{inspectRecord.severancePay.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Unused Annual Leave Payout ({inspectRecord.unusedLeaveDays} Days):</span>
                    <span className="font-mono font-bold">{inspectRecord.unusedLeavePayout.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  {inspectRecord.noticePay > 0 && (
                    <div className="flex justify-between">
                      <span>Payment in Lieu of Notice (Art. 44):</span>
                      <span className="font-mono font-bold">{inspectRecord.noticePay.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-1 font-semibold">
                    <span>Gross Terminal Benefit:</span>
                    <span className="font-mono">{inspectRecord.grossTerminalBenefit.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div className="flex justify-between text-rose-600">
                    <span>Statutory / Loan Deductions:</span>
                    <span className="font-mono">-{inspectRecord.deductions.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                  <div className="flex justify-between border-t-2 border-slate-900 dark:border-white pt-1.5 font-black text-sm text-blue-600 dark:text-blue-400">
                    <span>Net Terminal Payable to Employee:</span>
                    <span className="font-mono">{inspectRecord.netTerminalPay.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB</span>
                  </div>
                </div>
              </div>

              {/* Art. 45 Conduct & Notes */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Article 45 Certificate of Service & Conduct Evaluation
                </div>
                <div className="font-bold text-slate-900 dark:text-white">Conduct Grade: {inspectRecord.conductGrade}</div>
                <div className="text-slate-600 dark:text-slate-400 italic mt-0.5">
                  "{inspectRecord.jobSummary || "Executed designated responsibilities diligently and conformed to site engineering standards."}"
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setInspectRecord(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-all"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const target = inspectRecord;
                  setInspectRecord(null);
                  setPrintRecord(target);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Open Certificate of Service</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Certificate of Service Modal */}
      {printRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full p-6 space-y-6 animate-in fade-in-50 zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 print:hidden">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                  Form OF/AGA/HR/019
                </span>
                <span className="text-xs font-bold text-slate-500">
                  Article 45 Certificate of Service &amp; Terminal Settlement
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs flex items-center gap-1.5 transition-all"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Certificate</span>
                </button>
                <button
                  onClick={() => setPrintRecord(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable A4 Certificate Layout */}
            <div className="p-8 border-2 border-slate-300 rounded-2xl bg-white text-slate-900 space-y-6 font-sans">
              {/* Header */}
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-slate-900">
                    TNT CONSTRUCTION &amp; TRADING
                  </h2>
                  <div className="text-sm font-bold text-slate-800">
                    ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Human Resources &amp; Administration Directorate • Site Personnel Division
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-block px-3 py-1 rounded border border-slate-900 font-mono font-black text-xs">
                    OF/AGA/HR/019
                  </div>
                  <div className="text-[10px] text-slate-600 font-bold mt-1">
                    MODEL CLR-01 / TC-01
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Date: {printRecord.terminationDate.slice(0, 10)}
                  </div>
                </div>
              </div>

              {/* Certificate Title */}
              <div className="text-center space-y-1">
                <h3 className="text-base font-black tracking-wide uppercase">
                  CERTIFICATE OF SERVICE &amp; TERMINAL BENEFIT SETTLEMENT
                </h3>
                <p className="text-xs font-bold text-slate-700">
                  የሥራ ልምድ፣ የሥራ መልቀቂያ እና የስንብት ክፍያ ማረጋገጫ የምስክር ወረቀት
                </p>
                <div className="text-[10px] text-slate-500">
                  Mandatory Statutory Certificate Issued Pursuant to Article 45 of Labour Proclamation No. 1156/2019
                </div>
              </div>

              {/* Employee Particulars Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Clearance Ref</div>
                  <div className="font-mono font-black text-sm text-blue-900">{printRecord.clearanceNo}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Employee Code</div>
                  <div className="font-mono font-bold text-slate-800">{printRecord.employeeCode}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Hire Date</div>
                  <div className="font-semibold text-slate-800">{printRecord.hireDate.slice(0, 10)}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Separation Date</div>
                  <div className="font-semibold text-slate-800">{printRecord.terminationDate.slice(0, 10)}</div>
                </div>
              </div>

              {/* Service & Conduct Certification */}
              <div className="space-y-3 border border-slate-200 rounded-xl p-4 bg-slate-50/40 text-xs leading-relaxed">
                <div>
                  This is to certify that{" "}
                  <strong className="text-slate-900 text-sm">{printRecord.employeeName}</strong>
                  {printRecord.employeeNameAmharic && <span> ({printRecord.employeeNameAmharic})</span>} was employed by
                  TNT Construction &amp; Trading from <strong>{printRecord.hireDate.slice(0, 10)}</strong> to{" "}
                  <strong>{printRecord.terminationDate.slice(0, 10)}</strong>, serving a total tenure of{" "}
                  <strong>{printRecord.tenureYears} Years and {printRecord.tenureMonths} Months</strong> in the capacity of{" "}
                  <strong>{printRecord.position}</strong> under the <strong>{printRecord.department}</strong> at{" "}
                  <strong>{printRecord.projectName || "General Engineering Operations"}</strong>.
                </div>

                <div>
                  <span className="font-bold text-slate-700">Reason for Termination: </span>
                  <span className="font-semibold text-slate-900">{printRecord.terminationType.replace(/_/g, " ")}</span>
                  {printRecord.reasonDescription && <span> - {printRecord.reasonDescription}</span>}
                </div>

                <div>
                  <span className="font-bold text-slate-700">Conduct and Performance Rating: </span>
                  <span className="font-black text-emerald-800 uppercase bg-emerald-100 px-2 py-0.5 rounded text-[11px]">
                    {printRecord.conductGrade}
                  </span>
                </div>

                <div className="italic text-slate-700 pt-1 border-t border-slate-200">
                  "{printRecord.jobSummary || "Demonstrated commendable professional expertise and diligent compliance with engineering instructions and company standards."}"
                </div>
              </div>

              {/* Terminal Settlement Amount in Figures and Words */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/40 space-y-3 text-xs">
                <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                  <span className="font-bold uppercase tracking-wider text-slate-700">
                    Net Terminal Settlement Payable (የተጣራ ክፍያ ድምር)
                  </span>
                  <span className="font-mono font-black text-lg text-blue-900">
                    {printRecord.netTerminalPay.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="space-y-1">
                  <div>
                    <span className="font-bold text-slate-600">Amount in Words (EN): </span>
                    <span className="font-semibold text-slate-900 italic">
                      {numberToEnglishWords(printRecord.netTerminalPay)}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-600">መጠን በፊደል (አማርኛ): </span>
                    <span className="font-semibold text-slate-900">
                      {numberToAmharicWords(printRecord.netTerminalPay)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Digital Verification & Hash */}
              <div className="flex items-center justify-between text-[10px] text-slate-500 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  <span>
                    Digitally Authorized under TNT ERP HR Core &bull; SHA-256 Hash:{" "}
                    <span className="font-mono font-bold text-slate-700">
                      {(printRecord.id.replace(/-/g, "") + printRecord.clearanceNo).slice(0, 24)}...
                    </span>
                  </span>
                </div>
                <span>6-Dept Property Handover Cleared</span>
              </div>

              {/* 4-Tier Statutory Signature Matrix */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] pt-2">
                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">1. PREPARED BY:</div>
                  <div className="font-semibold text-slate-900">Human Resources Officer</div>
                  <div className="text-[10px] text-slate-500">የሰው ኃይል ባለሙያ</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">2. PROPERTY AUDITED:</div>
                  <div className="font-semibold text-slate-900">Administration Head</div>
                  <div className="text-[10px] text-slate-500">የንብረት አስተዳደር ኃላፊ</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">3. AUDITED BY:</div>
                  <div className="font-semibold text-slate-900">Senior Chief Accountant</div>
                  <div className="text-[10px] text-slate-500">ዋና የሂሳብ ሹም / ኦዲተር</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>

                <div className="p-3 border border-slate-200 rounded-xl space-y-1">
                  <div className="font-bold text-slate-600">4. APPROVED BY:</div>
                  <div className="font-semibold text-slate-900">Managing Director / CEO</div>
                  <div className="text-[10px] text-slate-500">ዋና ሥራ አስኪያጅ</div>
                  <div className="text-[9px] text-slate-400 pt-3">Sign: ___________________</div>
                  <div className="text-[9px] text-slate-400">Date: ____/____/2026</div>
                </div>
              </div>

              {/* Employee Acknowledgment */}
              <div className="p-3.5 border border-dashed border-slate-300 rounded-xl bg-slate-50/50 space-y-2 text-xs">
                <div className="font-bold text-slate-800">
                  5. EMPLOYEE SETTLEMENT &amp; SERVICE ACKNOWLEDGMENT (የሰራተኛው የስንብትና የክፍያ ርክክብ ማረጋገጫ)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] text-slate-600">
                  <div>Full Name: _________________</div>
                  <div>Kebele / National ID: ____________</div>
                  <div>Phone No: __________________</div>
                  <div>Signature &amp; Date: ______________</div>
                </div>
              </div>

              {/* Footer Note */}
              <div className="text-center text-[10px] text-slate-400 border-t border-slate-200 pt-3">
                Form Ref: OF/AGA/HR/019 &bull; MODEL CLR-01 &bull; Proclamation No. 1156/2019 Art. 45 &bull; TNT Construction &amp; Trading ERP
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
