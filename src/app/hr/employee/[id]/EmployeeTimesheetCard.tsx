"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Clock,
  Printer,
  ChevronRight,
  TrendingUp,
  DollarSign,
  Calendar,
  CheckCircle2,
} from "lucide-react";
import {
  TimeSheetCertificateModal,
  TimeSheetCertificateData,
} from "@/components/common/TimeSheetCertificateModal";
import { formatDeterministicDate } from "@/lib/dateUtils";

interface EmployeeTimesheetCardProps {
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    nameAmharic?: string | null;
    department: string;
    departmentAmharic?: string | null;
    position: string;
    positionAmharic?: string | null;
    basicSalary: number;
  };
  timesheets: Array<{
    id: string;
    timesheetNo: string;
    projectName?: string | null;
    workLocation?: string | null;
    month: number;
    year: number;
    periodName: string;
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
  }>;
}

export function EmployeeTimesheetCard({
  employee,
  timesheets,
}: EmployeeTimesheetCardProps) {
  const [selectedTimesheet, setSelectedTimesheet] = useState<TimeSheetCertificateData | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = (ts: (typeof timesheets)[0]) => {
    const data: TimeSheetCertificateData = {
      ...ts,
      employeeId: employee.id,
      employeeCode: employee.employeeCode,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      employeeNameAmharic: employee.nameAmharic,
      department: employee.department,
      departmentAmharic: employee.departmentAmharic,
      position: employee.position,
      positionAmharic: employee.positionAmharic,
      basicSalary: employee.basicSalary,
    };
    setSelectedTimesheet(data);
    setIsOpen(true);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-600" />
            Site Attendance &amp; Statutory Overtime (ሞዴል ቲኤስ 01)
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Biometric monthly timesheets, 4-tier overtime multipliers (Art. 68), and payroll integration.
          </p>
        </div>
        <Link
          href="/hr/timesheet"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition"
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Timesheet Engine &rarr;</span>
        </Link>
      </div>

      {timesheets.length === 0 ? (
        <div className="p-6 text-center text-xs text-gray-400">
          <p>No site timesheet or overtime vouchers recorded for this employee yet.</p>
          <Link
            href="/hr/timesheet"
            className="mt-2 inline-block text-amber-600 font-semibold hover:underline"
          >
            + Record First Monthly Timesheet
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
            <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 uppercase text-[10px] font-semibold">
              <tr>
                <th className="py-2.5 px-3">Timesheet No</th>
                <th className="py-2.5 px-3">Period</th>
                <th className="py-2.5 px-3 text-center">Attendance</th>
                <th className="py-2.5 px-3 text-center">Overtime</th>
                <th className="py-2.5 px-3 text-right">Gross OT Pay</th>
                <th className="py-2.5 px-3 text-center">Payroll Status</th>
                <th className="py-2.5 px-3 text-right">Model TS-01</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {timesheets.map((ts) => (
                <tr key={ts.id} className="hover:bg-gray-50/50">
                  <td className="py-2.5 px-3 font-mono font-bold text-amber-700 dark:text-amber-400">
                    {ts.timesheetNo}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-white">
                    {ts.periodName}
                    <span className="block text-[10px] text-gray-400 font-mono">
                      {ts.projectName || ts.workLocation || "Site Operations"}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono">
                    <span className="font-bold text-gray-800 dark:text-gray-200">
                      {ts.daysPresent} / {ts.scheduledDays}d
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono">
                    <span className="font-black text-amber-700 dark:text-amber-400">
                      {ts.totalOtHours.toFixed(1)} hrs
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-600">
                    +{ts.grossOtPay.toLocaleString()} ETB
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        ts.syncedToPayroll
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {ts.syncedToPayroll ? "Synced" : "Pending"}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => handleOpen(ts)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-semibold hover:bg-amber-100 text-[11px] cursor-pointer"
                    >
                      <Printer className="w-3 h-3" />
                      Print TS-01
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TimeSheetCertificateModal
        data={selectedTimesheet}
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          setSelectedTimesheet(null);
        }}
      />
    </div>
  );
}
