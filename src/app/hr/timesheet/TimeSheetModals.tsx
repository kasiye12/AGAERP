"use client";

import React, { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  Plus,
  Scale,
  DollarSign,
  Calendar,
  Building,
  User,
  CheckCircle2,
  AlertTriangle,
  X,
  FileText,
  Trash2,
  RefreshCw,
  Sparkles,
  MapPin,
  Check,
  Eye,
  Edit3,
} from "lucide-react";
import {
  STATUTORY_OVERTIME_TIERS,
  calculateStatutoryOvertime,
  calculateRegularHourlyRate,
} from "@/lib/statutoryOvertime";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  ETHIOPIAN_PAYROLL_MONTHS,
  ETHIOPIAN_PAYROLL_YEARS,
  getEthiopianPayrollMonthName,
  gregorianToEthiopian,
} from "@/lib/ethiopianCalendar";
import {
  recordMonthlyTimesheet,
  updateTimesheet,
  syncTimesheetToMonthlyPayroll,
  deleteTimesheet,
} from "./actions";

export interface TimeSheetEmployeeOption {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  nameAmharic?: string | null;
  department: string;
  position: string;
  basicSalary: number;
  projectId?: string | null;
}

export function RecordTimeSheetModal({
  employees,
  projects,
}: {
  employees: TimeSheetEmployeeOption[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(employees[0]?.id || "");
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || "");
  const ethNow = useMemo(() => gregorianToEthiopian(new Date()), []);
  const [month, setMonth] = useState<number>(ethNow.month);
  const [year, setYear] = useState<number>(ethNow.year);
  const [periodName, setPeriodName] = useState(
    `${getEthiopianPayrollMonthName(ethNow.month)} ${ethNow.year} ዓ.ም`
  );

  // Attendance
  const [scheduledDays, setScheduledDays] = useState<number>(26);
  const [daysPresent, setDaysPresent] = useState<number>(26);
  const [daysOnLeave, setDaysOnLeave] = useState<number>(0);
  const [daysAbsent, setDaysAbsent] = useState<number>(0);
  const [regularHours, setRegularHours] = useState<number>(208);

  // 4-Tier Overtime Hours
  const [dayOtHours, setDayOtHours] = useState<string>("16");
  const [nightOtHours, setNightOtHours] = useState<string>("8");
  const [restDayOtHours, setRestDayOtHours] = useState<string>("8");
  const [holidayOtHours, setHolidayOtHours] = useState<string>("0");

  // Site Work & Signatories
  const [workLocation, setWorkLocation] = useState("Awash River Bridge Pier 2 Casting");
  const [dutyDescription, setDutyDescription] = useState("Continuous night concrete pour & heavy plant operation");
  const [timekeeperName, setTimekeeperName] = useState("Ato Yared Assefa (Site Timekeeper)");
  const [supervisorName, setSupervisorName] = useState("Eng. Dawit Tadesse (Resident Project Engineer)");
  const [remarks, setRemarks] = useState("");

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const selectedEmployee = useMemo(() => {
    return employees.find((e) => e.id === selectedEmployeeId) || employees[0];
  }, [employees, selectedEmployeeId]);

  // Live Overtime Computation
  const calculation = useMemo(() => {
    if (!selectedEmployee) return null;
    return calculateStatutoryOvertime(selectedEmployee.basicSalary, {
      dayOtHours: parseFloat(dayOtHours) || 0,
      nightOtHours: parseFloat(nightOtHours) || 0,
      restDayOtHours: parseFloat(restDayOtHours) || 0,
      holidayOtHours: parseFloat(holidayOtHours) || 0,
    });
  }, [selectedEmployee, dayOtHours, nightOtHours, restDayOtHours, holidayOtHours]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeId) {
      setError("Please select an employee.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("employeeId", selectedEmployeeId);
      if (selectedProjectId) formData.set("projectId", selectedProjectId);
      formData.set("month", String(month));
      formData.set("year", String(year));
      formData.set("periodName", periodName);
      formData.set("scheduledDays", String(scheduledDays));
      formData.set("daysPresent", String(daysPresent));
      formData.set("daysOnLeave", String(daysOnLeave));
      formData.set("daysAbsent", String(daysAbsent));
      formData.set("regularHours", String(regularHours));
      formData.set("dayOtHours", dayOtHours);
      formData.set("nightOtHours", nightOtHours);
      formData.set("restDayOtHours", restDayOtHours);
      formData.set("holidayOtHours", holidayOtHours);
      if (workLocation.trim()) formData.set("workLocation", workLocation);
      if (dutyDescription.trim()) formData.set("dutyDescription", dutyDescription);
      formData.set("timekeeperName", timekeeperName);
      formData.set("supervisorName", supervisorName);
      if (remarks.trim()) formData.set("remarks", remarks);

      const res = await recordMonthlyTimesheet(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to record timesheet.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Record Timesheet (አዲስ የሥራ ሰዓት መዝግብ)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 rounded-lg">
                  <Clock className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold">Monthly Site Timesheet &amp; Overtime (Model TS-01)</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Labour Proclamation No. 1156/2019 Articles 61–68 Statutory Voucher
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6 text-xs sm:text-sm">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* 1. Appointee Employee & Project Period */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <User className="w-4 h-4" />
                  1. Appointee Employee &amp; Project Site
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Select Appointee Worker *
                    </label>
                    <SearchableSelect
                      required
                      size="sm"
                      allowCustom={false}
                      value={selectedEmployeeId}
                      onChange={(val) => setSelectedEmployeeId(val)}
                      placeholder="-- Search Appointee Worker --"
                      searchPlaceholder="Search name, code, position..."
                      options={employees.map((emp) => ({
                        value: emp.id,
                        label: `${emp.firstName} ${emp.lastName} (${emp.employeeCode})`,
                        subLabel: emp.position,
                      }))}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Project Assignment Site
                    </label>
                    <SearchableSelect
                      size="sm"
                      allowCustom={false}
                      value={selectedProjectId}
                      onChange={(val) => setSelectedProjectId(val)}
                      placeholder="General Corporate / Central Workshop"
                      searchPlaceholder="Search project name or code..."
                      options={projects.map((p) => ({
                        value: p.id,
                        label: p.name,
                        badge: p.code,
                        badgeColor: "blue" as const,
                      }))}
                    />
                  </div>
                </div>

                {selectedEmployee && (
                  <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Department</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">{selectedEmployee.department}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Position</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">{selectedEmployee.position}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Basic Salary</span>
                      <span className="font-bold font-mono text-slate-900 dark:text-white">
                        {selectedEmployee.basicSalary.toLocaleString()} ETB
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Statutory Hourly Wage</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {calculateRegularHourlyRate(selectedEmployee.basicSalary).toFixed(2)} ETB/Hr
                      </span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Payroll Month (ወር)
                    </label>
                    <select
                      value={month}
                      onChange={(e) => {
                        const newM = parseInt(e.target.value, 10);
                        setMonth(newM);
                        setPeriodName(`${getEthiopianPayrollMonthName(newM)} ${year} ዓ.ም`);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 cursor-pointer text-xs font-semibold"
                    >
                      {ETHIOPIAN_PAYROLL_MONTHS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Year (ዓ.ም)
                    </label>
                    <select
                      value={year}
                      onChange={(e) => {
                        const newY = parseInt(e.target.value, 10);
                        setYear(newY);
                        setPeriodName(`${getEthiopianPayrollMonthName(month)} ${newY} ዓ.ም`);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 cursor-pointer text-xs font-semibold"
                    >
                      {ETHIOPIAN_PAYROLL_YEARS.map((y) => (
                        <option key={y.year} value={y.year}>
                          {y.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Period Label
                    </label>
                    <input
                      type="text"
                      value={periodName}
                      onChange={(e) => setPeriodName(e.target.value)}
                      placeholder="e.g. August 2024 / ነሐሴ 2016"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Monthly Attendance Breakdown */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  2. Monthly Attendance &amp; Working Days (Standard 26 Days / 208 Hrs)
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block">Scheduled Days</label>
                    <input
                      type="number"
                      value={scheduledDays}
                      onChange={(e) => setScheduledDays(parseInt(e.target.value, 10) || 0)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-center font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-emerald-700 dark:text-emerald-400 block">Days Present</label>
                    <input
                      type="number"
                      value={daysPresent}
                      onChange={(e) => setDaysPresent(parseInt(e.target.value, 10) || 0)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-emerald-300 dark:border-emerald-800 rounded-lg text-center font-mono font-bold text-emerald-800 dark:text-emerald-300"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-blue-700 dark:text-blue-400 block">Approved Leave</label>
                    <input
                      type="number"
                      value={daysOnLeave}
                      onChange={(e) => setDaysOnLeave(parseInt(e.target.value, 10) || 0)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-blue-300 dark:border-blue-800 rounded-lg text-center font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-rose-700 dark:text-rose-400 block">Days Absent</label>
                    <input
                      type="number"
                      value={daysAbsent}
                      onChange={(e) => setDaysAbsent(parseInt(e.target.value, 10) || 0)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-rose-300 dark:border-rose-800 rounded-lg text-center font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1 col-span-2 sm:col-span-1">
                    <label className="font-semibold text-amber-700 dark:text-amber-400 block">Regular Hours</label>
                    <input
                      type="number"
                      step="0.5"
                      value={regularHours}
                      onChange={(e) => setRegularHours(parseFloat(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-amber-300 dark:border-amber-800 rounded-lg text-center font-mono font-bold text-amber-900 dark:text-amber-300"
                    />
                  </div>
                </div>
              </div>

              {/* 3. 4-Tier Statutory Overtime Multiplier Inputs */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                    <Scale className="w-4 h-4" />
                    3. 4-Tier Statutory Overtime Hours (Proclamation 1156/2019 Art. 68)
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    Statutory Rate Multipliers
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Tier 1: Day OT */}
                  <div className="p-3 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-xl space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-blue-900 dark:text-blue-300">1. Day Overtime (06:00 - 22:00)</span>
                        <span className="text-[10px] text-slate-500 block">Art. 68(1)(a) • Rate: 1.25x</span>
                      </div>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={dayOtHours}
                        onChange={(e) => setDayOtHours(e.target.value)}
                        className="w-20 px-2 py-1 bg-white dark:bg-slate-800 border border-blue-300 rounded font-mono font-bold text-center text-sm"
                      />
                    </div>
                    {calculation && (
                      <div className="pt-1 border-t border-blue-100 dark:border-blue-900/60 flex justify-between text-[11px] font-mono">
                        <span className="text-slate-500">Weighted: {calculation.tiers.day.effectiveWeightedHours.toFixed(1)} hrs</span>
                        <span className="font-bold text-blue-800 dark:text-blue-300">+{calculation.tiers.day.totalPay.toLocaleString()} ETB</span>
                      </div>
                    )}
                  </div>

                  {/* Tier 2: Night OT */}
                  <div className="p-3 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900 rounded-xl space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-purple-900 dark:text-purple-300">2. Night Overtime (22:00 - 06:00)</span>
                        <span className="text-[10px] text-slate-500 block">Art. 68(1)(b) • Rate: 1.50x</span>
                      </div>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={nightOtHours}
                        onChange={(e) => setNightOtHours(e.target.value)}
                        className="w-20 px-2 py-1 bg-white dark:bg-slate-800 border border-purple-300 rounded font-mono font-bold text-center text-sm"
                      />
                    </div>
                    {calculation && (
                      <div className="pt-1 border-t border-purple-100 dark:border-purple-900/60 flex justify-between text-[11px] font-mono">
                        <span className="text-slate-500">Weighted: {calculation.tiers.night.effectiveWeightedHours.toFixed(1)} hrs</span>
                        <span className="font-bold text-purple-800 dark:text-purple-300">+{calculation.tiers.night.totalPay.toLocaleString()} ETB</span>
                      </div>
                    )}
                  </div>

                  {/* Tier 3: Rest Day OT */}
                  <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-xl space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-amber-900 dark:text-amber-300">3. Weekly Rest Day (Sundays)</span>
                        <span className="text-[10px] text-slate-500 block">Art. 68(1)(c) • Rate: 2.00x</span>
                      </div>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={restDayOtHours}
                        onChange={(e) => setRestDayOtHours(e.target.value)}
                        className="w-20 px-2 py-1 bg-white dark:bg-slate-800 border border-amber-300 rounded font-mono font-bold text-center text-sm"
                      />
                    </div>
                    {calculation && (
                      <div className="pt-1 border-t border-amber-100 dark:border-amber-900/60 flex justify-between text-[11px] font-mono">
                        <span className="text-slate-500">Weighted: {calculation.tiers.restDay.effectiveWeightedHours.toFixed(1)} hrs</span>
                        <span className="font-bold text-amber-800 dark:text-amber-300">+{calculation.tiers.restDay.totalPay.toLocaleString()} ETB</span>
                      </div>
                    )}
                  </div>

                  {/* Tier 4: Public Holiday OT */}
                  <div className="p-3 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 rounded-xl space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-rose-900 dark:text-rose-300">4. Gazetted Public Holidays</span>
                        <span className="text-[10px] text-slate-500 block">Art. 68(1)(d) • Rate: 2.50x</span>
                      </div>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={holidayOtHours}
                        onChange={(e) => setHolidayOtHours(e.target.value)}
                        className="w-20 px-2 py-1 bg-white dark:bg-slate-800 border border-rose-300 rounded font-mono font-bold text-center text-sm"
                      />
                    </div>
                    {calculation && (
                      <div className="pt-1 border-t border-rose-100 dark:border-rose-900/60 flex justify-between text-[11px] font-mono">
                        <span className="text-slate-500">Weighted: {calculation.tiers.holiday.effectiveWeightedHours.toFixed(1)} hrs</span>
                        <span className="font-bold text-rose-800 dark:text-rose-300">+{calculation.tiers.holiday.totalPay.toLocaleString()} ETB</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Overtime Totals Summary Card */}
                {calculation && (
                  <div className="p-4 bg-slate-900 text-white rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Statutory Gross Overtime Remuneration
                      </span>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-2xl font-black font-mono text-amber-400">
                          +{calculation.grossOtPay.toLocaleString()} ETB
                        </span>
                        <span className="text-xs font-semibold text-slate-300 font-mono">
                          ({calculation.totalRawOtHours.toFixed(1)} hrs logged • {calculation.totalEffectiveHours.toFixed(1)} weighted hrs)
                        </span>
                      </div>
                    </div>
                    <span className="px-3 py-1 text-xs font-black uppercase rounded-lg border bg-amber-500/20 text-amber-300 border-amber-500/40">
                      Index: {calculation.averageMultiplier}x Rate
                    </span>
                  </div>
                )}
              </div>

              {/* 4. Site Location & Signatories */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  4. Site Location, Duties &amp; Endorsement Signatories
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Work Location / Working Station
                    </label>
                    <input
                      type="text"
                      value={workLocation}
                      onChange={(e) => setWorkLocation(e.target.value)}
                      placeholder="e.g. Awash River Bridge Pier 2 Casting"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Duty / Operation Description
                    </label>
                    <input
                      type="text"
                      value={dutyDescription}
                      onChange={(e) => setDutyDescription(e.target.value)}
                      placeholder="e.g. Foundation excavation & night shift machinery operations"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Site Timekeeper Name *
                    </label>
                    <input
                      type="text"
                      value={timekeeperName}
                      onChange={(e) => setTimekeeperName(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Project Resident Engineer *
                    </label>
                    <input
                      type="text"
                      value={supervisorName}
                      onChange={(e) => setSupervisorName(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Remarks / Site Incident Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="e.g. Urgent structural pour authorized due to incoming rainy weather window..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Form Footer */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-md transition-all cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Clock className="w-4 h-4 animate-spin" />
                      Saving Timesheet...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Approve &amp; Generate Model TS-01
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </>
  );
}

export function SyncPayrollButton({
  timesheetId,
  timesheetNo,
  employeeName,
  grossOtPay,
  isSynced,
}: {
  timesheetId: string;
  timesheetNo: string;
  employeeName: string;
  grossOtPay: number;
  isSynced: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSync = () => {
    if (confirm(`Transfer overtime (${grossOtPay.toLocaleString()} ETB) from ${timesheetNo} for ${employeeName} into monthly payroll?`)) {
      startTransition(async () => {
        const res = await syncTimesheetToMonthlyPayroll(timesheetId);
        if (res.success) {
          router.refresh();
        } else {
          alert(res.message || "Failed to sync to payroll.");
        }
      });
    }
  };

  return (
    <button
      onClick={handleSync}
      disabled={isPending || isSynced}
      title={isSynced ? "Already Synchronized to Payroll" : "Transfer Overtime to Monthly Payroll"}
      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
        isSynced
          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-default"
          : "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800"
      }`}
    >
      {isSynced ? (
        <>
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Payroll Synced</span>
        </>
      ) : (
        <>
          <RefreshCw className={`w-3.5 h-3.5 ${isPending ? "animate-spin" : ""}`} />
          <span>Sync to Payroll</span>
        </>
      )}
    </button>
  );
}

export function ViewTimesheetModal({
  timesheet,
}: {
  timesheet: {
    id: string;
    timesheetNo: string;
    employeeName: string;
    employeeNameAmharic?: string | null;
    employeeCode: string;
    department: string;
    position: string;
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
  };
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors cursor-pointer"
        title="View 360° Timesheet & Overtime Dossier"
      >
        <Eye className="w-4 h-4 text-blue-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      Model TS-01 Labor Timesheet Dossier
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border ${
                        timesheet.syncedToPayroll
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {timesheet.syncedToPayroll ? "Payroll Synced" : "Approved • Unsynced"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                    TS No: {timesheet.timesheetNo} • Period: {timesheet.periodName} (Month {timesheet.month}/{timesheet.year})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dossier Body */}
            <div className="mt-4 space-y-4 text-xs">
              {/* Employee Summary Card */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Employee</span>
                  <span className="font-bold text-gray-900 dark:text-white mt-0.5 block truncate">
                    {timesheet.employeeName}
                  </span>
                  <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 block">
                    {timesheet.employeeCode}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Designation</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5 block truncate">
                    {timesheet.position}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {timesheet.department}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Basic Salary</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white mt-0.5 block">
                    {timesheet.basicSalary.toLocaleString()} ETB
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    @ {timesheet.hourlyRate.toFixed(2)} ETB/hr
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Assignment</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5 block truncate">
                    {timesheet.projectName || "General Operations"}
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate">
                    {timesheet.workLocation || "Head Office / Site"}
                  </span>
                </div>
              </div>

              {/* Attendance & Working Hours */}
              <div className="p-3 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                  Monthly Attendance & Labor Hours
                </span>
                <div className="grid grid-cols-5 gap-2 text-center font-mono">
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 block">Scheduled</span>
                    <span className="font-bold text-slate-800 dark:text-white text-sm">{timesheet.scheduledDays}d</span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-emerald-200 dark:border-emerald-800/40">
                    <span className="text-[10px] text-emerald-600 block font-semibold">Present</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">{timesheet.daysPresent}d</span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-blue-200 dark:border-blue-800/40">
                    <span className="text-[10px] text-blue-600 block font-semibold">On Leave</span>
                    <span className="font-bold text-blue-700 dark:text-blue-400 text-sm">{timesheet.daysOnLeave}d</span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-rose-200 dark:border-rose-800/40">
                    <span className="text-[10px] text-rose-600 block font-semibold">Absent</span>
                    <span className="font-bold text-rose-700 dark:text-rose-400 text-sm">{timesheet.daysAbsent}d</span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 block">Regular Hrs</span>
                    <span className="font-bold text-slate-800 dark:text-white text-sm">{timesheet.regularHours}h</span>
                  </div>
                </div>
              </div>

              {/* Statutory Overtime Tiers Breakdown */}
              <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-200/70 dark:border-amber-900/40 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                    Statutory Overtime Calculation (Labour Proc. No. 1156/2019 Art. 68)
                  </span>
                  <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-400">
                    Total: {timesheet.totalOtHours.toFixed(1)} hrs
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2 bg-white dark:bg-slate-800/90 rounded-lg border border-amber-200 dark:border-amber-800/50 text-center">
                    <span className="text-[10px] text-slate-500 block">Day OT (Art. 68(1)(a/b))</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-white block mt-0.5">
                      {timesheet.dayOtHours} hrs
                    </span>
                    <span className="font-mono text-[10px] text-amber-700 dark:text-amber-400">
                      +{timesheet.dayOtPay.toLocaleString()} ETB
                    </span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800/90 rounded-lg border border-amber-200 dark:border-amber-800/50 text-center">
                    <span className="text-[10px] text-slate-500 block">Night OT (10pm-6am, 1.5x)</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-white block mt-0.5">
                      {timesheet.nightOtHours} hrs
                    </span>
                    <span className="font-mono text-[10px] text-amber-700 dark:text-amber-400">
                      +{timesheet.nightOtPay.toLocaleString()} ETB
                    </span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800/90 rounded-lg border border-amber-200 dark:border-amber-800/50 text-center">
                    <span className="text-[10px] text-slate-500 block">Rest Day (2.0x)</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-white block mt-0.5">
                      {timesheet.restDayOtHours} hrs
                    </span>
                    <span className="font-mono text-[10px] text-amber-700 dark:text-amber-400">
                      +{timesheet.restDayOtPay.toLocaleString()} ETB
                    </span>
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800/90 rounded-lg border border-amber-200 dark:border-amber-800/50 text-center">
                    <span className="text-[10px] text-slate-500 block">Holiday (2.5x)</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-white block mt-0.5">
                      {timesheet.holidayOtHours} hrs
                    </span>
                    <span className="font-mono text-[10px] text-amber-700 dark:text-amber-400">
                      +{timesheet.holidayOtPay.toLocaleString()} ETB
                    </span>
                  </div>
                </div>

                {/* Gross Overtime Total */}
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 text-center space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Gross Statutory Overtime Remuneration
                  </span>
                  <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 font-mono">
                    +{timesheet.grossOtPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </div>
                  <p className="text-[10px] text-emerald-800 dark:text-emerald-400 italic">
                    {formatBirrInWordsEn(timesheet.grossOtPay)}
                  </p>
                </div>
              </div>

              {/* Duty & Signatories */}
              {(timesheet.dutyDescription || timesheet.timekeeperName || timesheet.supervisorName || timesheet.remarks) && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                  {timesheet.dutyDescription && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">Duty / Task: </span>
                      {timesheet.dutyDescription}
                    </div>
                  )}
                  <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1 border-t border-slate-200 dark:border-slate-700">
                    <span>Recorded by: {timesheet.timekeeperName || "Site Attendance Clerk"}</span>
                    <span>Approved by: {timesheet.supervisorName || "Resident Project Engineer"}</span>
                  </div>
                  {timesheet.remarks && (
                    <div className="text-[10px] text-slate-500 italic">
                      Remarks: {timesheet.remarks}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end pt-4 mt-5 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function EditTimesheetModal({
  timesheet,
}: {
  timesheet: {
    id: string;
    timesheetNo: string;
    employeeName: string;
    employeeCode: string;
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
    workLocation?: string | null;
    dutyDescription?: string | null;
    timekeeperName?: string | null;
    supervisorName?: string | null;
    remarks?: string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const [scheduledDays, setScheduledDays] = useState(timesheet.scheduledDays);
  const [daysPresent, setDaysPresent] = useState(timesheet.daysPresent);
  const [daysOnLeave, setDaysOnLeave] = useState(timesheet.daysOnLeave);
  const [daysAbsent, setDaysAbsent] = useState(timesheet.daysAbsent);
  const [regularHours, setRegularHours] = useState(timesheet.regularHours);

  const [dayOtHours, setDayOtHours] = useState(timesheet.dayOtHours);
  const [nightOtHours, setNightOtHours] = useState(timesheet.nightOtHours);
  const [restDayOtHours, setRestDayOtHours] = useState(timesheet.restDayOtHours);
  const [holidayOtHours, setHolidayOtHours] = useState(timesheet.holidayOtHours);

  const [workLocation, setWorkLocation] = useState(timesheet.workLocation || "");
  const [dutyDescription, setDutyDescription] = useState(timesheet.dutyDescription || "");
  const [timekeeperName, setTimekeeperName] = useState(timesheet.timekeeperName || "");
  const [supervisorName, setSupervisorName] = useState(timesheet.supervisorName || "");
  const [remarks, setRemarks] = useState(timesheet.remarks || "");

  const calculatedOvertime = useMemo(() => {
    return calculateStatutoryOvertime(timesheet.basicSalary, {
      dayOtHours: Number(dayOtHours) || 0,
      nightOtHours: Number(nightOtHours) || 0,
      restDayOtHours: Number(restDayOtHours) || 0,
      holidayOtHours: Number(holidayOtHours) || 0,
    });
  }, [timesheet.basicSalary, dayOtHours, nightOtHours, restDayOtHours, holidayOtHours]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.append("id", timesheet.id);
    formData.append("scheduledDays", String(scheduledDays));
    formData.append("daysPresent", String(daysPresent));
    formData.append("daysOnLeave", String(daysOnLeave));
    formData.append("daysAbsent", String(daysAbsent));
    formData.append("regularHours", String(regularHours));
    formData.append("dayOtHours", String(dayOtHours));
    formData.append("nightOtHours", String(nightOtHours));
    formData.append("restDayOtHours", String(restDayOtHours));
    formData.append("holidayOtHours", String(holidayOtHours));
    if (workLocation) formData.append("workLocation", workLocation);
    if (dutyDescription) formData.append("dutyDescription", dutyDescription);
    if (timekeeperName) formData.append("timekeeperName", timekeeperName);
    if (supervisorName) formData.append("supervisorName", supervisorName);
    if (remarks) formData.append("remarks", remarks);

    startTransition(async () => {
      const res = await updateTimesheet(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update timesheet.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition-colors cursor-pointer"
        title="Edit Timesheet"
      >
        <Edit3 className="w-4 h-4 text-amber-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Labor Timesheet
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    TS No: {timesheet.timesheetNo} • {timesheet.employeeName} ({timesheet.employeeCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              {/* Attendance Inputs */}
              <div>
                <span className="block font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Attendance & Standard Hours
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Scheduled Days</label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={scheduledDays}
                      onChange={(e) => setScheduledDays(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Days Present</label>
                    <input
                      type="number"
                      min={0}
                      max={31}
                      value={daysPresent}
                      onChange={(e) => setDaysPresent(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Days on Leave</label>
                    <input
                      type="number"
                      min={0}
                      max={31}
                      value={daysOnLeave}
                      onChange={(e) => setDaysOnLeave(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Days Absent</label>
                    <input
                      type="number"
                      min={0}
                      max={31}
                      value={daysAbsent}
                      onChange={(e) => setDaysAbsent(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Regular Hours</label>
                    <input
                      type="number"
                      min={0}
                      max={260}
                      value={regularHours}
                      onChange={(e) => setRegularHours(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                </div>
              </div>

              {/* Overtime Hours Inputs */}
              <div>
                <span className="block font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Statutory Overtime Hours (Proc. No. 1156/2019)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Day OT (1.25x/1.5x)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={dayOtHours}
                      onChange={(e) => setDayOtHours(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Night OT (1.5x)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={nightOtHours}
                      onChange={(e) => setNightOtHours(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Rest Day OT (2.0x)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={restDayOtHours}
                      onChange={(e) => setRestDayOtHours(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Holiday OT (2.5x)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={holidayOtHours}
                      onChange={(e) => setHolidayOtHours(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                </div>
              </div>

              {/* Live Overtime Preview */}
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 flex justify-between items-center font-mono">
                <div>
                  <span className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300 block">
                    Calculated Overtime
                  </span>
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    {calculatedOvertime.totalRawOtHours.toFixed(1)} hrs total
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-base font-black text-emerald-700 dark:text-emerald-300 block">
                    +{calculatedOvertime.grossOtPay.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                  <span className="text-[10px] text-emerald-600 block">
                    Hourly base: {calculatedOvertime.hourlyRate.toFixed(2)} ETB
                  </span>
                </div>
              </div>

              {/* Site & Duty Details */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Work Location / Site
                  </label>
                  <input
                    type="text"
                    value={workLocation}
                    onChange={(e) => setWorkLocation(e.target.value)}
                    placeholder="e.g. Gerji Site, Building A"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Duty / Task Description
                  </label>
                  <input
                    type="text"
                    value={dutyDescription}
                    onChange={(e) => setDutyDescription(e.target.value)}
                    placeholder="e.g. Concrete Pouring & Formwork"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Timekeeper Name
                  </label>
                  <input
                    type="text"
                    value={timekeeperName}
                    onChange={(e) => setTimekeeperName(e.target.value)}
                    placeholder="Site Attendance Clerk"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Supervisor Name
                  </label>
                  <input
                    type="text"
                    value={supervisorName}
                    onChange={(e) => setSupervisorName(e.target.value)}
                    placeholder="Resident Project Engineer"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Remarks / Justification
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional site notes..."
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteTimeSheetButton({
  timesheetId,
  timesheetNo,
  employeeName,
  periodName,
  grossOtPay,
  isSynced,
}: {
  timesheetId: string;
  timesheetNo: string;
  employeeName?: string;
  periodName?: string;
  grossOtPay?: number;
  isSynced?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteTimesheet(timesheetId);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to delete timesheet.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        disabled={isPending}
        title="Delete Timesheet"
        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
      >
        <Trash2 className="w-4 h-4 text-rose-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Delete Labor Timesheet
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  TS No: {timesheetNo}
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs text-gray-600 dark:text-gray-300">
              <p>Are you sure you want to permanently delete this timesheet record?</p>

              {(employeeName || periodName || grossOtPay !== undefined) && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                  {employeeName && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Employee:</span>
                      <span className="font-bold text-gray-900 dark:text-white">{employeeName}</span>
                    </div>
                  )}
                  {periodName && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Period:</span>
                      <span className="font-semibold text-blue-600">{periodName}</span>
                    </div>
                  )}
                  {grossOtPay !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Gross OT:</span>
                      <span className="font-mono font-bold text-emerald-600">+{grossOtPay.toLocaleString()} ETB</span>
                    </div>
                  )}
                </div>
              )}

              {isSynced && (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-[11px]">
                  <strong>Warning:</strong> This timesheet was synchronized to the payroll register. Deleting it will detach the overtime record from payroll.
                </div>
              )}

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                This action cannot be undone and will be permanently recorded in the HR audit trail.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
              >
                Keep Timesheet
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
              >
                {isPending ? "Deleting..." : "Confirm Deletion"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
