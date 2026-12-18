"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  HardHat,
  Calendar,
  Clock,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Printer,
  FileSpreadsheet,
  Building2,
  Sun,
  CloudRain,
  ShieldCheck,
  Briefcase,
  Layers,
  MapPin,
  Search,
  Filter,
  ChevronRight,
  TrendingUp,
  SlidersHorizontal,
  FileText,
  Activity,
  ArrowRight,
  ExternalLink,
  Edit,
  Trash2,
  Eye,
  Percent,
  RotateCcw,
  Sparkles,
  BarChart3,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  SerializedDailyManpowerReport,
  ProjectOption,
  EmployeeOption,
  NewDailyManpowerModal,
  PrintableDailyManpowerModal,
  PrintableCasualPayrollModal,
  PrintableEnterpriseManpowerModal,
} from "./DailyManpowerModals";
import { LetterheadSettings } from "@/components/common/CompanyLetterhead";
import { DailyWorkersPanel } from "./components/DailyWorkersPanel";
import {
  SerializedDailyWorker,
  SerializedDailyWorkerAttendance,
} from "./workerTypes";
import {
  deleteDailyManpowerReport,
  toggleStaffAttendanceStatus,
  getCasualLaborPayrollRollup,
  settleCasualLaborPayroll,
  CasualPayrollRollupSummary,
} from "./actions";

interface DailyManpowerClientViewProps {
  reports: SerializedDailyManpowerReport[];
  projects: ProjectOption[];
  employees: EmployeeOption[];
  dailyWorkers?: SerializedDailyWorker[];
  workerAttendances?: SerializedDailyWorkerAttendance[];
  locations?: string[];
  letterheadSettings?: LetterheadSettings;
}

export type DateFilterPreset = "all" | "daily" | "weekly" | "monthly" | "custom";

export function extractReportDateString(isoString: string): string {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return isoString.split("T")[0] || "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatLocalDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const [y, m, d] = parts;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function DailyManpowerClientView({
  reports: initialReports,
  projects,
  employees,
  dailyWorkers = [],
  workerAttendances = [],
  locations = [],
  letterheadSettings,
}: DailyManpowerClientViewProps) {
  const [reports, setReports] = useState(initialReports);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedShift, setSelectedShift] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Latest available report date anchor
  const latestAvailableDate = useMemo(() => {
    if (initialReports.length === 0) {
      const today = new Date();
      return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    }
    const dates = initialReports.map((r) => extractReportDateString(r.reportDate)).filter(Boolean);
    dates.sort();
    return dates[dates.length - 1];
  }, [initialReports]);

  // Date Filtering Presets: all | daily | weekly | monthly | custom
  const [dateFilterPreset, setDateFilterPreset] = useState<DateFilterPreset>("all");
  const [selectedDailyDate, setSelectedDailyDate] = useState<string>(() => latestAvailableDate);

  const [weeklyStartDate, setWeeklyStartDate] = useState<string>(() => {
    const parts = latestAvailableDate.split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    date.setDate(date.getDate() - 6);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });
  const [weeklyEndDate, setWeeklyEndDate] = useState<string>(() => latestAvailableDate);

  const [monthlyStartDate, setMonthlyStartDate] = useState<string>(() => {
    const parts = latestAvailableDate.split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    date.setDate(date.getDate() - 29);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });
  const [monthlyEndDate, setMonthlyEndDate] = useState<string>(() => latestAvailableDate);

  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const parts = latestAvailableDate.split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    date.setDate(date.getDate() - 7);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() => latestAvailableDate);

  // Effective date range calculation
  const effectiveDateRange = useMemo(() => {
    switch (dateFilterPreset) {
      case "daily":
        return {
          start: selectedDailyDate,
          end: selectedDailyDate,
          label: `Daily: ${formatLocalDisplayDate(selectedDailyDate)}`,
          isSingleDay: true,
        };
      case "weekly":
        return {
          start: weeklyStartDate,
          end: weeklyEndDate,
          label: `Weekly: ${formatLocalDisplayDate(weeklyStartDate)} – ${formatLocalDisplayDate(weeklyEndDate)}`,
          isSingleDay: false,
        };
      case "monthly":
        return {
          start: monthlyStartDate,
          end: monthlyEndDate,
          label: `Monthly: ${formatLocalDisplayDate(monthlyStartDate)} – ${formatLocalDisplayDate(monthlyEndDate)}`,
          isSingleDay: false,
        };
      case "custom":
        return {
          start: customStartDate,
          end: customEndDate,
          label: `Custom: ${customStartDate ? formatLocalDisplayDate(customStartDate) : "Start"} – ${customEndDate ? formatLocalDisplayDate(customEndDate) : "Latest"}`,
          isSingleDay: customStartDate === customEndDate,
        };
      case "all":
      default:
        return {
          start: null,
          end: null,
          label: "All Recorded Dates",
          isSingleDay: false,
        };
    }
  }, [
    dateFilterPreset,
    selectedDailyDate,
    weeklyStartDate,
    weeklyEndDate,
    monthlyStartDate,
    monthlyEndDate,
    customStartDate,
    customEndDate,
  ]);
  const [activeTab, setActiveTab] = useState<
    "workers" | "summary" | "casual" | "contract" | "permanent" | "distribution" | "history" | "settlement"
  >("workers");

  // Selected single report for detailed viewing & printing
  const [selectedReportId, setSelectedReportId] = useState<string>(
    initialReports[0]?.id || ""
  );

  // Modals state
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<SerializedDailyManpowerReport | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isEnterprisePrintOpen, setIsEnterprisePrintOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Casual Labor Rollup state
  const [rollupProjectId, setRollupProjectId] = useState<string>(
    projects[0]?.id || ""
  );
  const [rollupStartDate, setRollupStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 14);
    return d.toISOString().split("T")[0];
  });
  const [rollupEndDate, setRollupEndDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  const [rollupData, setRollupData] = useState<CasualPayrollRollupSummary | null>(null);
  const [isLoadingRollup, setIsLoadingRollup] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const [settlementMethod, setSettlementMethod] = useState<"DIRECT_CASH" | "TELEBIRR" | "CBE_BIRR">("DIRECT_CASH");
  const [settlementPostToGL, setSettlementPostToGL] = useState(true);
  const [isCasualPrintOpen, setIsCasualPrintOpen] = useState(false);
  const [settlementSuccessMsg, setSettlementSuccessMsg] = useState("");
  const [settlementErrorMsg, setSettlementErrorMsg] = useState("");

  const fetchRollup = async (pId?: string, start?: string, end?: string) => {
    const proj = pId || rollupProjectId || projects[0]?.id;
    if (!proj) return;
    setIsLoadingRollup(true);
    setSettlementErrorMsg("");
    setSettlementSuccessMsg("");
    try {
      const res = await getCasualLaborPayrollRollup(proj, start || rollupStartDate, end || rollupEndDate);
      if (res.success && res.data) {
        setRollupData(res.data);
      } else {
        setSettlementErrorMsg(res.error || "Failed to load rollup");
      }
    } catch (e: any) {
      setSettlementErrorMsg(e.message || "Error fetching rollup");
    } finally {
      setIsLoadingRollup(false);
    }
  };

  const handleSettleRollup = async () => {
    if (!rollupData || rollupData.pendingPayable <= 0) {
      alert("No pending casual labor payroll to settle in this period.");
      return;
    }
    if (
      !confirm(
        `Are you sure you want to disburse and settle ETB ${rollupData.pendingPayable.toLocaleString()} for ${
          rollupData.gangs.length
        } casual labor gangs via ${settlementMethod}?`
      )
    ) {
      return;
    }

    setIsSettling(true);
    setSettlementErrorMsg("");
    setSettlementSuccessMsg("");
    try {
      const res = await settleCasualLaborPayroll({
        projectId: rollupData.projectId,
        startDate: rollupData.startDate,
        endDate: rollupData.endDate,
        paymentMethod: settlementMethod,
        postToGL: settlementPostToGL,
      });

      if (res.success) {
        setSettlementSuccessMsg(
          `Successfully settled ETB ${res.totalAmountSettled?.toLocaleString()} across ${
            res.settledGangsCount
          } gangs (Voucher Ref: ${res.voucherRef}). ${
            res.glTransactionId ? "Balanced Journal Voucher posted to General Ledger (Accounts 5100 / 1000)." : ""
          }`
        );
        fetchRollup(rollupData.projectId, rollupData.startDate, rollupData.endDate);
      } else {
        setSettlementErrorMsg(res.error || "Failed to settle payroll.");
      }
    } catch (e: any) {
      setSettlementErrorMsg(e.message || "Error settling payroll.");
    } finally {
      setIsSettling(false);
    }
  };

  const handleExportMobileMoneyCsv = () => {
    if (!rollupData) return;
    const headers = [
      "No",
      "Beneficiary Name (Gang Leader)",
      "Trade",
      "Skill Tier",
      "Payment Mode",
      "Days Worked",
      "Worker Days",
      "Amount Payable (ETB)",
      "Project Code",
      "Status",
    ];
    const rows = rollupData.gangs.map((g, idx) => [
      idx + 1,
      `"${g.gangLeader}"`,
      `"${g.trade}"`,
      `"${g.skillLevel}"`,
      `"${settlementMethod}"`,
      g.daysWorked,
      g.workerDays,
      g.grossPay,
      `"${rollupData.projectCode}"`,
      `"${g.paymentStatus}"`,
    ]);
    const csv = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `Casual_Payroll_Disbursement_${rollupData.projectCode}_${rollupData.endDate}.csv`;
    link.click();
  };

  // Filter reports respecting project, date range, shift, and search
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      // 1. Project filter
      if (selectedProjectId !== "ALL" && r.projectId !== selectedProjectId) {
        return false;
      }

      // 2. Date Range filter
      const reportDateStr = extractReportDateString(r.reportDate);
      if (effectiveDateRange.start && reportDateStr < effectiveDateRange.start) {
        return false;
      }
      if (effectiveDateRange.end && reportDateStr > effectiveDateRange.end) {
        return false;
      }

      // 3. Shift filter
      if (selectedShift !== "ALL" && r.shiftType !== selectedShift) {
        return false;
      }

      // 4. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesProj =
          r.projectName.toLowerCase().includes(q) ||
          r.projectCode.toLowerCase().includes(q);
        const matchesRef = r.reportNumber.toLowerCase().includes(q);
        const matchesActivities = r.workActivities.toLowerCase().includes(q);
        const matchesTrade = r.dailyLaborRoster.some(
          (g) =>
            g.trade.toLowerCase().includes(q) ||
            g.gangLeader.toLowerCase().includes(q)
        );
        if (!matchesProj && !matchesRef && !matchesActivities && !matchesTrade) {
          return false;
        }
      }

      return true;
    });
  }, [reports, selectedProjectId, effectiveDateRange, selectedShift, searchQuery]);

  // Active highlighted report
  const activeReport = useMemo(() => {
    if (selectedReportId) {
      const found = filteredReports.find((r) => r.id === selectedReportId);
      if (found) return found;
    }
    return filteredReports[0] || null;
  }, [selectedReportId, filteredReports]);

  // Period-wide aggregate KPIs calculated across ALL filtered reports
  const periodKpis = useMemo(() => {
    const totalHeadcount = filteredReports.reduce((sum, r) => sum + r.totalManpower, 0);
    const permanentCount = filteredReports.reduce((sum, r) => sum + r.permanentCount, 0);
    const contractCount = filteredReports.reduce((sum, r) => sum + r.contractCount, 0);
    const dailyCasualCount = filteredReports.reduce((sum, r) => sum + r.dailyCasualCount, 0);
    const skilledCasualCount = filteredReports.reduce((sum, r) => sum + r.skilledCasualCount, 0);
    const unskilledCasualCount = filteredReports.reduce((sum, r) => sum + r.unskilledCasualCount, 0);
    const totalDailyWages = filteredReports.reduce((sum, r) => sum + r.totalDailyWages, 0);
    const totalOvertimeHours = filteredReports.reduce((sum, r) => sum + r.totalOvertimeHours, 0);

    const uniqueDates = new Set(filteredReports.map((r) => extractReportDateString(r.reportDate)));
    const uniqueDaysCount = Math.max(1, uniqueDates.size);
    const avgDailyForce = Math.round(totalHeadcount / uniqueDaysCount);

    return {
      totalHeadcount,
      permanentCount,
      contractCount,
      dailyCasualCount,
      skilledCasualCount,
      unskilledCasualCount,
      totalDailyWages,
      totalOvertimeHours,
      totalReports: filteredReports.length,
      uniqueDaysCount,
      avgDailyForce,
    };
  }, [filteredReports]);

  // Project-Wise Breakdown Matrix (When All Projects is selected)
  const projectBreakdown = useMemo(() => {
    if (selectedProjectId !== "ALL") return [];

    const breakdownMap: Record<
      string,
      {
        projectId: string;
        projectCode: string;
        projectName: string;
        projectLocation: string | null;
        reportsCount: number;
        totalManpower: number;
        permanentCount: number;
        contractCount: number;
        casualCount: number;
        skilledCount: number;
        unskilledCount: number;
        totalWages: number;
        overtimeHours: number;
        uniqueDates: Set<string>;
      }
    > = {};

    filteredReports.forEach((r) => {
      if (!breakdownMap[r.projectId]) {
        breakdownMap[r.projectId] = {
          projectId: r.projectId,
          projectCode: r.projectCode,
          projectName: r.projectName,
          projectLocation: r.projectLocation ?? null,
          reportsCount: 0,
          totalManpower: 0,
          permanentCount: 0,
          contractCount: 0,
          casualCount: 0,
          skilledCount: 0,
          unskilledCount: 0,
          totalWages: 0,
          overtimeHours: 0,
          uniqueDates: new Set<string>(),
        };
      }
      const p = breakdownMap[r.projectId];
      p.reportsCount += 1;
      p.totalManpower += r.totalManpower;
      p.permanentCount += r.permanentCount;
      p.contractCount += r.contractCount;
      p.casualCount += r.dailyCasualCount;
      p.skilledCount += r.skilledCasualCount;
      p.unskilledCount += r.unskilledCasualCount;
      p.totalWages += r.totalDailyWages;
      p.overtimeHours += r.totalOvertimeHours;
      p.uniqueDates.add(extractReportDateString(r.reportDate));
    });

    return Object.values(breakdownMap).map((item) => ({
      ...item,
      avgDailyForce: Math.round(item.totalManpower / Math.max(1, item.uniqueDates.size)),
      sharePct: periodKpis.totalHeadcount > 0 ? Math.round((item.totalManpower / periodKpis.totalHeadcount) * 100) : 0,
    }));
  }, [filteredReports, selectedProjectId, periodKpis.totalHeadcount]);

  // Handle Delete Report
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Daily Manpower Report?")) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await deleteDailyManpowerReport(id);
      if (res.success) {
        setReports((prev) => prev.filter((r) => r.id !== id));
      } else {
        alert(res.error || "Failed to delete report.");
      }
    } catch (e: any) {
      alert(e.message || "Error deleting report.");
    } finally {
      setDeletingId(null);
    }
  };

  // Export Enterprise Project-Wise Breakdown to CSV
  const handleExportEnterpriseCsv = () => {
    if (projectBreakdown.length === 0) {
      alert("No project data available to export for this period.");
      return;
    }

    const headers = [
      "No",
      "Project Code",
      "Project Name",
      "Location",
      "Reports Count",
      "Total Manpower",
      "Daily Avg Force",
      "Permanent Staff",
      "Contract Staff",
      "Casual Labor Total",
      "Casual Skilled",
      "Casual Helpers/Unskilled",
      "Overtime Hours",
      "Total Accrued Wages (ETB)",
      "Workforce Share (%)",
      "Reporting Window",
    ];

    const rows = projectBreakdown.map((item, idx) => [
      idx + 1,
      `"${item.projectCode}"`,
      `"${item.projectName}"`,
      `"${item.projectLocation || "Addis Ababa"}"`,
      item.reportsCount,
      item.totalManpower,
      item.avgDailyForce,
      item.permanentCount,
      item.contractCount,
      item.casualCount,
      item.skilledCount,
      item.unskilledCount,
      item.overtimeHours,
      item.totalWages,
      `"${item.sharePct}%"`,
      `"${effectiveDateRange.label}"`,
    ]);

    const csv = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `Enterprise_Manpower_Breakdown_${dateFilterPreset}_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
  };

  // Export Muster Roll to CSV
  const handleExportCsv = () => {
    if (!activeReport) {
      alert("Please select a daily report to export.");
      return;
    }

    const headers = [
      "Report Number",
      "Date (GC)",
      "Date (EC)",
      "Project Code",
      "Project Name",
      "Gang ID",
      "Trade",
      "Amharic Trade",
      "Skill Level",
      "Gang Leader",
      "Worker Count",
      "Daily Wage Rate (ETB)",
      "Regular Hours",
      "Overtime Hours",
      "Total Pay (ETB)",
      "Assigned Task",
      "Payment Status",
    ];

    const rows = activeReport.dailyLaborRoster.map((g) => [
      `"${activeReport.reportNumber}"`,
      `"${activeReport.reportDate.split("T")[0]}"`,
      `"${activeReport.reportDateEth}"`,
      `"${activeReport.projectCode}"`,
      `"${activeReport.projectName}"`,
      `"${g.id}"`,
      `"${g.trade}"`,
      `"${g.tradeAmharic || ""}"`,
      `"${g.skillLevel}"`,
      `"${g.gangLeader}"`,
      g.workerCount,
      g.dailyRate,
      g.regularHours,
      g.otHours,
      g.totalPay,
      `"${g.taskDescription.replace(/"/g, '""')}"`,
      `"${g.paymentStatus}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `DMR_MusterRoll_${activeReport.reportNumber.replace(/[\/\\]/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
            <HardHat className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                FORM OF/TNT/HR/019
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                DAILY MUSTER ROLL
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2 mt-0.5">
              Daily Manpower & Labor Operations Hub
              <span className="text-xs font-normal text-gray-500 hidden sm:inline">
                (የዕለታዊ የሰው ኃይልና የቀን ሠራተኞች ማዕከል)
              </span>
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Site attendance tracking, daily casual labor muster rolls, contract staff deployments, and statutory wage accruals.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/hr/manpower/reports/of-020"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition-colors flex items-center gap-2"
          >
            <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Official Dossier (OF-020)</span>
          </Link>

          {activeReport && (
            <>
              <button
                onClick={handleExportCsv}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition-colors flex items-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Export Muster Roll (CSV)</span>
              </button>

              <button
                onClick={() => setIsPrintModalOpen(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Print OF/TNT/HR/019</span>
              </button>
            </>
          )}

          <button
            onClick={() => {
              setEditingReport(null);
              setIsNewModalOpen(true);
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Log Today's Manpower</span>
          </button>
        </div>
      </div>

      {/* 3-TIER MULTI-PROJECT & DATE RANGE FILTERING CONTROL DECK */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs divide-y divide-gray-100 dark:divide-slate-800">
        {/* TIER 1: PRIMARY CONTROLS (Project Selector, Date Range Presets, Shift & Search) */}
        <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left: Project & Date Range Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* 1. PROJECT FILTER */}
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-[230px]">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-0.5">
                  Project Filter
                </label>
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search project code or name..."
                  value={selectedProjectId}
                  onChange={setSelectedProjectId}
                  options={[
                    { value: "ALL", label: "All Projects (Enterprise-Wide)" },
                    ...projects.map((p) => ({
                      value: p.id,
                      label: `[${p.code}] ${p.name}`,
                    })),
                  ]}
                />
              </div>
            </div>

            <div className="h-8 w-px bg-gray-200 dark:bg-slate-800 hidden sm:block" />

            {/* 2. PREDEFINED DATE RANGE FILTER BUTTONS */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                Date Range Filter
              </label>
              <div className="inline-flex rounded-xl bg-gray-100 dark:bg-slate-800 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setDateFilterPreset("all")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    dateFilterPreset === "all"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  All Dates
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilterPreset("daily")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    dateFilterPreset === "daily"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Daily</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilterPreset("weekly")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    dateFilterPreset === "weekly"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Weekly</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilterPreset("monthly")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    dateFilterPreset === "monthly"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Monthly</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilterPreset("custom")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    dateFilterPreset === "custom"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Custom Range</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Shift & Search Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Shift */}
            <div className="min-w-[180px]">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-0.5">
                Shift
              </label>
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search shift..."
                value={selectedShift}
                onChange={setSelectedShift}
                options={[
                  { value: "ALL", label: "All Shifts" },
                  { value: "DAY_SHIFT", label: "Day Shift (07:00 - 17:00)" },
                  { value: "NIGHT_SHIFT", label: "Night Shift (18:00 - 05:00)" },
                  { value: "EXTENDED_OVERTIME", label: "Extended Overtime" },
                ]}
              />
            </div>

            {/* Search query */}
            <div className="relative min-w-[200px]">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Live Search
              </label>
              <div className="relative mt-0.5">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Trade, gang leader, project..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* TIER 2: CONTEXTUAL DATE CONTROLS (Only visible when a specific date range preset is active) */}
        {dateFilterPreset !== "all" && (
          <div className="p-3 bg-slate-50/80 dark:bg-slate-850/60 flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Daily Mode Sub-deck */}
            {dateFilterPreset === "daily" && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  Select Single Date:
                </span>
                <input
                  type="date"
                  value={selectedDailyDate}
                  onChange={(e) => setSelectedDailyDate(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono text-xs font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedDailyDate(latestAvailableDate)}
                    className="px-2.5 py-1 rounded text-[11px] font-semibold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-200 cursor-pointer"
                  >
                    Latest Logged ({latestAvailableDate})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const today = new Date();
                      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
                      setSelectedDailyDate(todayStr);
                    }}
                    className="px-2.5 py-1 rounded text-[11px] font-semibold bg-gray-200 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-300 cursor-pointer"
                  >
                    Today
                  </button>
                </div>
                <span className="text-[11px] text-gray-500">
                  Ethiopian Calendar: <strong className="text-amber-600 dark:text-amber-400 font-mono">{formatEthiopianDate(new Date(selectedDailyDate))}</strong>
                </span>
              </div>
            )}

            {/* Weekly Mode Sub-deck */}
            {dateFilterPreset === "weekly" && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  Weekly Aggregation Window (7 Days):
                </span>
                <div className="flex items-center gap-1.5 font-mono">
                  <input
                    type="date"
                    value={weeklyStartDate}
                    onChange={(e) => setWeeklyStartDate(e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-900 dark:text-white"
                  />
                  <span className="text-gray-400 font-sans">to</span>
                  <input
                    type="date"
                    value={weeklyEndDate}
                    onChange={(e) => setWeeklyEndDate(e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const parts = latestAvailableDate.split("-").map(Number);
                    const date = new Date(parts[0], parts[1] - 1, parts[2]);
                    date.setDate(date.getDate() - 6);
                    setWeeklyStartDate(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`);
                    setWeeklyEndDate(latestAvailableDate);
                  }}
                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 cursor-pointer"
                >
                  Reset to Last 7 Days
                </button>
              </div>
            )}

            {/* Monthly Mode Sub-deck */}
            {dateFilterPreset === "monthly" && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-purple-500" />
                  Monthly Aggregation Window (30 Days):
                </span>
                <div className="flex items-center gap-1.5 font-mono">
                  <input
                    type="date"
                    value={monthlyStartDate}
                    onChange={(e) => setMonthlyStartDate(e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-900 dark:text-white"
                  />
                  <span className="text-gray-400 font-sans">to</span>
                  <input
                    type="date"
                    value={monthlyEndDate}
                    onChange={(e) => setMonthlyEndDate(e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const parts = latestAvailableDate.split("-").map(Number);
                    const date = new Date(parts[0], parts[1] - 1, parts[2]);
                    date.setDate(date.getDate() - 29);
                    setMonthlyStartDate(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`);
                    setMonthlyEndDate(latestAvailableDate);
                  }}
                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 hover:bg-purple-200 cursor-pointer"
                >
                  Reset to Last 30 Days
                </button>
              </div>
            )}

            {/* Custom Range Sub-deck */}
            {dateFilterPreset === "custom" && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-amber-500" />
                  Custom Date Range:
                </span>
                <div className="flex items-center gap-2 font-mono">
                  <label className="text-[11px] text-gray-500 font-sans">Start Date:</label>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-900 dark:text-white"
                  />
                  <label className="text-[11px] text-gray-500 font-sans">End Date:</label>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-900 dark:text-white"
                  />
                </div>
              </div>
            )}

            {/* Active Date Span Pill */}
            <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-3 py-1 rounded-lg border border-blue-200 dark:border-blue-900">
              {effectiveDateRange.label}
            </span>
          </div>
        )}

        {/* TIER 3: ACTIVE FILTER SUMMARY STRIP */}
        <div className="px-4 py-2.5 bg-slate-50/50 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600 dark:text-gray-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-gray-500">Active Criteria:</span>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 font-semibold text-[11px]">
              {selectedProjectId === "ALL"
                ? "All Projects (Enterprise-Wide)"
                : `Site: [${projects.find((p) => p.id === selectedProjectId)?.code || "PRJ"}] ${projects.find((p) => p.id === selectedProjectId)?.name || selectedProjectId}`}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 font-semibold text-[11px]">
              {effectiveDateRange.label}
            </span>
            {selectedShift !== "ALL" && (
              <span className="px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 font-semibold text-[11px]">
                {selectedShift.replace("_", " ")}
              </span>
            )}
            {searchQuery && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-semibold text-[11px]">
                &ldquo;{searchQuery}&rdquo;
              </span>
            )}

            <span className="text-gray-400">•</span>
            <span className="font-bold text-gray-800 dark:text-gray-200 font-mono">
              {filteredReports.length} {filteredReports.length === 1 ? "report" : "reports"} matched
            </span>
            <span className="text-gray-400">|</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
              {periodKpis.totalHeadcount} total period workers
            </span>

            {(selectedProjectId !== "ALL" || dateFilterPreset !== "all" || selectedShift !== "ALL" || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedProjectId("ALL");
                  setDateFilterPreset("all");
                  setSelectedShift("ALL");
                  setSearchQuery("");
                }}
                className="ml-2 text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset All Filters</span>
              </button>
            )}
          </div>

          {/* Dossier quick selector when multiple filtered reports */}
          {filteredReports.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-gray-500 text-[11px] shrink-0">Active Dossier:</span>
              <div className="min-w-[280px]">
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search report number or project..."
                  value={activeReport?.id || ""}
                  onChange={setSelectedReportId}
                  options={filteredReports.map((r) => ({
                    value: r.id,
                    label: `[${r.projectCode}] ${r.reportNumber} • ${extractReportDateString(r.reportDate)} (${r.totalManpower} force)`,
                  }))}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 6-CARD EXECUTIVE KPI RIBBON (Period Totals & Daily Averages) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* 1. TOTAL MANPOWER */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Site Force
            </span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black font-mono text-gray-900 dark:text-white">
            {periodKpis.totalHeadcount}
          </div>
          <span className="text-[10px] text-gray-500 mt-0.5 block">
            {periodKpis.avgDailyForce > 0
              ? `Avg ~${periodKpis.avgDailyForce} workers / day`
              : "Consolidated site headcount"}
          </span>
          <div className="absolute top-0 right-0 h-1 w-full bg-blue-500" />
        </div>

        {/* 2. PERMANENT STAFF */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Permanent Staff
            </span>
            <Building2 className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black font-mono text-indigo-600 dark:text-indigo-400">
            {periodKpis.permanentCount}
          </div>
          <span className="text-[10px] text-gray-500 mt-0.5 block">
            PMs, Resident Engs &amp; Admins
          </span>
          <div className="absolute top-0 right-0 h-1 w-full bg-indigo-500" />
        </div>

        {/* 3. CONTRACT STAFF */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Contract Staff
            </span>
            <Briefcase className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black font-mono text-purple-600 dark:text-purple-400">
            {periodKpis.contractCount}
          </div>
          <span className="text-[10px] text-gray-500 mt-0.5 block">
            Surveyors, Foremen &amp; Techs
          </span>
          <div className="absolute top-0 right-0 h-1 w-full bg-purple-500" />
        </div>

        {/* 4. DAILY CASUAL LABOR */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Daily Casual Labor
            </span>
            <HardHat className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
            {periodKpis.dailyCasualCount}
          </div>
          <span className="text-[10px] text-gray-500 mt-0.5 block">
            {periodKpis.skilledCasualCount} Skilled / {periodKpis.unskilledCasualCount} Unskilled
          </span>
          <div className="absolute top-0 right-0 h-1 w-full bg-amber-500" />
        </div>

        {/* 5. TOTAL WAGES */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {effectiveDateRange.isSingleDay ? "Est. Daily Wages" : "Period Labor Wages"}
            </span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            {periodKpis.totalDailyWages.toLocaleString()}
          </div>
          <span className="text-[10px] text-gray-500 mt-0.5 block">
            ETB Labor Financial Accrual
          </span>
          <div className="absolute top-0 right-0 h-1 w-full bg-emerald-500" />
        </div>

        {/* 6. OVERTIME HOURS */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Total Overtime
            </span>
            <Clock className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl font-black font-mono text-rose-600 dark:text-rose-400">
            {periodKpis.totalOvertimeHours} hrs
          </div>
          <span className="text-[10px] text-gray-500 mt-0.5 block">
            Statutory OT logged
          </span>
          <div className="absolute top-0 right-0 h-1 w-full bg-rose-500" />
        </div>
      </div>

      {/* WORKSPACE NAVIGATION TABS */}
      <div className="print:hidden flex border-b border-gray-200 dark:border-slate-800 gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab("workers")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === "workers"
              ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/40 dark:bg-blue-950/20"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Users className="w-4 h-4 text-blue-600" />
          Daily Workers &amp; Attendance / Reports ({dailyWorkers.length})
        </button>

        <button
          onClick={() => setActiveTab("summary")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === "summary"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Activity className="w-4 h-4 text-blue-500" />
          Master Daily Summary (ማጠቃለያ)
        </button>

        <button
          onClick={() => setActiveTab("casual")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === "casual"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <HardHat className="w-4 h-4 text-amber-500" />
          Daily Casual Labor Muster Roll ({activeReport?.dailyCasualCount || 0})
        </button>

        <button
          onClick={() => setActiveTab("contract")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === "contract"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Briefcase className="w-4 h-4 text-purple-500" />
          Contract Staff Attendance ({activeReport?.contractCount || 0})
        </button>

        <button
          onClick={() => setActiveTab("permanent")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === "permanent"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Users className="w-4 h-4 text-indigo-500" />
          Permanent Staff Roster ({activeReport?.permanentCount || 0})
        </button>

        <button
          onClick={() => setActiveTab("distribution")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === "distribution"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Layers className="w-4 h-4 text-emerald-500" />
          Trade & Gang Distribution Matrix
        </button>

        <button
          onClick={() => setActiveTab("history")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === "history"
              ? "border-blue-600 text-blue-600 dark:text-blue-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <Calendar className="w-4 h-4 text-gray-500" />
          Historical Reports Stream ({filteredReports.length})
        </button>

        <button
          onClick={() => {
            setActiveTab("settlement");
            fetchRollup();
          }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === "settlement"
              ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
        >
          <DollarSign className="w-4 h-4 text-emerald-500" />
          Casual Payroll Rollup &amp; Settlement (Form CLP-01)
        </button>
      </div>

      {/* TAB CONTENT AREAS */}

      {/* ========================================================= */}
      {/* TAB 0: REGISTERED DAILY WORKERS, ATTENDANCE & REPORTS     */}
      {/* ========================================================= */}
      {activeTab === "workers" && (
        <DailyWorkersPanel
          workers={dailyWorkers}
          attendances={workerAttendances}
          projects={projects}
          locations={locations}
          letterheadSettings={letterheadSettings}
        />
      )}

      {/* ========================================================= */}
      {/* TAB 1: MASTER DAILY SUMMARY                               */}
      {/* ========================================================= */}
      {activeTab === "summary" && (
        <div className="space-y-6">
          {filteredReports.length > 0 ? (
            <>
              {/* ========================================================= */}
              {/* SCENARIO A: ALL PROJECTS SELECTED (ENTERPRISE MATRIX)     */}
              {/* ========================================================= */}
              {selectedProjectId === "ALL" && (
                <>
                  {/* ENTERPRISE MULTI-PROJECT CONSOLIDATED SUMMARY BANNER */}
                  <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-md space-y-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="px-2.5 py-1 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono text-xs font-bold uppercase tracking-wider">
                            Enterprise Consolidated View
                          </span>
                          <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                            {projectBreakdown.length} Active Sites Reporting
                          </span>
                          <span className="px-2.5 py-1 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-mono">
                            {effectiveDateRange.label}
                          </span>
                        </div>
                        <h2 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2">
                          <span>Enterprise Daily Manpower Summary</span>
                          <span className="text-sm font-normal text-slate-400">
                            (የጠቅላላ ፕሮጀክቶች የሰው ኃይል ማጠቃለያ)
                          </span>
                        </h2>
                        <p className="text-xs text-gray-300 max-w-2xl mt-1">
                          Consolidated labor muster rolls, contract technicians, and permanent engineering staff mobilized across all active construction corridors and regional sites for the selected reporting window.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={handleExportEnterpriseCsv}
                          className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-2 cursor-pointer border border-white/15 shadow-sm"
                        >
                          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                          <span>Export Breakdown (CSV)</span>
                        </button>

                        <button
                          onClick={() => setIsEnterprisePrintOpen(true)}
                          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Print Form OF/TNT/HR/020</span>
                        </button>

                        {activeReport && (
                          <button
                            onClick={() => setIsPrintModalOpen(true)}
                            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center justify-center gap-2 border border-slate-700 cursor-pointer"
                            title="Print Single Site Form OF/TNT/HR/019"
                          >
                            <FileText className="w-4 h-4 text-blue-400" />
                            <span>Print Site OF-019</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 4 Multi-Site Aggregate Snapshot Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-800">
                      <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Total Workforce Deployed
                        </span>
                        <span className="text-xl font-black font-mono text-white">
                          {periodKpis.totalHeadcount}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Across {filteredReports.length} logged dossiers
                        </span>
                      </div>
                      <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Average Daily Force
                        </span>
                        <span className="text-xl font-black font-mono text-blue-400">
                          ~{periodKpis.avgDailyForce}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Workers / reporting day
                        </span>
                      </div>
                      <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Daily Casual Laborers
                        </span>
                        <span className="text-xl font-black font-mono text-amber-400">
                          {periodKpis.dailyCasualCount}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {periodKpis.skilledCasualCount} Skilled • {periodKpis.unskilledCasualCount} Helper
                        </span>
                      </div>
                      <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Period Labor Wages
                        </span>
                        <span className="text-xl font-black font-mono text-emerald-400">
                          {periodKpis.totalDailyWages.toLocaleString()} <span className="text-xs">ETB</span>
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Includes {periodKpis.totalOvertimeHours}h overtime pay
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* PROJECT-WISE MANPOWER BREAKDOWN MATRIX */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs space-y-0">
                    <div className="p-4 border-b border-gray-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50/50 dark:bg-slate-850/50">
                      <div>
                        <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          <span>Project-Wise Manpower Breakdown Matrix</span>
                          <span className="text-xs text-gray-500 font-normal">
                            (የፕሮጀክቶች የሰው ኃይል ዝርዝር ስርጭት)
                          </span>
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Workforce allocation, daily muster averages, staff composition, and labor financial accruals across reporting projects.
                        </p>
                      </div>
                      <div className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                        Period: {effectiveDateRange.label}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold border-b border-gray-200 dark:border-slate-800">
                          <tr>
                            <th className="p-3.5">Construction Project</th>
                            <th className="p-3.5 text-center">Reports</th>
                            <th className="p-3.5 text-center">Total Manpower</th>
                            <th className="p-3.5 text-center">Daily Avg Force</th>
                            <th className="p-3.5 text-center">Permanent Staff</th>
                            <th className="p-3.5 text-center">Contract Staff</th>
                            <th className="p-3.5 text-center">Casual Laborers</th>
                            <th className="p-3.5 text-center">Overtime</th>
                            <th className="p-3.5 text-right">Total Wages (ETB)</th>
                            <th className="p-3.5 min-w-[140px]">Workforce Share</th>
                            <th className="p-3.5 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                          {projectBreakdown.map((item) => (
                            <tr key={item.projectId} className="hover:bg-gray-50/50 dark:hover:bg-slate-850/50">
                              <td className="p-3.5 font-bold">
                                <span className="font-mono text-blue-600 dark:text-blue-400 text-xs block">
                                  [{item.projectCode}]
                                </span>
                                <span className="text-gray-900 dark:text-white block text-sm">
                                  {item.projectName}
                                </span>
                                <span className="text-[10px] text-gray-500 font-normal flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3 text-rose-500" />
                                  {item.projectLocation || "Addis Ababa, Ethiopia"}
                                </span>
                              </td>

                              <td className="p-3.5 text-center font-mono font-bold text-gray-700 dark:text-gray-300">
                                {item.reportsCount}
                              </td>

                              <td className="p-3.5 text-center font-mono font-black text-sm text-gray-900 dark:text-white">
                                {item.totalManpower}
                              </td>

                              <td className="p-3.5 text-center font-mono font-bold text-blue-600 dark:text-blue-400">
                                ~{item.avgDailyForce}/day
                              </td>

                              <td className="p-3.5 text-center font-mono text-indigo-600 dark:text-indigo-400">
                                {item.permanentCount}
                              </td>

                              <td className="p-3.5 text-center font-mono text-purple-600 dark:text-purple-400">
                                {item.contractCount}
                              </td>

                              <td className="p-3.5 text-center">
                                <span className="font-mono font-bold text-amber-600 dark:text-amber-400 block">
                                  {item.casualCount}
                                </span>
                                <span className="text-[9px] text-gray-500 block">
                                  {item.skilledCount} Sk • {item.unskilledCount} Unsk
                                </span>
                              </td>

                              <td className="p-3.5 text-center font-mono font-bold text-rose-600 dark:text-rose-400">
                                {item.overtimeHours}h
                              </td>

                              <td className="p-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                                {item.totalWages.toLocaleString()}
                              </td>

                              <td className="p-3.5">
                                <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                                  <span className="font-bold text-gray-700 dark:text-gray-300">
                                    {item.sharePct}%
                                  </span>
                                  <span className="text-gray-500 text-[10px]">
                                    {item.totalManpower} of {periodKpis.totalHeadcount}
                                  </span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"
                                    style={{ width: `${item.sharePct}%` }}
                                  />
                                </div>
                              </td>

                              <td className="p-3.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => setSelectedProjectId(item.projectId)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 transition-colors flex items-center gap-1 cursor-pointer"
                                >
                                  <span>Filter Site</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-gray-50 dark:bg-slate-850 font-bold border-t border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white">
                          <tr>
                            <td className="p-3.5 uppercase text-[11px]">
                              Enterprise Total ({projectBreakdown.length} Sites):
                            </td>
                            <td className="p-3.5 text-center font-mono font-black">
                              {periodKpis.totalReports}
                            </td>
                            <td className="p-3.5 text-center font-mono font-black text-sm">
                              {periodKpis.totalHeadcount}
                            </td>
                            <td className="p-3.5 text-center font-mono font-black text-blue-600 dark:text-blue-400">
                              ~{periodKpis.avgDailyForce}/day
                            </td>
                            <td className="p-3.5 text-center font-mono text-indigo-600 dark:text-indigo-400">
                              {periodKpis.permanentCount}
                            </td>
                            <td className="p-3.5 text-center font-mono text-purple-600 dark:text-purple-400">
                              {periodKpis.contractCount}
                            </td>
                            <td className="p-3.5 text-center font-mono text-amber-600 dark:text-amber-400">
                              {periodKpis.dailyCasualCount}
                            </td>
                            <td className="p-3.5 text-center font-mono text-rose-600 dark:text-rose-400">
                              {periodKpis.totalOvertimeHours}h
                            </td>
                            <td className="p-3.5 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                              {periodKpis.totalDailyWages.toLocaleString()} ETB
                            </td>
                            <td colSpan={2} className="p-3.5 text-[11px] text-gray-500 font-normal">
                              100% of Enterprise Mobilization
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </>
              )}

              {/* ========================================================= */}
              {/* SCENARIO B: SPECIFIC PROJECT SELECTED                     */}
              {/* ========================================================= */}
              {selectedProjectId !== "ALL" && activeReport && (
                <>
                  {/* PROJECT DOSSIER HERO BANNER */}
                  <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono text-xs font-bold">
                          {activeReport.reportNumber}
                        </span>
                        <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                          {activeReport.status}
                        </span>
                        <span className="px-2.5 py-1 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs">
                          {activeReport.shiftType.replace("_", " ")}
                        </span>
                      </div>
                      <h2 className="text-xl md:text-2xl font-black tracking-tight">
                        [{activeReport.projectCode}] {activeReport.projectName}
                      </h2>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-300">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-amber-400" />
                          {new Date(activeReport.reportDate).toLocaleDateString("en-US", { dateStyle: "long" })}
                          <strong className="text-amber-300 font-mono ml-1">
                            ({activeReport.reportDateEth})
                          </strong>
                        </span>
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-rose-400" />
                          {activeReport.chainageLocation || "Project Boundary"}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Sun className="w-4 h-4 text-yellow-400" />
                          {activeReport.weatherCondition.replace("_", " ")} ({activeReport.temperatureCelsius}°C)
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <button
                        onClick={() => setIsPrintModalOpen(true)}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Print Form OF/TNT/HR/019</span>
                      </button>

                      <button
                        onClick={() => {
                          setEditingReport(activeReport);
                          setIsNewModalOpen(true);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 cursor-pointer"
                      >
                        <Edit className="w-4 h-4" />
                        <span>Edit Daily Report</span>
                      </button>
                    </div>
                  </div>

                  {/* DAY-BY-DAY MUSTER ROLL TIMELINE (When multiple dates exist for this project) */}
                  {filteredReports.length > 1 && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
                      <div className="p-4 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between bg-gray-50/50 dark:bg-slate-850/50">
                        <div>
                          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-indigo-500" />
                            <span>Day-by-Day Labor Muster Roll Timeline</span>
                            <span className="text-xs text-gray-500 font-normal">
                              ({filteredReports.length} Days Logged in Period)
                            </span>
                          </h3>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Chronological daily workforce tracking for [{activeReport.projectCode}] {activeReport.projectName}.
                          </p>
                        </div>
                        <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {effectiveDateRange.label}
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold border-b border-gray-200 dark:border-slate-800">
                            <tr>
                              <th className="p-3.5">Report Date &amp; Ref</th>
                              <th className="p-3.5 text-center">Shift &amp; Weather</th>
                              <th className="p-3.5 text-center">Total Force</th>
                              <th className="p-3.5 text-center">Permanent</th>
                              <th className="p-3.5 text-center">Contract</th>
                              <th className="p-3.5 text-center">Casual Labor</th>
                              <th className="p-3.5 text-center">Overtime</th>
                              <th className="p-3.5 text-right">Daily Wages (ETB)</th>
                              <th className="p-3.5 text-center">Status</th>
                              <th className="p-3.5 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                            {filteredReports.map((r) => {
                              const isSelected = r.id === activeReport?.id;
                              return (
                                <tr
                                  key={r.id}
                                  className={`hover:bg-gray-50/50 dark:hover:bg-slate-850/50 transition-colors cursor-pointer ${
                                    isSelected ? "bg-blue-50/50 dark:bg-blue-950/30" : ""
                                  }`}
                                  onClick={() => setSelectedReportId(r.id)}
                                >
                                  <td className="p-3.5">
                                    <div className="flex items-center gap-2">
                                      {isSelected && (
                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                                      )}
                                      <div>
                                        <span className="font-bold text-gray-900 dark:text-white block">
                                          {new Date(r.reportDate).toLocaleDateString("en-US", { dateStyle: "medium" })}
                                        </span>
                                        <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono block">
                                          {r.reportDateEth}
                                        </span>
                                        <span className="text-[10px] text-gray-500 font-mono">
                                          {r.reportNumber}
                                        </span>
                                      </div>
                                    </div>
                                  </td>

                                  <td className="p-3.5 text-center">
                                    <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-medium block">
                                      {r.shiftType.replace("_", " ")}
                                    </span>
                                    <span className="text-[10px] text-gray-500 mt-0.5 block">
                                      {r.weatherCondition.replace("_", " ")} ({r.temperatureCelsius}°C)
                                    </span>
                                  </td>

                                  <td className="p-3.5 text-center font-mono font-black text-sm text-gray-900 dark:text-white">
                                    {r.totalManpower}
                                  </td>

                                  <td className="p-3.5 text-center font-mono text-indigo-600 dark:text-indigo-400">
                                    {r.permanentCount}
                                  </td>

                                  <td className="p-3.5 text-center font-mono text-purple-600 dark:text-purple-400">
                                    {r.contractCount}
                                  </td>

                                  <td className="p-3.5 text-center font-mono text-amber-600 dark:text-amber-400 font-bold">
                                    {r.dailyCasualCount}
                                  </td>

                                  <td className="p-3.5 text-center font-mono text-rose-600 dark:text-rose-400">
                                    {r.totalOvertimeHours}h
                                  </td>

                                  <td className="p-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                                    {r.totalDailyWages.toLocaleString()}
                                  </td>

                                  <td className="p-3.5 text-center">
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                                      {r.status}
                                    </span>
                                  </td>

                                  <td className="p-3.5 text-center">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedReportId(r.id);
                                      }}
                                      className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                                        isSelected
                                          ? "bg-blue-600 text-white"
                                          : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-blue-50 hover:text-blue-600"
                                      }`}
                                    >
                                      {isSelected ? "Active Dossier" : "Inspect"}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ========================================================= */}
              {/* DETAILED SINGLE-SITE DOSSIER (ACTIVE REPORT DETAILS)      */}
              {/* ========================================================= */}
              {activeReport && (
                <div className="space-y-4">
                  {selectedProjectId === "ALL" && (
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 font-medium">Inspecting Detailed Site Dossier:</span>
                        <span className="font-bold font-mono text-blue-600 dark:text-blue-400">
                          [{activeReport.projectCode}] {activeReport.projectName}
                        </span>
                        <span className="text-gray-400">•</span>
                        <span className="font-mono text-gray-700 dark:text-gray-300">
                          {activeReport.reportNumber} ({activeReport.reportDateEth})
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-500">
                        Select any report from the top dropdown to view its full muster breakdown.
                      </span>
                    </div>
                  )}

                  {/* THREE COLUMN GRID: WORKFORCE MIX, ACTIVITIES, HSE */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* 1. WORKFORCE DISTRIBUTION PROGRESS BARS */}
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 flex items-center gap-2">
                          <HardHat className="w-4 h-4 text-amber-500" />
                          Workforce Composition
                        </h3>
                        <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                          {activeReport.totalManpower} Workers
                        </span>
                      </div>

                      <div className="space-y-3">
                        {/* Permanent */}
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-semibold text-gray-700 dark:text-gray-300">
                              Permanent Management &amp; Engineers
                            </span>
                            <span className="font-mono text-gray-500">
                              {activeReport.permanentCount} (
                              {Math.round((activeReport.permanentCount / (activeReport.totalManpower || 1)) * 100)}%)
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-indigo-500 rounded-full"
                              style={{
                                width: `${(activeReport.permanentCount / (activeReport.totalManpower || 1)) * 100}%`,
                              }}
                            />
                          </div>
                        </div>

                        {/* Contract */}
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-semibold text-gray-700 dark:text-gray-300">
                              Contract Technical &amp; Foremen
                            </span>
                            <span className="font-mono text-gray-500">
                              {activeReport.contractCount} (
                              {Math.round((activeReport.contractCount / (activeReport.totalManpower || 1)) * 100)}%)
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-purple-500 rounded-full"
                              style={{
                                width: `${(activeReport.contractCount / (activeReport.totalManpower || 1)) * 100}%`,
                              }}
                            />
                          </div>
                        </div>

                        {/* Casual Skilled */}
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-semibold text-gray-700 dark:text-gray-300">
                              Daily Casual Skilled Craftsmen
                            </span>
                            <span className="font-mono text-gray-500">
                              {activeReport.skilledCasualCount} (
                              {Math.round((activeReport.skilledCasualCount / (activeReport.totalManpower || 1)) * 100)}%)
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-amber-500 rounded-full"
                              style={{
                                width: `${(activeReport.skilledCasualCount / (activeReport.totalManpower || 1)) * 100}%`,
                              }}
                            />
                          </div>
                        </div>

                        {/* Casual Unskilled */}
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-semibold text-gray-700 dark:text-gray-300">
                              Daily Casual Helpers &amp; Flagmen
                            </span>
                            <span className="font-mono text-gray-500">
                              {activeReport.unskilledCasualCount} (
                              {Math.round((activeReport.unskilledCasualCount / (activeReport.totalManpower || 1)) * 100)}%)
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-yellow-500 rounded-full"
                              style={{
                                width: `${(activeReport.unskilledCasualCount / (activeReport.totalManpower || 1)) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center text-xs">
                        <span className="text-gray-500">Daily Labor Financial Accrual:</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                          {activeReport.totalDailyWages.toLocaleString()} ETB
                        </span>
                      </div>
                    </div>

                    {/* 2. MAJOR WORK ACTIVITIES EXECUTED */}
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-blue-500" />
                        Major Work Activities Done
                      </h3>
                      <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-gray-700 dark:text-gray-300 space-y-2 whitespace-pre-line leading-relaxed min-h-[140px]">
                        {activeReport.workActivities || "Standard civil and structural works executed as scheduled."}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-gray-500">
                        <span>
                          <strong>Chainage:</strong> {activeReport.chainageLocation || "General Site"}
                        </span>
                        <span>
                          <strong>Shift:</strong> {activeReport.shiftType}
                        </span>
                      </div>
                    </div>

                    {/* 3. HSE, ENVIRONMENT & SIGN-OFFS */}
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        HSE &amp; Environmental Telemetry
                      </h3>

                      <div className="space-y-2.5 text-xs">
                        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 flex items-start gap-2.5">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-emerald-800 dark:text-emerald-300 block">
                              Safety &amp; Accident Audit
                            </span>
                            <p className="text-emerald-700 dark:text-emerald-400 text-[11px] mt-0.5">
                              {activeReport.safetyIncidents}
                            </p>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
                          <span className="text-gray-600 dark:text-gray-400">Weather &amp; Hours Lost:</span>
                          <span className="font-bold text-gray-900 dark:text-white">
                            {activeReport.hoursLost > 0 ? `${activeReport.hoursLost} hrs lost to rain` : "0 hrs lost (Dry)"}
                          </span>
                        </div>

                        <div className="pt-2 border-t border-gray-100 dark:border-slate-800 space-y-1 text-[11px]">
                          <div className="flex justify-between">
                            <span className="text-gray-500">Prepared By:</span>
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              {activeReport.preparedBy}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Verified By:</span>
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              {activeReport.verifiedBy || "Tariku Moges"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Approved By:</span>
                            <span className="font-semibold text-gray-800 dark:text-gray-200">
                              {activeReport.approvedBy || "Abebe Kebede"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* EMPTY STATE WHEN NO REPORTS MATCH FILTERS */
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 space-y-4">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-gray-400">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  No Daily Manpower Records Found
                </h3>
                <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                  No reports match the selected filters ({selectedProjectId === "ALL" ? "All Projects" : projects.find((p) => p.id === selectedProjectId)?.name || "Selected Project"} • {effectiveDateRange.label}).
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProjectId("ALL");
                    setDateFilterPreset("all");
                    setSelectedShift("ALL");
                    setSearchQuery("");
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset All Filters</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingReport(null);
                    setIsNewModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Manpower For This Date</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DAILY CASUAL LABOR GANGS & WAGE SHEET             */}
      {/* ========================================================= */}
      {activeTab === "casual" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <HardHat className="w-4 h-4 text-amber-500" />
                Daily Casual Labor Muster Roll & Wage Sheet (የቀን ሰራተኞች የስም ዝርዝርና የቀን ክፍያ)
              </h2>
              <p className="text-xs text-gray-500">
                Detailed gang breakdown for [{activeReport?.projectCode}] {activeReport?.projectName} on {activeReport?.reportDateEth}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportCsv}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
                Export CSV
              </button>
              <button
                onClick={() => {
                  setEditingReport(activeReport);
                  setIsNewModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Add / Edit Gangs
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3.5">Trade & Category</th>
                    <th className="p-3.5">Gang Leader & Roster</th>
                    <th className="p-3.5 text-center">Headcount</th>
                    <th className="p-3.5 text-right">Daily Rate (ETB)</th>
                    <th className="p-3.5 text-center">Regular (h)</th>
                    <th className="p-3.5 text-center">Overtime (h)</th>
                    <th className="p-3.5 text-right">Total Accrued (ETB)</th>
                    <th className="p-3.5">Task & Location</th>
                    <th className="p-3.5 text-center">Payment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {activeReport?.dailyLaborRoster?.map((gang) => (
                    <tr key={gang.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-850/50">
                      <td className="p-3.5 font-bold">
                        <span className="text-gray-900 dark:text-white block">{gang.trade}</span>
                        {gang.tradeAmharic && (
                          <span className="text-[11px] font-normal text-gray-500 block">
                            {gang.tradeAmharic}
                          </span>
                        )}
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-bold ${
                            gang.skillLevel === "SKILLED"
                              ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                              : gang.skillLevel === "SEMI_SKILLED"
                              ? "bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300"
                              : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300"
                          }`}
                        >
                          {gang.skillLevel}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span className="font-bold text-gray-900 dark:text-white block">
                          {gang.gangLeader}
                        </span>
                        {gang.workerNames && (
                          <span className="text-[10px] text-gray-500 block max-w-xs truncate">
                            {gang.workerNames}
                          </span>
                        )}
                      </td>

                      <td className="p-3.5 text-center font-mono font-black text-sm text-gray-900 dark:text-white">
                        {gang.workerCount}
                      </td>

                      <td className="p-3.5 text-right font-mono text-gray-700 dark:text-gray-300">
                        {gang.dailyRate.toLocaleString()}
                      </td>

                      <td className="p-3.5 text-center font-mono text-gray-600 dark:text-gray-400">
                        {gang.regularHours}
                      </td>

                      <td className="p-3.5 text-center font-mono font-bold text-amber-600 dark:text-amber-400">
                        {gang.otHours}
                      </td>

                      <td className="p-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                        {gang.totalPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>

                      <td className="p-3.5 max-w-xs">
                        <span className="text-gray-800 dark:text-gray-200 block text-xs">
                          {gang.taskDescription}
                        </span>
                      </td>

                      <td className="p-3.5 text-center">
                        <span
                          className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            gang.paymentStatus === "PAID_DAILY_CASH"
                              ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                              : gang.paymentStatus === "TELEBIRR_DISBURSED"
                              ? "bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300"
                              : "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                          }`}
                        >
                          {gang.paymentStatus.replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50 dark:bg-slate-800 font-bold border-t border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white">
                  <tr>
                    <td colSpan={2} className="p-3.5 text-right uppercase text-[11px]">
                      Total Casual Labor Workforce:
                    </td>
                    <td className="p-3.5 text-center font-black text-sm">
                      {activeReport?.dailyCasualCount || 0}
                    </td>
                    <td colSpan={3} className="p-3.5 text-right uppercase text-[11px]">
                      Total Daily Wages Accrued:
                    </td>
                    <td className="p-3.5 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 text-base">
                      {activeReport?.totalDailyWages?.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td colSpan={2} className="p-3.5 text-[11px] text-gray-500">
                      Total Overtime: {activeReport?.totalOvertimeHours} hours
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: CONTRACT STAFF ATTENDANCE                         */}
      {/* ========================================================= */}
      {activeTab === "contract" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-purple-500" />
                Contract Employees Daily Attendance (በውል የተቀጠሩ ሠራተኞች)
              </h2>
              <p className="text-xs text-gray-500">
                Site Surveyors, Structural Foremen, Material Testing Technicians, and Project Clerks
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300">
              {activeReport?.contractCount || 0} Present Today
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3.5">Employee Name & Code</th>
                    <th className="p-3.5">Position & Department</th>
                    <th className="p-3.5 text-center">Attendance Status</th>
                    <th className="p-3.5 text-center">Shift</th>
                    <th className="p-3.5 text-center">Regular (h)</th>
                    <th className="p-3.5 text-center">Overtime (h)</th>
                    <th className="p-3.5">Assigned Zone / Work Station</th>
                    <th className="p-3.5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {activeReport?.contractRoster?.map((c, i) => (
                    <tr key={c.employeeId || i} className="hover:bg-gray-50/50 dark:hover:bg-slate-850/50">
                      <td className="p-3.5">
                        <span className="font-bold text-gray-900 dark:text-white block">
                          {c.name}
                        </span>
                        <span className="text-[10px] font-mono text-gray-500">
                          {c.employeeCode}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-gray-800 dark:text-gray-200 block">
                          {c.position}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          {c.department}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            c.attendanceStatus === "PRESENT"
                              ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                              : c.attendanceStatus === "HALF_DAY"
                              ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                              : "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300"
                          }`}
                        >
                          {c.attendanceStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-center text-gray-700 dark:text-gray-300 font-medium">
                        {c.shiftType}
                      </td>
                      <td className="p-3.5 text-center font-mono text-gray-700 dark:text-gray-300">
                        {c.hoursWorked}
                      </td>
                      <td className="p-3.5 text-center font-mono font-bold text-purple-600 dark:text-purple-400">
                        {c.otHours}
                      </td>
                      <td className="p-3.5 text-gray-800 dark:text-gray-200">
                        {c.assignedZone || "Site Operations Area"}
                      </td>
                      <td className="p-3.5 text-gray-500 text-[11px]">
                        {c.remarks || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: PERMANENT STAFF SITE ROSTER                       */}
      {/* ========================================================= */}
      {activeTab === "permanent" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-500" />
                Permanent Staff Site Roster (ቋሚ ሠራተኞች)
              </h2>
              <p className="text-xs text-gray-500">
                Project Managers, Resident Engineers, Central Storekeepers, and Quality Assurance Specialists
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
              {activeReport?.permanentCount || 0} Present Today
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3.5">Staff Name & ID</th>
                    <th className="p-3.5">Designation & Department</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-center">Hours</th>
                    <th className="p-3.5">Duty Station</th>
                    <th className="p-3.5">Supervised Activities</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {activeReport?.permanentRoster?.map((p, i) => (
                    <tr key={p.employeeId || i} className="hover:bg-gray-50/50 dark:hover:bg-slate-850/50">
                      <td className="p-3.5">
                        <span className="font-bold text-gray-900 dark:text-white block">
                          {p.name}
                        </span>
                        <span className="text-[10px] font-mono text-gray-500">
                          {p.employeeCode}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-gray-800 dark:text-gray-200 block">
                          {p.position}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          {p.department}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            p.attendanceStatus === "PRESENT"
                              ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                              : p.attendanceStatus === "HALF_DAY"
                              ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                              : "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300"
                          }`}
                        >
                          {p.attendanceStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-center font-mono text-gray-700 dark:text-gray-300">
                        {p.hoursWorked}
                      </td>
                      <td className="p-3.5 text-gray-800 dark:text-gray-200">
                        {p.dutyStation || "Site Camp / Field Office"}
                      </td>
                      <td className="p-3.5 text-gray-600 dark:text-gray-400">
                        {p.supervisedActivities || "Daily site engineering supervision"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: TRADE & GANG DISTRIBUTION MATRIX                  */}
      {/* ========================================================= */}
      {activeTab === "distribution" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-2">
              <Layers className="w-4 h-4 text-emerald-500" />
              Trade & Gang Distribution by Construction Activity
            </h2>
            <p className="text-xs text-gray-500 mb-6">
              Manpower allocation mapped to work breakdown structure (WBS) stations and activity zones.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeReport?.gangDistribution?.map((dist, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900 dark:text-white text-xs">
                      {dist.trade}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                      {dist.count} Workers
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-300">
                    <strong>Activity:</strong> {dist.activity}
                  </div>
                  <div className="text-[11px] text-gray-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-gray-400" />
                    <span>{dist.location}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 6: HISTORICAL DAILY MANPOWER STREAM                  */}
      {/* ========================================================= */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold border-b border-gray-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3.5">Report No & Date</th>
                    <th className="p-3.5">Project Site</th>
                    <th className="p-3.5 text-center">Shift</th>
                    <th className="p-3.5 text-center">Total Staff</th>
                    <th className="p-3.5 text-center">Casual Gangs</th>
                    <th className="p-3.5 text-right">Daily Wages (ETB)</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredReports.map((r) => (
                    <tr
                      key={r.id}
                      className={`hover:bg-gray-50/50 dark:hover:bg-slate-850/50 cursor-pointer ${
                        r.id === activeReport?.id ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
                      }`}
                      onClick={() => setSelectedReportId(r.id)}
                    >
                      <td className="p-3.5">
                        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 block">
                          {r.reportNumber}
                        </span>
                        <span className="text-[11px] font-semibold text-gray-800 dark:text-gray-200 block">
                          {new Date(r.reportDate).toLocaleDateString("en-US", { dateStyle: "medium" })}
                        </span>
                        <span className="text-[10px] text-gray-500 font-mono">
                          {r.reportDateEth}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span className="font-bold text-gray-900 dark:text-white block">
                          [{r.projectCode}] {r.projectName}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          {r.projectLocation || "Addis Ababa"}
                        </span>
                      </td>

                      <td className="p-3.5 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-medium">
                          {r.shiftType.replace("_", " ")}
                        </span>
                      </td>

                      <td className="p-3.5 text-center">
                        <span className="font-black text-sm text-gray-900 dark:text-white block">
                          {r.totalManpower}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          {r.permanentCount} Perm • {r.contractCount} Cont
                        </span>
                      </td>

                      <td className="p-3.5 text-center">
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                          {r.dailyCasualCount} workers
                        </span>
                        <span className="text-[10px] text-gray-500 block">
                          ({r.dailyLaborRoster.length} gangs)
                        </span>
                      </td>

                      <td className="p-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {r.totalDailyWages.toLocaleString()} ETB
                      </td>

                      <td className="p-3.5 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                          {r.status}
                        </span>
                      </td>

                      <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedReportId(r.id);
                              setActiveTab("summary");
                            }}
                            title="Inspect Summary"
                            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 hover:text-blue-600 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedReportId(r.id);
                              setIsPrintModalOpen(true);
                            }}
                            title="Print Form OF/TNT/HR/019"
                            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 hover:text-blue-600 cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingReport(r);
                              setIsNewModalOpen(true);
                            }}
                            title="Edit Report"
                            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 hover:text-amber-600 cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(r.id)}
                            disabled={deletingId === r.id}
                            title="Delete Report"
                            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 7: CASUAL LABOR PAYROLL ROLLUP & SETTLEMENT          */}
      {/* ========================================================= */}
      {activeTab === "settlement" && (
        <div className="space-y-6">
          {/* CONTROL & FILTER STRIP */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                  FORM MODEL CLP-01
                </span>
                <h2 className="text-base font-black text-gray-900 dark:text-white mt-1 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-500" />
                  Casual Labor Payroll Rollup &amp; Settlement
                  <span className="text-xs font-normal text-gray-500">
                    (የቀን ሠራተኞች የክፍያ ማጠቃለያና መክፈያ ሰነድ)
                  </span>
                </h2>
                <p className="text-xs text-gray-500">
                  Aggregates all daily casual labor muster rolls over a pay cycle into an audited payment voucher with Mobile Money (Telebirr/CBE Birr) or Cash disbursement and GL reconciliation.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {rollupData && (
                  <>
                    <button
                      onClick={handleExportMobileMoneyCsv}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                      <span>Export Telebirr / CBE CSV</span>
                    </button>
                    <button
                      onClick={() => setIsCasualPrintOpen(true)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Form CLP-01 Sheet</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* SELECTION ROW */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Project Site (የስራ ቦታ)
                </label>
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search project..."
                  value={rollupProjectId}
                  onChange={(val) => {
                    setRollupProjectId(val);
                    fetchRollup(val, rollupStartDate, rollupEndDate);
                  }}
                  options={projects.map((p) => ({
                    value: p.id,
                    label: `[${p.code}] ${p.name}`,
                  }))}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Cycle Start Date
                </label>
                <input
                  type="date"
                  value={rollupStartDate}
                  onChange={(e) => {
                    setRollupStartDate(e.target.value);
                    fetchRollup(rollupProjectId, e.target.value, rollupEndDate);
                  }}
                  className="w-full text-xs px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Cycle End Date
                </label>
                <input
                  type="date"
                  value={rollupEndDate}
                  onChange={(e) => {
                    setRollupEndDate(e.target.value);
                    fetchRollup(rollupProjectId, rollupStartDate, e.target.value);
                  }}
                  className="w-full text-xs px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => fetchRollup()}
                  disabled={isLoadingRollup}
                  className="w-full px-4 py-2 text-xs font-bold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isLoadingRollup ? "Refreshing..." : "Recompute Rollup"}
                </button>
              </div>
            </div>
          </div>

          {/* STATUS NOTIFICATIONS */}
          {settlementSuccessMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{settlementSuccessMsg}</span>
            </div>
          )}
          {settlementErrorMsg && (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{settlementErrorMsg}</span>
            </div>
          )}

          {/* ROLLUP DATA DISPLAY */}
          {rollupData && (
            <>
              {/* 4 SUMMARY METRICS */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
                  <span className="text-[10px] font-bold text-gray-500 uppercase block">
                    Total Worker-Days
                  </span>
                  <span className="text-2xl font-black font-mono text-gray-900 dark:text-white">
                    {rollupData.totalWorkerDays}
                  </span>
                  <span className="text-[10px] text-gray-500 block">Across {rollupData.totalReports} daily reports</span>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
                  <span className="text-[10px] font-bold text-gray-500 uppercase block">
                    Regular Wages
                  </span>
                  <span className="text-xl font-black font-mono text-gray-900 dark:text-white">
                    {rollupData.totalRegularWages.toLocaleString()} <span className="text-xs font-normal">ETB</span>
                  </span>
                  <span className="text-[10px] text-gray-500 block">8h standard daily wages</span>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
                  <span className="text-[10px] font-bold text-gray-500 uppercase block">
                    Statutory Overtime
                  </span>
                  <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400">
                    +{rollupData.totalOvertimePay.toLocaleString()} <span className="text-xs font-normal">ETB</span>
                  </span>
                  <span className="text-[10px] text-gray-500 block">1.5x Overtime premium</span>
                </div>

                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/20 dark:bg-emerald-950/20 shadow-xs">
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase block">
                    Gross Payroll Payable
                  </span>
                  <span className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                    {rollupData.grossPayable.toLocaleString()} <span className="text-xs font-normal">ETB</span>
                  </span>
                  <span className="text-[10px] text-gray-500 block">
                    Pending: <strong>{rollupData.pendingPayable.toLocaleString()} ETB</strong>
                  </span>
                </div>
              </div>

              {/* GANG ROLLUP SCHEDULE TABLE */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
                <div className="px-5 py-3.5 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                    <HardHat className="w-4 h-4 text-amber-500" />
                    Gang Muster Roll Schedule ({rollupData.gangs.length} Gangs)
                  </h3>
                  <span className="text-xs font-mono text-gray-500">
                    Cycle: {rollupData.startDateEth} - {rollupData.endDateEth}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold border-b border-gray-200 dark:border-slate-800">
                      <tr>
                        <th className="p-3 w-8 text-center">No</th>
                        <th className="p-3">Trade &amp; Gang Leader</th>
                        <th className="p-3 text-center">Skill Tier</th>
                        <th className="p-3 text-center">Days Worked</th>
                        <th className="p-3 text-center">Worker-Days</th>
                        <th className="p-3 text-right">Daily Rate (ETB)</th>
                        <th className="p-3 text-right">Regular Wages</th>
                        <th className="p-3 text-right">Overtime Pay</th>
                        <th className="p-3 text-right">Gross Payable</th>
                        <th className="p-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {rollupData.gangs.map((gang, idx) => (
                        <tr key={gang.gangKey} className="hover:bg-gray-50/50 dark:hover:bg-slate-850/50">
                          <td className="p-3 text-center font-mono text-gray-400">{idx + 1}</td>
                          <td className="p-3">
                            <span className="font-bold text-gray-900 dark:text-white block">
                              {gang.gangLeader}
                            </span>
                            <span className="text-[11px] text-gray-500 block">
                              {gang.trade} {gang.tradeAmharic ? `(${gang.tradeAmharic})` : ""}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 uppercase">
                              {gang.skillLevel.replace("_", " ")}
                            </span>
                          </td>
                          <td className="p-3 text-center font-mono font-semibold">{gang.daysWorked}</td>
                          <td className="p-3 text-center font-mono font-bold text-blue-600 dark:text-blue-400">{gang.workerDays}</td>
                          <td className="p-3 text-right font-mono">{gang.dailyRate.toLocaleString()}</td>
                          <td className="p-3 text-right font-mono">{gang.totalRegularPay.toLocaleString()}</td>
                          <td className="p-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                            {gang.totalOtPay.toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                            {gang.grossPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                                gang.paymentStatus === "PAID_SETTLED"
                                  ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                                  : "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                              }`}
                            >
                              {gang.paymentStatus === "PAID_SETTLED" ? "SETTLED" : "PENDING"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gray-50 dark:bg-slate-800 font-bold border-t border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white">
                      <tr>
                        <td colSpan={4} className="p-3 text-right uppercase text-[11px]">
                          Grand Total Casual Labor Accrual:
                        </td>
                        <td className="p-3 text-center font-black">{rollupData.totalWorkerDays}</td>
                        <td className="p-3" />
                        <td className="p-3 text-right font-mono">{rollupData.totalRegularWages.toLocaleString()}</td>
                        <td className="p-3 text-right font-mono">{rollupData.totalOvertimePay.toLocaleString()}</td>
                        <td className="p-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 text-base">
                          {rollupData.grossPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </td>
                        <td className="p-3" />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* DISBURSEMENT & GL SETTLEMENT ACTION BOX */}
              <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      Disburse &amp; Settle Casual Labor Payroll
                    </h3>
                    <p className="text-xs text-gray-500">
                      Executes statutory paymaster disbursement, marks muster rolls as settled, and posts balancing Journal Voucher to General Ledger.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    Net Due: {rollupData.pendingPayable.toLocaleString()} ETB
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-gray-100 dark:border-slate-800">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Disbursement Channel (የክፍያ መንገድ)
                    </label>
                    <select
                      value={settlementMethod}
                      onChange={(e) => setSettlementMethod(e.target.value as any)}
                      className="w-full text-xs px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white font-medium"
                    >
                      <option value="DIRECT_CASH">Direct Cash at Site (Model 19 Voucher &amp; Signature Sheet)</option>
                      <option value="TELEBIRR">Telebirr Enterprise Bulk Disbursement</option>
                      <option value="CBE_BIRR">Commercial Bank of Ethiopia (CBE Birr)</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-end">
                    <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settlementPostToGL}
                        onChange={(e) => setSettlementPostToGL(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Post Journal Voucher to General Ledger (Accounts 5100 / 1000)</span>
                    </label>
                    <span className="text-[10px] text-gray-500 mt-1">
                      Debit: 5100 Direct Construction Labor • Credit: 1000 Cash in Bank
                    </span>
                  </div>

                  <div className="flex items-end justify-end gap-2">
                    <button
                      onClick={handleSettleRollup}
                      disabled={isSettling || rollupData.pendingPayable <= 0}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isSettling ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Processing Payout...</span>
                        </>
                      ) : (
                        <>
                          <DollarSign className="w-4 h-4" />
                          <span>Disburse &amp; Settle Payroll ({rollupData.pendingPayable.toLocaleString()} ETB)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* MODALS */}
      <NewDailyManpowerModal
        isOpen={isNewModalOpen}
        onClose={() => {
          setIsNewModalOpen(false);
          setEditingReport(null);
        }}
        projects={projects}
        employees={employees}
        initialData={editingReport}
        onSuccess={() => {
          window.location.reload();
        }}
      />

      <PrintableDailyManpowerModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        report={activeReport}
        letterheadSettings={letterheadSettings}
      />

      <PrintableCasualPayrollModal
        isOpen={isCasualPrintOpen}
        onClose={() => setIsCasualPrintOpen(false)}
        rollup={rollupData}
        letterheadSettings={letterheadSettings}
        paymentMethod={settlementMethod}
      />

      <PrintableEnterpriseManpowerModal
        isOpen={isEnterprisePrintOpen}
        onClose={() => setIsEnterprisePrintOpen(false)}
        breakdown={projectBreakdown}
        periodKpis={periodKpis}
        effectiveDateLabel={effectiveDateRange.label}
        letterheadSettings={letterheadSettings}
      />
    </div>
  );
}
