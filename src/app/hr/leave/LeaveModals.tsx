"use client";

import React, { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  submitLeaveRequest,
  reviewLeaveRequest,
  deleteLeaveRequest,
} from "./actions";
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  XCircle,
  X,
  AlertTriangle,
  Clock,
  User,
  Trash2,
  FileText,
  ShieldCheck,
} from "lucide-react";

interface EmployeeOption {
  id: string;
  employeeCode: string;
  name: string;
  department: string;
}

export function ApplyLeaveModal({
  employees,
}: {
  employees: EmployeeOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(employees[0]?.id || "");
  const [leaveType, setLeaveType] = useState("ANNUAL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const durationDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return 0;
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;
  }, [startDate, endDate]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await submitLeaveRequest(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to submit leave request.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        <CalendarPlus className="w-4 h-4" />
        Apply for Leave
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Submit Leave Request
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Statutory Absence under Labour Proclamation No. 1156/2019
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Applicant Employee *
                </label>
                <select
                  name="employeeId"
                  required
                  value={selectedEmployeeId}
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.employeeCode}) • {emp.department}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Leave Classification *
                </label>
                <select
                  name="leaveType"
                  required
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                >
                  <option value="ANNUAL">Annual Vacation Leave (Art. 77: 16+ Days)</option>
                  <option value="SICK">Medical Sick Leave (Art. 85: Certified)</option>
                  <option value="MATERNITY">Maternity Leave (Art. 88: 120 Paid Days)</option>
                  <option value="PATERNITY">Paternity Leave (3 Paid Days)</option>
                  <option value="COMPASSIONATE">Compassionate / Mourning Leave (3 Paid Days)</option>
                  <option value="UNPAID">Authorized Unpaid Absence</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                    End Date *
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Dynamic Duration Badge */}
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-gray-500 dark:text-gray-400">
                  Calculated Duration:
                </span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {durationDays} {durationDays === 1 ? "Calendar Day" : "Calendar Days"}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Reason & Duty Handover Notes
                </label>
                <textarea
                  name="reason"
                  rows={2}
                  placeholder="e.g. Annual leave. Site duties handed over to Resident Engineer."
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {isPending ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ReviewLeaveModal({
  leave,
}: {
  leave: {
    id: string;
    employeeName: string;
    employeeCode: string;
    department: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    durationDays: number;
    reason: string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleDecision = (status: "APPROVED" | "REJECTED") => {
    startTransition(async () => {
      const res = await reviewLeaveRequest(leave.id, status, remarks);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
      >
        Review
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Review Leave Application
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="p-3 bg-gray-50 dark:bg-slate-800/50 rounded-xl space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-400">Applicant:</span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    {leave.employeeName} ({leave.employeeCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Department:</span>
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {leave.department}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Leave Type:</span>
                  <span className="font-bold uppercase text-blue-600 dark:text-blue-400">
                    {leave.leaveType}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Period:</span>
                  <span className="font-mono text-gray-800 dark:text-white">
                    {leave.startDate} to {leave.endDate} ({leave.durationDays} Days)
                  </span>
                </div>
                {leave.reason && (
                  <div className="pt-1 border-t border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400 italic">
                    &ldquo;{leave.reason}&rdquo;
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Manager Review Remarks
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional review justification or coverage arrangement notes..."
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDecision("REJECTED")}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-50"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDecision("APPROVED")}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isPending ? "Processing..." : "Approve Leave"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function CancelLeaveButton({
  leaveId,
  employeeName,
}: {
  leaveId: string;
  employeeName: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleCancel = () => {
    if (!confirm(`Cancel leave request for ${employeeName}?`)) return;
    startTransition(async () => {
      const res = await deleteLeaveRequest(leaveId);
      if (res.success) {
        router.refresh();
      } else {
        alert(res.message);
      }
    });
  };

  return (
    <button
      onClick={handleCancel}
      disabled={isPending}
      title="Cancel Request"
      className="p-1 text-gray-400 hover:text-rose-600 disabled:opacity-50 transition-colors"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}
