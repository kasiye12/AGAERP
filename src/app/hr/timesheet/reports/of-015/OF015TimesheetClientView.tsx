"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Clock,
  ArrowLeft,
  HardHat,
  FileSpreadsheet,
  Search,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  Users,
  Scale,
  Eye,
  Printer,
  X,
  Moon,
  Sun,
  Calendar,
  Flag,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { STATUTORY_OVERTIME_TIERS } from "@/lib/statutoryOvertime";
import {
  buildOF015TimesheetExcelXml,
  downloadStyledExcelFile,
} from "@/lib/styledExcelExport";
import { SearchableSelect } from "@/components/common/SearchableSelect";

export interface SerializedOF015Timesheet {
  id: string;
  timesheetNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic: string | null;
  department: string;
  departmentAmharic: string | null;
  position: string;
  positionAmharic: string | null;
  projectName: string | null;
  workLocation: string;
  month: number;
  year: number;
  periodName: string;
  basicSalary: number;
  scheduledDays: number;
  daysPresent: number;
  daysOnLeave: number;
  daysAbsent: number;
  regularHours: number;
  dayOtHours: number;
  nightOtHours: number;
  restDayOtHours: number;
  holidayOtHours: number;
  totalOtHours: number;
  hourlyRate: number;
  dayOtPay: number;
  nightOtPay: number;
  restDayOtPay: number;
  holidayOtPay: number;
  grossOtPay: number;
  dutyDescription: string | null;
  timekeeperName: string | null;
  supervisorName: string | null;
  remarks: string | null;
  status: string;
  syncedToPayroll: boolean;
  dateGenerated: string;
}

interface OF015TimesheetClientViewProps {
  timesheets: SerializedOF015Timesheet[];
  generatedBy: string;
}

export function OF015TimesheetClientView({
  timesheets,
  generatedBy,
}: OF015TimesheetClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "ledger" | "overtime" | "payroll" | "governance"
  >("ledger");
  const [searchTerm, setSearchTerm] = useState("");
  const [periodFilter, setPeriodFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [inspectSheet, setInspectSheet] =
    useState<SerializedOF015Timesheet | null>(null);

  const uniquePeriods = useMemo(() => {
    const periods = new Set<string>();
    timesheets.forEach((t) => {
      if (t.periodName) periods.add(t.periodName);
    });
    return Array.from(periods);
  }, [timesheets]);

  const filteredTimesheets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return timesheets.filter((t) => {
      if (periodFilter !== "ALL" && t.periodName !== periodFilter) return false;
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (
        q &&
        !t.timesheetNo.toLowerCase().includes(q) &&
        !t.employeeName.toLowerCase().includes(q) &&
        !t.employeeCode.toLowerCase().includes(q) &&
        !t.department.toLowerCase().includes(q) &&
        !t.workLocation.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [timesheets, periodFilter, statusFilter, searchTerm]);

  const kpis = useMemo(() => {
    let totalPresentDays = 0;
    let totalScheduledDays = 0;
    let totalRegularHours = 0;
    let totalDayOtHours = 0;
    let totalNightOtHours = 0;
    let totalRestOtHours = 0;
    let totalHolidayOtHours = 0;
    let totalOtHours = 0;
    let totalDayOtPay = 0;
    let totalNightOtPay = 0;
    let totalRestOtPay = 0;
    let totalHolidayOtPay = 0;
    let totalGrossOtPay = 0;
    let syncedCount = 0;
    let approvedCount = 0;

    for (const ts of filteredTimesheets) {
      totalPresentDays += ts.daysPresent;
      totalScheduledDays += ts.scheduledDays;
      totalRegularHours += ts.regularHours;
      totalDayOtHours += ts.dayOtHours;
      totalNightOtHours += ts.nightOtHours;
      totalRestOtHours += ts.restDayOtHours;
      totalHolidayOtHours += ts.holidayOtHours;
      totalOtHours += ts.totalOtHours;
      totalDayOtPay += ts.dayOtPay;
      totalNightOtPay += ts.nightOtPay;
      totalRestOtPay += ts.restDayOtPay;
      totalHolidayOtPay += ts.holidayOtPay;
      totalGrossOtPay += ts.grossOtPay;
      if (ts.syncedToPayroll) syncedCount++;
      if (ts.status === "APPROVED") approvedCount++;
    }

    const attendanceRate =
      totalScheduledDays > 0
        ? Math.round((totalPresentDays / totalScheduledDays) * 1000) / 10
        : 0;

    return {
      totalSheets: filteredTimesheets.length,
      totalPresentDays,
      totalScheduledDays,
      attendanceRate,
      totalRegularHours,
      totalDayOtHours,
      totalNightOtHours,
      totalRestOtHours,
      totalHolidayOtHours,
      totalOtHours,
      totalDayOtPay,
      totalNightOtPay,
      totalRestOtPay,
      totalHolidayOtPay,
      totalGrossOtPay,
      syncedCount,
      approvedCount,
    };
  }, [filteredTimesheets]);

  const payrollAuditExceptions = useMemo(() => {
    return filteredTimesheets.filter(
      (t) =>
        !t.syncedToPayroll ||
        t.status !== "APPROVED" ||
        t.totalOtHours > 48 ||
        t.daysAbsent > 5
    );
  }, [filteredTimesheets]);

  const handleExportExcel = () => {
    const xml = buildOF015TimesheetExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy,
        periodLabel: periodFilter === "ALL" ? "All Logged Periods" : periodFilter,
        totalSheets: kpis.totalSheets,
        totalPresentDays: kpis.totalPresentDays,
        totalRegularHours: kpis.totalRegularHours,
        totalOtHours: kpis.totalOtHours,
        totalGrossOtPay: kpis.totalGrossOtPay,
        items: filteredTimesheets.map((t) => ({
          timesheetNo: t.timesheetNo,
          employeeCode: t.employeeCode,
          employeeName: t.employeeName,
          department: t.department,
          position: t.position,
          workLocation: t.workLocation,
          periodName: t.periodName,
          scheduledDays: t.scheduledDays,
          daysPresent: t.daysPresent,
          daysOnLeave: t.daysOnLeave,
          daysAbsent: t.daysAbsent,
          regularHours: t.regularHours,
          dayOtHours: t.dayOtHours,
          nightOtHours: t.nightOtHours,
          restDayOtHours: t.restDayOtHours,
          holidayOtHours: t.holidayOtHours,
          totalOtHours: t.totalOtHours,
          hourlyRate: t.hourlyRate,
          dayOtPay: t.dayOtPay,
          nightOtPay: t.nightOtPay,
          restDayOtPay: t.restDayOtPay,
          holidayOtPay: t.holidayOtPay,
          grossOtPay: t.grossOtPay,
          status: t.status,
          syncedToPayroll: t.syncedToPayroll,
        })),
      },
      {
        companyNameAm: settings.companyNameAm,
        companyNameEn: settings.companyNameEn,
      }
    );

    const dateTag = new Date().toISOString().split("T")[0].replace(/-/g, "");
    downloadStyledExcelFile(xml, `OF_AGA_HR_015_Site_Timesheet_${dateTag}.xls`);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 pb-16">
      {/* Executive Dark Amber Banner */}
      <div className="bg-gradient-to-br from-slate-950 via-amber-950 to-slate-900 text-white rounded-2xl border border-slate-800 p-6 shadow-lg print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <CompanyLogo size={52} showRing className="shrink-0 bg-white/10" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href="/hr/timesheet"
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Timekeeping Hub
                </Link>
                <Link
                  href="/hr/manpower"
                  className="inline-flex items-center gap-1 text-xs font-bold text-amber-200 hover:text-white bg-amber-900/50 px-2.5 py-1 rounded-lg border border-amber-700/60 transition"
                >
                  <HardHat className="w-3.5 h-3.5" />
                  Daily Manpower (DMR-01)
                </Link>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-400/30 font-mono">
                  FORM OF/AGA/HR/015 &bull; MODEL TS-01
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-2">
                Site Timekeeping, Attendance &amp; Statutory Overtime Dossier
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                የሳይት ሠራተኞች የሰዓት እና የትርፍ ሰዓት መቆጣጠሪያ መዝገብ &bull; Ethiopian Labour Proclamation No. 1156/2019 (Art. 61–68)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Styled Excel (OF-015)
            </button>
            <PrintButton label="Print Official Dossier" />
          </div>
        </div>
      </div>

      {/* Print-Only Formal Letterhead */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black uppercase text-slate-900">
              {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"} |{" "}
              {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
            </h2>
            <p className="text-xs font-bold text-slate-700">
              SITE TIMEKEEPING, ATTENDANCE &amp; STATUTORY OVERTIME DOSSIER (OF/AGA/HR/015 &bull; MODEL TS-01)
            </p>
          </div>
          <div className="text-right text-xs font-mono text-slate-700">
            <div>Generated: {formatDeterministicDate(new Date())}</div>
            <div>By: {generatedBy}</div>
          </div>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Timesheet Vouchers</span>
            <Users className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {kpis.totalSheets}{" "}
            <span className="text-xs font-medium text-slate-500">Dossiers</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Present: <strong>{kpis.totalPresentDays} Days</strong></span>
            <span className="text-emerald-600 font-bold">{kpis.attendanceRate}% Att.</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-600 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Regular Productive Hours</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400">
            {kpis.totalRegularHours.toLocaleString("en-US", {
              maximumFractionDigits: 1,
            })}{" "}
            <span className="text-xs font-medium text-slate-500">Hrs (Art. 61)</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Base Divisor: <strong>208 hrs/mo</strong></span>
            <span>8h/day &bull; 48h/wk</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-purple-600 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>4-Tier Statutory OT Hours</span>
            <Layers className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-purple-600 dark:text-purple-400">
            {kpis.totalOtHours.toLocaleString("en-US", {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })}{" "}
            <span className="text-xs font-medium text-slate-500">Raw OT Hrs</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Day: <strong>{kpis.totalDayOtHours.toFixed(1)}</strong> | Ngt: <strong>{kpis.totalNightOtHours.toFixed(1)}</strong></span>
            <span>R/H: {(kpis.totalRestOtHours + kpis.totalHolidayOtHours).toFixed(1)}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-600 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Gross Statutory OT Pay</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {kpis.totalGrossOtPay.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-medium text-slate-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Payroll Synced: <strong>{kpis.syncedCount}/{kpis.totalSheets}</strong></span>
            <span className="font-mono">Art. 68 Payout</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs & Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              {
                id: "ledger",
                label: "Monthly Timesheet Ledger",
                count: filteredTimesheets.length,
              },
              {
                id: "overtime",
                label: "4-Tier Overtime Breakdown",
                count: 4,
              },
              {
                id: "payroll",
                label: "Payroll Sync & Exception Audit",
                count: payrollAuditExceptions.length,
              },
              {
                id: "governance",
                label: "5-Tier Signatures & Proclamation 1156",
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-slate-900 dark:bg-amber-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      activeTab === tab.id
                        ? "bg-white/20 text-white"
                        : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search TS#, ID, employee, site..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 w-56"
              />
            </div>

            <div className="min-w-[180px]">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search payroll period..."
                value={periodFilter}
                onChange={setPeriodFilter}
                options={[
                  { value: "ALL", label: "All Payroll Periods" },
                  ...uniquePeriods.map((p) => ({ value: p, label: p })),
                ]}
              />
            </div>

            <div className="min-w-[150px]">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search status..."
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "APPROVED", label: "Approved" },
                  { value: "SUBMITTED", label: "Submitted" },
                  { value: "DRAFT", label: "Draft" },
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {/* DESK 1: Monthly Timesheet Ledger */}
      {activeTab === "ledger" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white">
                Official Site Timekeeping &amp; Overtime Ledger (OF/AGA/HR/015)
              </h2>
              <p className="text-xs text-slate-500">
                Complete attendance reconciliation, regular hours, 4-tier Art. 68 multipliers, and payroll sync status
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-500">
              {filteredTimesheets.length} Records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-bold uppercase text-[11px]">
                  <th className="py-3 px-3">Voucher No</th>
                  <th className="py-3 px-3">Employee &amp; Dept</th>
                  <th className="py-3 px-3">Site / Period</th>
                  <th className="py-3 px-3 text-center">Present / Sched</th>
                  <th className="py-3 px-3 text-right">Reg Hrs</th>
                  <th className="py-3 px-3 text-right">Day (1.25x)</th>
                  <th className="py-3 px-3 text-right">Night (1.50x)</th>
                  <th className="py-3 px-3 text-right">Rest (2.00x)</th>
                  <th className="py-3 px-3 text-right">Hol (2.50x)</th>
                  <th className="py-3 px-3 text-right">Gross OT (ETB)</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center print:hidden">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredTimesheets.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="py-10 text-center text-slate-500"
                    >
                      No timesheet dossiers match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredTimesheets.map((ts) => (
                    <tr
                      key={ts.id}
                      className="hover:bg-amber-50/40 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3 font-mono font-bold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        {ts.timesheetNo}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {ts.employeeName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {ts.employeeCode} &bull; {ts.department}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-700 dark:text-slate-300">
                          {ts.projectName || ts.workLocation}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {ts.periodName}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {ts.daysPresent}
                        </span>
                        <span className="text-slate-400">
                          /{ts.scheduledDays}
                        </span>
                        {ts.daysAbsent > 0 && (
                          <div className="text-[10px] text-rose-600 font-semibold">
                            -{ts.daysAbsent} Abs
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-700 dark:text-slate-300">
                        {ts.regularHours.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-blue-700 dark:text-blue-400">
                        {ts.dayOtHours.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-purple-700 dark:text-purple-400">
                        {ts.nightOtHours.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-amber-700 dark:text-amber-400">
                        {ts.restDayOtHours.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-rose-700 dark:text-rose-400">
                        {ts.holidayOtHours.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-black text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {ts.grossOtPay.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            ts.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : ts.status === "SUBMITTED"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {ts.status}
                        </span>
                        {ts.syncedToPayroll && (
                          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                            Payroll Synced
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center print:hidden">
                        <button
                          onClick={() => setInspectSheet(ts)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-100 dark:bg-slate-800 dark:hover:bg-amber-950/60 text-slate-700 dark:text-slate-200 font-bold text-[11px] transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Voucher
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DESK 2: 4-Tier Overtime Breakdown */}
      {activeTab === "overtime" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                tier: STATUTORY_OVERTIME_TIERS.DAY,
                hours: kpis.totalDayOtHours,
                pay: kpis.totalDayOtPay,
                icon: Sun,
                accent: "border-t-blue-600 text-blue-700 dark:text-blue-400",
              },
              {
                tier: STATUTORY_OVERTIME_TIERS.NIGHT,
                hours: kpis.totalNightOtHours,
                pay: kpis.totalNightOtPay,
                icon: Moon,
                accent: "border-t-purple-600 text-purple-700 dark:text-purple-400",
              },
              {
                tier: STATUTORY_OVERTIME_TIERS.REST_DAY,
                hours: kpis.totalRestOtHours,
                pay: kpis.totalRestOtPay,
                icon: Calendar,
                accent: "border-t-amber-600 text-amber-700 dark:text-amber-400",
              },
              {
                tier: STATUTORY_OVERTIME_TIERS.HOLIDAY,
                hours: kpis.totalHolidayOtHours,
                pay: kpis.totalHolidayOtPay,
                icon: Flag,
                accent: "border-t-rose-600 text-rose-700 dark:text-rose-400",
              },
            ].map(({ tier, hours, pay, icon: Icon, accent }) => (
              <div
                key={tier.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 p-5 shadow-xs ${accent}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                    {tier.statutoryArticle} &bull; {tier.multiplier.toFixed(2)}x
                  </span>
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white mt-3">
                  {tier.nameEn}
                </h3>
                <p className="text-[11px] text-slate-500">{tier.nameAm}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-baseline justify-between">
                  <div>
                    <div className="text-xl font-black font-mono">
                      {hours.toFixed(1)} hrs
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Weighted: {(hours * tier.multiplier).toFixed(1)} hrs
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black font-mono text-emerald-700 dark:text-emerald-400">
                      ETB {pay.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-[10px] text-slate-500">Total Tier Payout</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <h3 className="text-sm font-black text-slate-900 dark:text-white mb-3">
              Statutory Overtime Tier Payout Ledger (Art. 68 Proclamation No. 1156/2019)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-bold uppercase text-[11px]">
                    <th className="py-2.5 px-3">Employee</th>
                    <th className="py-2.5 px-3 text-right">Basic Salary</th>
                    <th className="py-2.5 px-3 text-right">Hourly Rate (/208)</th>
                    <th className="py-2.5 px-3 text-right">Day OT Pay</th>
                    <th className="py-2.5 px-3 text-right">Night OT Pay</th>
                    <th className="py-2.5 px-3 text-right">Rest Day Pay</th>
                    <th className="py-2.5 px-3 text-right">Holiday Pay</th>
                    <th className="py-2.5 px-3 text-right">Gross OT Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredTimesheets.map((ts) => (
                    <tr key={ts.id}>
                      <td className="py-2.5 px-3">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {ts.employeeName}
                        </span>{" "}
                        <span className="text-slate-400 font-mono">
                          ({ts.employeeCode})
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {ts.basicSalary.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {ts.hourlyRate.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-blue-700 dark:text-blue-400">
                        {ts.dayOtPay.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-purple-700 dark:text-purple-400">
                        {ts.nightOtPay.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-amber-700 dark:text-amber-400">
                        {ts.restDayOtPay.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-rose-700 dark:text-rose-400">
                        {ts.holidayOtPay.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-black text-emerald-700 dark:text-emerald-400">
                        {ts.grossOtPay.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* DESK 3: Payroll Sync & Exception Audit */}
      {activeTab === "payroll" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Payroll Synchronization &amp; Statutory Cap Exceptions (Art. 67)
              </h2>
              <p className="text-xs text-slate-500">
                Flags unsynced vouchers, unapproved sheets, Art. 67 overtime threshold (&gt; 48h/month), and excessive absences
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              {payrollAuditExceptions.length} Audit Flags
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {payrollAuditExceptions.length === 0 ? (
              <div className="p-10 text-center text-emerald-600 dark:text-emerald-400 font-bold text-sm flex flex-col items-center gap-2">
                <CheckCircle2 className="w-8 h-8" />
                All filtered timesheets are Approved, Payroll-Synced, and within Proclamation 1156 Art. 67 limits.
              </div>
            ) : (
              payrollAuditExceptions.map((ts) => {
                const flags: string[] = [];
                if (!ts.syncedToPayroll) flags.push("Not Synced to Payroll (OF-014)");
                if (ts.status !== "APPROVED") flags.push(`Status: ${ts.status}`);
                if (ts.totalOtHours > 48)
                  flags.push(`Art. 67 Review: ${ts.totalOtHours.toFixed(1)}h OT (> 48h/mo)`);
                if (ts.daysAbsent > 5)
                  flags.push(`High Absence: ${ts.daysAbsent} days`);

                return (
                  <div
                    key={ts.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs text-amber-700 dark:text-amber-400">
                          {ts.timesheetNo}
                        </span>
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {ts.employeeName}
                        </span>
                        <span className="text-xs text-slate-500">
                          ({ts.department} &bull; {ts.periodName})
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {flags.map((f) => (
                          <span
                            key={f}
                            className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => setInspectSheet(ts)}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:bg-amber-600 transition shrink-0 cursor-pointer"
                    >
                      Inspect Voucher &rarr;
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* DESK 4: 5-Tier Governance & Statutory Matrix */}
      {activeTab === "governance" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-600" />
              Ethiopian Labour Proclamation No. 1156/2019 (Articles 61–68)
            </h3>
            <div className="space-y-2.5 text-xs">
              {[
                {
                  art: "Art. 61",
                  title: "Normal Working Hours",
                  desc: "Maximum 8 hours/day or 48 hours/week; standard 26 productive days = 208 hours/month hourly divisor.",
                },
                {
                  art: "Art. 66–67",
                  title: "Overtime Limits & Conditions",
                  desc: "Restricted to urgent, seasonal, or force-majeure construction demands; statutory ceiling of 4 hrs/day and 12 hrs/week.",
                },
                {
                  art: "Art. 68(1)(a)",
                  title: "Day Overtime Rate (1.25x)",
                  desc: "Work between 06:00 AM and 10:00 PM paid at 1.25x basic hourly wage.",
                },
                {
                  art: "Art. 68(1)(b)",
                  title: "Night Overtime Rate (1.50x)",
                  desc: "Work between 10:00 PM and 06:00 AM paid at 1.50x basic hourly wage.",
                },
                {
                  art: "Art. 68(1)(c–d)",
                  title: "Weekly Rest (2.00x) & Public Holidays (2.50x)",
                  desc: "Work on Sunday/rest day paid at 2.00x; gazetted public holidays paid at 2.50x basic hourly rate.",
                },
              ].map((law) => (
                <div
                  key={law.art}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                >
                  <div className="font-bold text-slate-900 dark:text-white">
                    <span className="text-amber-700 dark:text-amber-400 font-mono mr-1.5">
                      {law.art}
                    </span>
                    {law.title}
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                    {law.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              5-Tier Timekeeping Authorization Chain (OF/AGA/HR/015)
            </h3>
            <div className="space-y-3 text-xs">
              {[
                {
                  step: "1. Prepared By (Site Timekeeper)",
                  am: "ያዘጋጀው የሳይት ሰዓት ተቆጣጣሪ",
                  role: "Logs daily attendance, leave days, absences, and shift overtime hours from site muster rolls (DMR-01).",
                },
                {
                  step: "2. Verified By (Site / Project Manager)",
                  am: "ያረጋገጠው የፕሮጀክት ሥራ አስኪያጅ",
                  role: "Confirms overtime necessity against physical concrete/site activities and Art. 67 caps.",
                },
                {
                  step: "3. Checked By (HR & Personnel Directorate)",
                  am: "ያጣራው የሰው ኃይል አስተዳደር",
                  role: "Validates basic salary, 208-hr divisor, and leave/disciplinary cross-checks.",
                },
                {
                  step: "4. Audited By (Finance & Payroll Audit)",
                  am: "ያጸደቀው ፋይናንስ ኦዲት",
                  role: "Verifies 4-tier Art. 68 calculations prior to Payroll Run (OF/AGA/HR/014) ingestion.",
                },
                {
                  step: "5. Authorized By (Managing Director / GM)",
                  am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                  role: "Final executive clearance for project labor overtime cost release.",
                },
              ].map((tier) => (
                <div
                  key={tier.step}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {tier.step}
                    </div>
                    <div className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                      {tier.am}
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 mt-1">
                      {tier.role}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 shrink-0">
                    REQUIRED
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Printable Official Voucher Modal (OF/AGA/HR/015) */}
      {inspectSheet && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl space-y-5 my-8 border border-slate-200">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div className="flex items-center gap-3">
                <CompanyLogo size={44} />
                <div>
                  <h2 className="text-base sm:text-lg font-black uppercase">
                    {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"} |{" "}
                    {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                  </h2>
                  <p className="text-xs font-bold text-amber-800">
                    OFFICIAL SITE TIMEKEEPING &amp; OVERTIME VOUCHER (FORM OF/AGA/HR/015 &bull; MODEL TS-01)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-700 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button
                  onClick={() => setInspectSheet(null)}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <div className="text-slate-500 font-bold uppercase text-[10px]">
                  Voucher No
                </div>
                <div className="font-mono font-black text-amber-800">
                  {inspectSheet.timesheetNo}
                </div>
              </div>
              <div>
                <div className="text-slate-500 font-bold uppercase text-[10px]">
                  Employee Name &amp; ID
                </div>
                <div className="font-bold">
                  {inspectSheet.employeeName} ({inspectSheet.employeeCode})
                </div>
              </div>
              <div>
                <div className="text-slate-500 font-bold uppercase text-[10px]">
                  Payroll Period
                </div>
                <div className="font-bold">{inspectSheet.periodName}</div>
              </div>
              <div>
                <div className="text-slate-500 font-bold uppercase text-[10px]">
                  Department &amp; Role
                </div>
                <div>
                  {inspectSheet.department} &bull; {inspectSheet.position}
                </div>
              </div>
              <div>
                <div className="text-slate-500 font-bold uppercase text-[10px]">
                  Site / Work Location
                </div>
                <div>
                  {inspectSheet.projectName || inspectSheet.workLocation}
                </div>
              </div>
              <div>
                <div className="text-slate-500 font-bold uppercase text-[10px]">
                  Attendance Summary
                </div>
                <div className="font-mono font-bold">
                  {inspectSheet.daysPresent}/{inspectSheet.scheduledDays} Present &bull;{" "}
                  {inspectSheet.regularHours.toFixed(1)} Reg Hrs
                </div>
              </div>
            </div>

            <table className="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="p-2 text-left border border-slate-300">
                    Overtime Tier (Art. 68)
                  </th>
                  <th className="p-2 text-center border border-slate-300">
                    Multiplier
                  </th>
                  <th className="p-2 text-right border border-slate-300">
                    Raw Hours
                  </th>
                  <th className="p-2 text-right border border-slate-300">
                    Hourly Rate
                  </th>
                  <th className="p-2 text-right border border-slate-300">
                    Earned Pay (ETB)
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    label: "Day Overtime (06:00–22:00) • Art. 68(1)(a)",
                    mult: "1.25x",
                    hrs: inspectSheet.dayOtHours,
                    pay: inspectSheet.dayOtPay,
                  },
                  {
                    label: "Night Overtime (22:00–06:00) • Art. 68(1)(b)",
                    mult: "1.50x",
                    hrs: inspectSheet.nightOtHours,
                    pay: inspectSheet.nightOtPay,
                  },
                  {
                    label: "Weekly Rest Day (Sunday) • Art. 68(1)(c)",
                    mult: "2.00x",
                    hrs: inspectSheet.restDayOtHours,
                    pay: inspectSheet.restDayOtPay,
                  },
                  {
                    label: "Gazetted Public Holiday • Art. 68(1)(d)",
                    mult: "2.50x",
                    hrs: inspectSheet.holidayOtHours,
                    pay: inspectSheet.holidayOtPay,
                  },
                ].map((row) => (
                  <tr key={row.label} className="border-b border-slate-200">
                    <td className="p-2 border border-slate-300 font-medium">
                      {row.label}
                    </td>
                    <td className="p-2 border border-slate-300 text-center font-mono font-bold">
                      {row.mult}
                    </td>
                    <td className="p-2 border border-slate-300 text-right font-mono">
                      {row.hrs.toFixed(1)}
                    </td>
                    <td className="p-2 border border-slate-300 text-right font-mono">
                      {inspectSheet.hourlyRate.toFixed(2)}
                    </td>
                    <td className="p-2 border border-slate-300 text-right font-mono font-bold">
                      {row.pay.toFixed(2)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-amber-50 font-black">
                  <td colSpan={2} className="p-2 border border-slate-300 text-right">
                    TOTAL STATUTORY OVERTIME PAYOUT
                  </td>
                  <td className="p-2 border border-slate-300 text-right font-mono">
                    {inspectSheet.totalOtHours.toFixed(1)}
                  </td>
                  <td className="p-2 border border-slate-300 text-center">—</td>
                  <td className="p-2 border border-slate-300 text-right font-mono text-emerald-800">
                    ETB{" "}
                    {inspectSheet.grossOtPay.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                </tr>
              </tbody>
            </table>

            {(inspectSheet.dutyDescription || inspectSheet.remarks) && (
              <div className="text-xs bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                {inspectSheet.dutyDescription && (
                  <div>
                    <strong>Duty Assignment:</strong> {inspectSheet.dutyDescription}
                  </div>
                )}
                {inspectSheet.remarks && (
                  <div>
                    <strong>Remarks:</strong> {inspectSheet.remarks}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 text-[11px] border-t border-slate-300">
              <div>
                <div className="font-bold">1. Timekeeper:</div>
                <div className="text-slate-600">
                  {inspectSheet.timekeeperName || "Site Timekeeper"}
                </div>
                <div className="mt-3 border-b border-slate-400" />
              </div>
              <div>
                <div className="font-bold">2. Site / Project Supervisor:</div>
                <div className="text-slate-600">
                  {inspectSheet.supervisorName || "Project Manager"}
                </div>
                <div className="mt-3 border-b border-slate-400" />
              </div>
              <div>
                <div className="font-bold">3. HR &amp; Finance Authorization:</div>
                <div className="text-slate-600">Status: {inspectSheet.status}</div>
                <div className="mt-3 border-b border-slate-400" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
