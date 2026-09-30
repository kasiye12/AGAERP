"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Palmtree,
  Printer,
  ChevronRight,
  Scale,
  Calendar,
  AlertTriangle,
  Clock,
  UserCheck,
  CalendarRange,
} from "lucide-react";
import {
  AnnualLeaveRosterModal,
  AnnualLeaveRosterCertificateData,
} from "@/components/common/AnnualLeaveRosterModal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  STAGGERED_LEAVE_BATCHES,
  POSTPONEMENT_REASONS,
  validatePostponementLimit,
} from "@/lib/statutoryLeaveRoster";

interface EmployeeLeaveRosterCardProps {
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
  rosters: Array<{
    id: string;
    rosterNo: string;
    projectName?: string | null;
    calendarYear: number;
    calendarYearEth: string;
    hireDateSnapshot: string;
    tenureYears: number;
    baseStatutoryDays: number;
    serviceIncrementDays: number;
    statutoryDays: number;
    carriedOverDays: number;
    totalEntitlementDays: number;
    staggeredBatch: string;
    scheduledStart: string;
    scheduledEnd: string;
    scheduledDurationDays: number;
    reliefEmployeeId?: string | null;
    reliefEmployeeName?: string | null;
    handoverPlan?: string | null;
    isPostponed: boolean;
    postponementReason?: string | null;
    postponementJustification?: string | null;
    postponedToDate?: string | null;
    postponementApprovedBy?: string | null;
    consecutivePostponementYears: number;
    status: string;
    supervisorName?: string | null;
    hrApproverName?: string | null;
    remarks?: string | null;
    createdAt: string;
  }>;
}

export function EmployeeLeaveRosterCard({
  employee,
  rosters,
}: EmployeeLeaveRosterCardProps) {
  const [selectedRoster, setSelectedRoster] = useState<AnnualLeaveRosterCertificateData | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = (r: (typeof rosters)[0]) => {
    const data: AnnualLeaveRosterCertificateData = {
      ...r,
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
    setSelectedRoster(data);
    setIsOpen(true);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
      
      {/* CARD HEADER */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-800/40">
        <div className="flex items-center gap-2.5">
          <span className="p-2 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 rounded-lg">
            <Palmtree className="w-5 h-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Annual Leave Schedule &amp; Roster (Model AL-01)
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-mono font-bold">
                {rosters.length} Scheduled
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
              የዓመት የዕረፍት ፈቃድ መርሐ-ግብር (አዋጅ ቁጥር 1156/2019 አንቀጽ 78 &amp; 79)
            </p>
          </div>
        </div>

        <Link
          href="/hr/leave/roster"
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 flex items-center gap-1 transition-colors"
        >
          <span>Leave Roster Hub</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* CARD BODY */}
      <div className="p-6">
        {rosters.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-xs space-y-1">
            <Palmtree className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="font-medium text-slate-700 dark:text-slate-300">No Annual Roster Scheduled</p>
            <p className="text-[11px] text-slate-400">
              This employee does not currently have a planned vacation schedule logged in Model AL-01.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-[10px] uppercase">
                <tr>
                  <th className="py-2.5 px-3">Roster No</th>
                  <th className="py-2.5 px-3">Year &amp; Batch</th>
                  <th className="py-2.5 px-3">Scheduled Window</th>
                  <th className="py-2.5 px-3">Entitlement (Days)</th>
                  <th className="py-2.5 px-3">Relief Colleague</th>
                  <th className="py-2.5 px-3">Status / Art. 79</th>
                  <th className="py-2.5 px-3 text-right">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rosters.map((r) => {
                  const batchDef = STAGGERED_LEAVE_BATCHES[r.staggeredBatch] || STAGGERED_LEAVE_BATCHES.BATCH_Q1;
                  const postCheck = validatePostponementLimit(r.consecutivePostponementYears);

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-mono font-bold text-emerald-900 dark:text-emerald-300">
                        {r.rosterNo}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {r.calendarYear} ({r.calendarYearEth})
                        </div>
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold border mt-0.5 ${batchDef.badgeClass}`}>
                          {batchDef.quarter} • {batchDef.monthsEn}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-mono text-slate-900 dark:text-slate-100 font-semibold">
                          {formatDeterministicDate(r.scheduledStart)} – {formatDeterministicDate(r.scheduledEnd)}
                        </div>
                        <div className="text-[10px] text-slate-500 font-bold">
                          {r.scheduledDurationDays} working days
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">
                          {r.totalEntitlementDays} Total Days
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {r.baseStatutoryDays}b + {r.serviceIncrementDays}t {r.carriedOverDays > 0 ? `+ ${r.carriedOverDays}c` : ""}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        {r.reliefEmployeeName ? (
                          <div className="flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
                            <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                            <span className="truncate max-w-[120px]">{r.reliefEmployeeName}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[10px]">Unassigned</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {r.isPostponed ? (
                          <div>
                            <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300">
                              Postponed ({r.consecutivePostponementYears}y)
                            </span>
                            {!postCheck.isCompliant && (
                              <div className="text-[9px] text-red-600 font-bold flex items-center gap-0.5 mt-0.5">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>Max 2y Limit</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            r.status === "HR_APPROVED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300"
                              : r.status === "SUPERVISOR_ENDORSED"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300"
                              : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300"
                          }`}>
                            {r.status.replace("_", " ")}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => handleOpen(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors shadow-xs"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>AL-01</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MOUNTED CERTIFICATE MODAL */}
      <AnnualLeaveRosterModal
        data={selectedRoster}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />

    </div>
  );
}
