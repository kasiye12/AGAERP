"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Clock,
  Calendar,
  Scale,
  DollarSign,
  TrendingUp,
  Building2,
  Users,
  Search,
  Filter,
  FileText,
  Printer,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  MapPin,
  RefreshCw,
  Percent,
  Check,
  HardHat,
} from "lucide-react";
import {
  RecordTimeSheetModal,
  SyncPayrollButton,
  DeleteTimeSheetButton,
  ViewTimesheetModal,
  EditTimesheetModal,
  TimeSheetEmployeeOption,
} from "./TimeSheetModals";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  TimeSheetCertificateModal,
  TimeSheetCertificateData,
} from "@/components/common/TimeSheetCertificateModal";
import { ETHIOPIAN_PAYROLL_MONTHS } from "@/lib/ethiopianCalendar";
import {
  STATUTORY_OVERTIME_TIERS,
  calculateStatutoryOvertime,
  calculateRegularHourlyRate,
} from "@/lib/statutoryOvertime";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

export interface SerializedTimeSheet {
  id: string;
  timesheetNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  projectName?: string | null;
  workLocation?: string | null;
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
  dutyDescription?: string | null;
  timekeeperName?: string | null;
  supervisorName?: string | null;
  remarks?: string | null;
  status: string;
  syncedToPayroll: boolean;
  dateGenerated: string;
}

interface TimeSheetClientViewProps {
  timesheets: SerializedTimeSheet[];
  employees: TimeSheetEmployeeOption[];
  projects: Array<{ id: string; name: string; code: string }>;
  departments: string[];
}

export default function TimeSheetClientView({
  timesheets,
  employees,
  projects,
  departments,
}: TimeSheetClientViewProps) {
  const [activeTab, setActiveTab] = useState<"register" | "tiers" | "attendance" | "statutory">("register");
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState("ALL");
  const [syncFilter, setSyncFilter] = useState("ALL");

  // Selected for Model TS-01 Modal
  const [selectedTimesheet, setSelectedTimesheet] = useState<TimeSheetCertificateData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Executive KPIs
  const kpis = useMemo(() => {
    const totalCount = timesheets.length;
    if (totalCount === 0) {
      return {
        totalOtHours: 0,
        grossOtPay: 0,
        attendanceRate: 100,
        completedCount: 0,
      };
    }

    let rawOtHours = 0;
    let grossPay = 0;
    let scheduledDaysSum = 0;
    let presentDaysSum = 0;

    timesheets.forEach((ts) => {
      rawOtHours += ts.totalOtHours;
      grossPay += ts.grossOtPay;
      scheduledDaysSum += ts.scheduledDays;
      presentDaysSum += ts.daysPresent;
    });

    const attendanceRate =
      scheduledDaysSum > 0 ? Math.round((presentDaysSum / scheduledDaysSum) * 100) : 100;

    return {
      totalOtHours: Math.round(rawOtHours),
      grossOtPay: Math.round(grossPay),
      attendanceRate,
      completedCount: totalCount,
    };
  }, [timesheets]);

  // Filtered Timesheets
  const filteredTimesheets = useMemo(() => {
    return timesheets.filter((ts) => {
      if (departmentFilter !== "ALL" && ts.department !== departmentFilter) return false;
      if (monthFilter !== "ALL" && ts.month !== parseInt(monthFilter, 10)) return false;
      if (syncFilter === "SYNCED" && !ts.syncedToPayroll) return false;
      if (syncFilter === "PENDING" && ts.syncedToPayroll) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = ts.employeeName.toLowerCase().includes(q);
        const matchesCode = ts.employeeCode.toLowerCase().includes(q);
        const matchesNo = ts.timesheetNo.toLowerCase().includes(q);
        const matchesProject = (ts.projectName || "").toLowerCase().includes(q);
        const matchesPos = ts.position.toLowerCase().includes(q);
        return matchesName || matchesCode || matchesNo || matchesProject || matchesPos;
      }

      return true;
    });
  }, [timesheets, departmentFilter, monthFilter, syncFilter, searchQuery]);

  const handleOpenCertificate = (ts: SerializedTimeSheet) => {
    setSelectedTimesheet(ts);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <Link href="/hr" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
              HR Management
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-700 dark:text-slate-300 font-semibold">
              Site Timekeeping &amp; Overtime
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <span className="p-2 bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 rounded-xl">
              <Clock className="w-6 h-6" />
            </span>
            Site Timekeeping &amp; Statutory Overtime Engine
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            Model TS-01 Standard • Labour Proclamation No. 1156/2019 Articles 61–68 • 4-Tier Statutory Multipliers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/hr/timesheet/reports/of-015"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-300 border border-slate-700 flex items-center gap-1.5 shadow-xs transition"
          >
            <FileText className="w-4 h-4" />
            <span>Official Dossier (OF-015)</span>
          </Link>
          <Link
            href="/hr/manpower"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white flex items-center gap-1.5 shadow-xs transition"
          >
            <HardHat className="w-4 h-4" />
            <span>Daily Manpower Muster Roll (DMR-01) &rarr;</span>
          </Link>
          <RecordTimeSheetModal employees={employees} projects={projects} />
        </div>
      </div>

      {/* 4 Executive Timekeeping KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Overtime Hours */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Overtime Logged
            </span>
            <span className="p-2 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-amber-700 dark:text-amber-400">
              {kpis.totalOtHours}
            </span>
            <span className="text-xs font-semibold text-slate-500">Raw OT Hours</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>4-Tier Statutory Breakdown</span>
          </div>
        </div>

        {/* KPI 2: Gross Overtime Pay */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Gross Overtime Remuneration
            </span>
            <span className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-emerald-700 dark:text-emerald-400">
              +{kpis.grossOtPay.toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-slate-500">ETB Committed</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
            <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
            <span>Bridges directly to Payroll</span>
          </div>
        </div>

        {/* KPI 3: Workforce Attendance Rate */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Attendance Index
            </span>
            <span className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl">
              <Percent className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {kpis.attendanceRate}%
            </span>
            <span className="text-xs font-semibold text-slate-500">Productive Shifts</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-blue-600 dark:text-blue-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Standard 26 Work Days</span>
          </div>
        </div>

        {/* KPI 4: Completed Timesheets */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Vouchers Registered
            </span>
            <span className="p-2 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-xl">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {kpis.completedCount}
            </span>
            <span className="text-xs font-semibold text-slate-500">Model TS-01 Certs</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-purple-600 dark:text-purple-400 font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Site Verified &amp; Endorsed</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab("register")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "register"
              ? "border-amber-600 text-amber-600 dark:text-amber-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          Timesheet Master Register (የሰዓት መቆጣጠሪያ መዝገብ)
          <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
            {timesheets.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("tiers")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "tiers"
              ? "border-amber-600 text-amber-600 dark:text-amber-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <Scale className="w-4 h-4" />
          4-Tier Statutory Multipliers (የትርፍ ሰዓት ስሌት)
        </button>

        <button
          onClick={() => setActiveTab("attendance")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "attendance"
              ? "border-amber-600 text-amber-600 dark:text-amber-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <Calendar className="w-4 h-4" />
          Attendance &amp; Productive Hours (የሥራ ገበታ)
        </button>

        <button
          onClick={() => setActiveTab("statutory")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "statutory"
              ? "border-amber-600 text-amber-600 dark:text-amber-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Proclamation 1156/2019 Legal Code (የአዋጅ መመሪያዎች)
        </button>
      </div>

      {/* TAB 1: TIMESHEET MASTER REGISTER */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by worker name, code, timesheet #, position, project..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="w-48">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={departmentFilter}
                  onChange={(val) => setDepartmentFilter(val || "ALL")}
                  placeholder="All Departments"
                  searchPlaceholder="Search department..."
                  options={[
                    { value: "ALL", label: "All Departments" },
                    ...departments.map((d) => ({ value: d, label: d })),
                  ]}
                />
              </div>

              <div className="w-56">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={monthFilter}
                  onChange={(val) => setMonthFilter(val || "ALL")}
                  placeholder="All Ethiopian Months"
                  searchPlaceholder="Search Ethiopian month..."
                  options={[
                    { value: "ALL", label: "All Ethiopian Months (ሁሉም ወራት)" },
                    ...ETHIOPIAN_PAYROLL_MONTHS.map((m) => ({
                      value: String(m.id),
                      label: m.label,
                    })),
                  ]}
                />
              </div>

              <div className="w-44">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={syncFilter}
                  onChange={(val) => setSyncFilter(val || "ALL")}
                  placeholder="All Payroll Statuses"
                  searchPlaceholder="Search status..."
                  options={[
                    { value: "ALL", label: "All Payroll Statuses" },
                    { value: "SYNCED", label: "Synced to Payroll" },
                    { value: "PENDING", label: "Pending Payroll Sync" },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Timesheet Ref</th>
                    <th className="py-3.5 px-4">Appointee Worker</th>
                    <th className="py-3.5 px-3">Period &amp; Site</th>
                    <th className="py-3.5 px-3 text-center">Attendance (26d)</th>
                    <th className="py-3.5 px-3 text-center">Overtime Hours</th>
                    <th className="py-3.5 px-3 text-right">Gross OT Pay (ETB)</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredTimesheets.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <Clock className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                        <p className="font-semibold text-sm">No monthly timesheet records found</p>
                        <p className="text-xs">Adjust your search criteria or record a new timesheet.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredTimesheets.map((ts) => (
                      <tr
                        key={ts.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        {/* Ref */}
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                          <button
                            onClick={() => handleOpenCertificate(ts)}
                            className="text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <span>{ts.timesheetNo}</span>
                          </button>
                          <span className="text-[10px] text-slate-400 block font-normal">
                            {formatDeterministicDate(ts.dateGenerated)}
                          </span>
                        </td>

                        {/* Worker */}
                        <td className="py-3 px-4">
                          <Link
                            href={`/hr/employee/${ts.employeeId}`}
                            className="font-bold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-amber-400 flex items-center gap-1.5"
                          >
                            <span>{ts.employeeName}</span>
                            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-amber-700 dark:text-amber-300">
                              {ts.employeeCode}
                            </span>
                          </Link>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                            {ts.position} • {ts.department}
                          </span>
                        </td>

                        {/* Period & Site */}
                        <td className="py-3 px-3">
                          <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                            {ts.periodName}
                          </span>
                          <span className="text-[10px] text-slate-500 block truncate max-w-xs">
                            {ts.projectName || ts.workLocation || "Site Operations"}
                          </span>
                        </td>

                        {/* Attendance */}
                        <td className="py-3 px-3 text-center">
                          <span className="font-mono font-bold text-slate-900 dark:text-white block">
                            {ts.daysPresent} / {ts.scheduledDays} Days
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {ts.daysOnLeave > 0 ? `${ts.daysOnLeave}d Leave • ` : ""}
                            {ts.daysAbsent > 0 ? `${ts.daysAbsent}d Absent` : "0 Absences"}
                          </span>
                        </td>

                        {/* OT Hours */}
                        <td className="py-3 px-3 text-center font-mono">
                          <span className="font-black text-amber-700 dark:text-amber-400 text-sm">
                            {ts.totalOtHours.toFixed(1)} hrs
                          </span>
                          <div className="flex justify-center gap-1 text-[9px] text-slate-500 mt-0.5">
                            {ts.dayOtHours > 0 && <span title="Day OT">D:{ts.dayOtHours}</span>}
                            {ts.nightOtHours > 0 && <span title="Night OT">N:{ts.nightOtHours}</span>}
                            {ts.restDayOtHours > 0 && <span title="Rest Day OT">R:{ts.restDayOtHours}</span>}
                            {ts.holidayOtHours > 0 && <span title="Holiday OT">H:{ts.holidayOtHours}</span>}
                          </div>
                        </td>

                        {/* Gross OT Pay */}
                        <td className="py-3 px-3 text-right font-mono">
                          <span className="font-black text-sm text-emerald-700 dark:text-emerald-400 block">
                            +{ts.grossOtPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            @ {ts.hourlyRate.toFixed(2)} ETB/hr
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <ViewTimesheetModal timesheet={ts} />

                            <EditTimesheetModal timesheet={ts} />

                            <button
                              onClick={() => handleOpenCertificate(ts)}
                              title="View & Print Model TS-01"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Model TS-01</span>
                            </button>

                            <SyncPayrollButton
                              timesheetId={ts.id}
                              timesheetNo={ts.timesheetNo}
                              employeeName={ts.employeeName}
                              grossOtPay={ts.grossOtPay}
                              isSynced={ts.syncedToPayroll}
                            />

                            <DeleteTimeSheetButton
                              timesheetId={ts.id}
                              timesheetNo={ts.timesheetNo}
                              employeeName={ts.employeeName}
                              periodName={ts.periodName}
                              grossOtPay={ts.grossOtPay}
                              isSynced={ts.syncedToPayroll}
                            />
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 4-TIER STATUTORY MULTIPLIERS */}
      {activeTab === "tiers" && (
        <div className="space-y-4">
          <div className="p-4 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-amber-600" />
                Labour Proclamation No. 1156/2019 Article 68 Overtime Ledger
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                Itemized breakdown across all 4 legal tiers: Day (1.25x), Night (1.50x), Weekly Rest Day (2.00x), and Public Holiday (2.50x).
              </p>
            </div>
            <div className="text-right font-mono">
              <span className="text-[10px] text-slate-500 uppercase block">Total Overtime Pay Pool</span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                +{kpis.grossOtPay.toLocaleString()} ETB
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-3 text-right">Hourly Rate</th>
                    <th className="py-3 px-3 text-center">Day OT (1.25x)</th>
                    <th className="py-3 px-3 text-center">Night OT (1.50x)</th>
                    <th className="py-3 px-3 text-center">Rest Day (2.00x)</th>
                    <th className="py-3 px-3 text-center">Holiday (2.50x)</th>
                    <th className="py-3 px-3 text-center">Total Hours</th>
                    <th className="py-3 px-4 text-right">Gross OT Pay (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {timesheets.map((ts) => (
                    <tr key={ts.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-sans">
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {ts.employeeName}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          {ts.employeeCode} • {ts.position}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-400">
                        {ts.hourlyRate.toFixed(2)} ETB
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-bold text-blue-800 dark:text-blue-300">
                          {ts.dayOtHours.toFixed(1)} hrs
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {ts.dayOtPay.toLocaleString()} ETB
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-bold text-purple-800 dark:text-purple-300">
                          {ts.nightOtHours.toFixed(1)} hrs
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {ts.nightOtPay.toLocaleString()} ETB
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-bold text-amber-800 dark:text-amber-300">
                          {ts.restDayOtHours.toFixed(1)} hrs
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {ts.restDayOtPay.toLocaleString()} ETB
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="font-bold text-rose-800 dark:text-rose-300">
                          {ts.holidayOtHours.toFixed(1)} hrs
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {ts.holidayOtPay.toLocaleString()} ETB
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-black text-slate-900 dark:text-white">
                        {ts.totalOtHours.toFixed(1)} hrs
                      </td>
                      <td className="py-3 px-4 text-right font-black text-emerald-700 dark:text-emerald-400">
                        +{ts.grossOtPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ATTENDANCE & PRODUCTIVE HOURS */}
      {activeTab === "attendance" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Worker</th>
                    <th className="py-3 px-3">Period</th>
                    <th className="py-3 px-3 text-center">Scheduled (26d)</th>
                    <th className="py-3 px-3 text-center text-emerald-600">Present Days</th>
                    <th className="py-3 px-3 text-center text-blue-600">On Leave</th>
                    <th className="py-3 px-3 text-center text-rose-600">Absences</th>
                    <th className="py-3 px-3 text-center font-bold">Productive Hours</th>
                    <th className="py-3 px-4 text-center">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {timesheets.map((ts) => {
                    const rate = Math.round((ts.daysPresent / ts.scheduledDays) * 100);
                    return (
                      <tr key={ts.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-sans">
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {ts.employeeName}
                          </span>
                          <span className="text-[10px] text-slate-500 block">
                            {ts.employeeCode} • {ts.department}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-sans text-slate-700 dark:text-slate-300">
                          {ts.periodName}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-500">
                          {ts.scheduledDays}d
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-emerald-700 dark:text-emerald-400">
                          {ts.daysPresent}d
                        </td>
                        <td className="py-3 px-3 text-center text-blue-700 dark:text-blue-400">
                          {ts.daysOnLeave}d
                        </td>
                        <td className="py-3 px-3 text-center text-rose-700 dark:text-rose-400">
                          {ts.daysAbsent}d
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-amber-900 dark:text-amber-300">
                          {Number(ts.regularHours).toFixed(1)} hrs
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                              rate >= 95
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : rate >= 85
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            }`}
                          >
                            {rate}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STATUTORY PROCLAMATION 1156/2019 LEGAL FRAMEWORK */}
      {activeTab === "statutory" && (
        <div className="space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 rounded-xl">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ethiopian Labour Proclamation No. 1156/2019 Statutory Overtime Code
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mandatory working hours, overtime restrictions, and 4-tier statutory compensation multipliers
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {Object.values(STATUTORY_OVERTIME_TIERS).map((tier) => (
                <div
                  key={tier.id}
                  className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 font-mono">
                      {tier.code} • {tier.multiplier}x Multiplier
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase border ${tier.badgeClass}`}>
                      {tier.multiplier * 100}%
                    </span>
                  </div>

                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {tier.nameEn}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-serif">
                    {tier.nameAm}
                  </p>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700 space-y-0.5 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500 font-medium">Statutory Basis:</span>
                      <span className="font-bold text-slate-900 dark:text-white">{tier.statutoryArticle}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 font-medium">Time Window:</span>
                      <span className="font-mono text-slate-700 dark:text-slate-300">{tier.timeWindowEn}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                    {tier.descriptionEn}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-serif">
                    {tier.descriptionAm}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 text-xs">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-600" />
              Statutory Working Hours &amp; Overtime Ceilings Summary
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-500 uppercase block">Daily Working Hours</span>
                <span className="text-lg font-black text-slate-900 dark:text-white">Max 8 Hours</span>
                <span className="text-[10px] text-slate-400 block font-sans">Article 61(1)</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-500 uppercase block">Weekly Working Hours</span>
                <span className="text-lg font-black text-slate-900 dark:text-white">Max 48 Hours</span>
                <span className="text-[10px] text-slate-400 block font-sans">Article 61(1)</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-500 uppercase block">Overtime Limitations</span>
                <span className="text-lg font-black text-amber-700 dark:text-amber-400">Max 4h/day, 12h/wk</span>
                <span className="text-[10px] text-slate-400 block font-sans">Article 67(1)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Model TS-01 Modal */}
      <TimeSheetCertificateModal
        data={selectedTimesheet}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTimesheet(null);
        }}
      />

    </div>
  );
}
