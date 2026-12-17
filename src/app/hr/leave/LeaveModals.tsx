"use client";

import React, { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  submitLeaveRequest,
  updateLeaveRequest,
  reviewLeaveRequest,
  deleteLeaveRequest,
  suspendAnnualLeaveForInpatientSickness,
  calculateTerminationLeavePayoutAction,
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
  HeartPulse,
  Scale,
  DollarSign,
  AlertCircle,
  Info,
  Building,
  Check,
  Eye,
  Edit3,
} from "lucide-react";
import { EthiopianDatePicker } from "@/components/common/EthiopianDatePicker";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  LEAVE_REGULATIONS_PROCLAMATION_1156,
  calculateSickLeavePayTiers,
  calculateAnnualLeaveEntitlement,
} from "@/lib/statutoryLeave";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

export interface EmployeeOption {
  id: string;
  employeeCode: string;
  name: string;
  nameAmharic?: string | null;
  department: string;
  position: string;
  gender?: string | null;
  hireDate: string;
  basicSalary: number;
  statutoryQuota: number;
  annualLeaveDaysTaken: number;
  sickLeaveDaysTaken: number;
  remainingAnnualBalance: number;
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
  const [medicalCertNo, setMedicalCertNo] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const selectedEmployee = useMemo(() => {
    return employees.find((e) => e.id === selectedEmployeeId) || employees[0];
  }, [employees, selectedEmployeeId]);

  const durationDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return 0;
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;
  }, [startDate, endDate]);

  const activeCategory = LEAVE_REGULATIONS_PROCLAMATION_1156[leaveType];

  // Gender Restriction Check
  const genderMismatch = useMemo(() => {
    if (!selectedEmployee || !activeCategory) return null;
    const g = (selectedEmployee.gender || "").toUpperCase();
    if (activeCategory.genderRestriction === "FEMALE_ONLY" && g && g !== "FEMALE" && g !== "F") {
      return "Statutory Warning: Under Art. 88, Maternity Leave is restricted to female employees.";
    }
    if (activeCategory.genderRestriction === "MALE_ONLY" && g && g !== "MALE" && g !== "M") {
      return "Statutory Warning: Under Art. 81(2), Paternity Leave is restricted to male employees.";
    }
    return null;
  }, [selectedEmployee, activeCategory]);

  // Sick Leave 3-Tier Pay Calculation Preview
  const sickTiers = useMemo(() => {
    if (leaveType !== "SICK" || !selectedEmployee || durationDays === 0) return null;
    return calculateSickLeavePayTiers(
      selectedEmployee.sickLeaveDaysTaken || 0,
      durationDays,
      selectedEmployee.basicSalary
    );
  }, [leaveType, selectedEmployee, durationDays]);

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
        Apply for Leave (አዲስ ፈቃድ)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in duration-150 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Statutory Leave Application (የፈቃድ ማመልከቻ)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Labour Proclamation No. 1156/2019 (Model LR-01 Engine)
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

            {genderMismatch && (
              <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{genderMismatch}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {/* Employee Selection */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Applicant Employee (ያመለከተው ሠራተኛ) *
                </label>
                <SearchableSelect
                  name="employeeId"
                  required
                  size="sm"
                  allowCustom={false}
                  value={selectedEmployeeId}
                  onChange={(val) => setSelectedEmployeeId(val)}
                  placeholder="-- Search Applicant Employee --"
                  searchPlaceholder="Search name, code, department..."
                  options={employees.map((emp) => ({
                    value: emp.id,
                    label: `${emp.name} (${emp.employeeCode})`,
                    subLabel: emp.department,
                    badge: `Bal: ${emp.remainingAnnualBalance}d`,
                    badgeColor: "emerald" as const,
                  }))}
                />
              </div>

              {/* Selected Employee Live Accrual Telemetry Banner */}
              {selectedEmployee && (
                <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200/80 dark:border-blue-900/50 text-xs grid grid-cols-3 gap-2 text-center">
                  <div>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 block">Art. 77 Quota</span>
                    <span className="font-bold text-blue-900 dark:text-blue-300">
                      {selectedEmployee.statutoryQuota} Days
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 block">Vacation Taken</span>
                    <span className="font-bold text-amber-700 dark:text-amber-400">
                      {selectedEmployee.annualLeaveDaysTaken} Days
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 block">Available Balance</span>
                    <span className="font-black text-emerald-700 dark:text-emerald-400">
                      {selectedEmployee.remainingAnnualBalance} Days
                    </span>
                  </div>
                </div>
              )}

              {/* Leave Classification */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Statutory Classification (የፈቃድ ዓይነት) *
                </label>
                <select
                  name="leaveType"
                  required
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
                >
                  <option value="ANNUAL">Annual Vacation Leave (Art. 76–80: 16+ Days Paid)</option>
                  <option value="SICK">Medical Sick Leave (Art. 85–86: Certified, 3-Tier Pay)</option>
                  <option value="MATERNITY">Maternity Leave (Art. 88: 120 Consecutive Days 100% Pay)</option>
                  <option value="PATERNITY">Paternity Leave (Art. 81(2): 3 Consecutive Days Paid)</option>
                  <option value="FAMILY_EVENT">Family Events & Bereavement (Art. 81(1): 3 Days Paid)</option>
                  <option value="CIVIC_DUTY">Public Duties & Legal Obligations (Art. 82: Paid)</option>
                  <option value="TRAINING">Education & Vocational Training (Art. 83: Approved)</option>
                  <option value="UNPAID">Authorized Unpaid Absence (Art. 81(3))</option>
                </select>
                {activeCategory && (
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 italic">
                    {activeCategory.descriptionEn} ({activeCategory.descriptionAm})
                  </p>
                )}
              </div>

              {/* Date Pickers */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <EthiopianDatePicker
                  name="startDate"
                  label="Start Date (መጀመሪያ ቀን)"
                  required
                  value={startDate}
                  onChange={(iso) => setStartDate(iso)}
                />
                <EthiopianDatePicker
                  name="endDate"
                  label="End Date (መጨረሻ ቀን)"
                  required
                  value={endDate}
                  onChange={(iso) => setEndDate(iso)}
                />
              </div>

              {/* Dynamic Duration Badge */}
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-gray-500 dark:text-gray-400">
                  Calculated Duration:
                </span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {durationDays} {durationDays === 1 ? "Calendar Day" : "Calendar Days"}{" "}
                  {activeCategory?.isConsecutiveDays ? "(Consecutive)" : "(Working)"}
                </span>
              </div>

              {/* Conditional SICK LEAVE Fields (Art. 85 & 86) */}
              {leaveType === "SICK" && (
                <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900/60 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-300">
                    <HeartPulse className="w-4 h-4" />
                    <span>Statutory Medical Certification (Art. 85–86)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-0.5">
                        Medical Certificate # (የህክምና ማስረጃ ቁጥር) *
                      </label>
                      <input
                        type="text"
                        name="medicalCertNo"
                        required
                        value={medicalCertNo}
                        onChange={(e) => setMedicalCertNo(e.target.value)}
                        placeholder="e.g. MC-AA-2024-8891"
                        className="w-full px-3 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-0.5">
                        Treating Hospital / Clinic *
                      </label>
                      <input
                        type="text"
                        name="hospitalName"
                        required
                        value={hospitalName}
                        onChange={(e) => setHospitalName(e.target.value)}
                        placeholder="e.g. Tikur Anbessa Hospital"
                        className="w-full px-3 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                      />
                    </div>
                  </div>

                  {/* Sick Leave 3-Tier Pay Preview */}
                  {sickTiers && (
                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-rose-200 dark:border-rose-800 text-[11px] space-y-1">
                      <div className="flex justify-between font-semibold">
                        <span className="text-gray-600 dark:text-gray-400">Article 86 Pay Allocation:</span>
                        <span className="font-bold text-slate-900 dark:text-white">{sickTiers.explanation}</span>
                      </div>
                      <div className="flex justify-between text-gray-500">
                        <span>Cumulative 12-Month Sickness:</span>
                        <span>{sickTiers.cumulativeDaysAfterRequest} / 180 Days Maximum</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Handover & Justification */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1">
                  Reason & Site Duty Handover Arrangements
                </label>
                <textarea
                  name="reason"
                  rows={2}
                  placeholder="e.g. Annual leave. Site handover to Resident Engineer. Urgent matters reachable via phone."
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
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isPending ? "Validating & Submitting..." : "Submit Application (ሞዴል ኤልአር 01)"}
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
    certificateNo?: string | null;
    employeeName: string;
    employeeCode: string;
    department: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    durationDays: number;
    reason: string | null;
    medicalCertNo?: string | null;
    hospitalName?: string | null;
    payTierBreakdown?: string | null;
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
                Review Leave Application ({leave.certificateNo || "Model LR-01"})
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

                {leave.medicalCertNo && (
                  <div className="pt-1 border-t border-gray-200 dark:border-slate-700 font-mono text-[10px] text-rose-700 dark:text-rose-400">
                    Medical Cert: {leave.medicalCertNo} ({leave.hospitalName || "Hospital"})
                  </div>
                )}

                {leave.payTierBreakdown && (
                  <div className="text-[10px] text-slate-500 font-mono">
                    Statutory Pay: {leave.payTierBreakdown}
                  </div>
                )}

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
                  {isPending ? "Processing..." : "Approve Leave (ያጽድቁ)"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Article 84 Sickness During Annual Leave Suspension Modal
 */
export function SuspendAnnualLeaveModal({
  leave,
}: {
  leave: {
    id: string;
    certificateNo?: string | null;
    employeeName: string;
    startDate: string;
    endDate: string;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [hospStart, setHospStart] = useState(leave.startDate);
  const [hospEnd, setHospEnd] = useState(leave.endDate);
  const [medicalCertNo, setMedicalCertNo] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSuspend = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await suspendAnnualLeaveForInpatientSickness(
        leave.id,
        hospStart,
        hospEnd,
        medicalCertNo,
        hospitalName,
        notes
      );
      if (res.success) {
        alert(res.message);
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
        className="px-2 py-1 text-[10px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors cursor-pointer"
        title="Suspend Annual Leave for Inpatient Hospitalization (Article 84)"
      >
        Suspend (Art. 84)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-amber-700">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Suspend Annual Leave (Article 84)
                </h3>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Under <strong>Article 84 of Labour Proclamation 1156/2019</strong>, if a worker falls sick and requires inpatient medical care during annual leave, annual leave is suspended and converted to sick leave.
            </p>

            <form onSubmit={handleSuspend} className="mt-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <EthiopianDatePicker
                  name="hospStart"
                  label="Hospitalization In (የገባበት)"
                  required
                  value={hospStart}
                  onChange={(iso) => setHospStart(iso)}
                />
                <EthiopianDatePicker
                  name="hospEnd"
                  label="Discharge (የወጣበት)"
                  required
                  value={hospEnd}
                  onChange={(iso) => setHospEnd(iso)}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-0.5">
                  Hospital / Health Facility Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. St. Paul Hospital Millennium Medical College"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-0.5">
                  Inpatient Medical Certificate No *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. HOSP-ADM-2024-4412"
                  value={medicalCertNo}
                  onChange={(e) => setMedicalCertNo(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-0.5">
                  Physician Justification Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Inpatient surgery and recuperation notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50"
                >
                  {isPending ? "Suspending..." : "Confirm Article 84 Suspension"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Article 80 Termination Leave Payout Calculator Modal
 */
export function TerminationPayoutModal({
  employee,
}: {
  employee: EmployeeOption;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [isPending, startTransition] = useTransition();

  const handleOpen = () => {
    setIsOpen(true);
    startTransition(async () => {
      const res = await calculateTerminationLeavePayoutAction(employee.id);
      if (res.success) {
        setResult(res.data);
      }
    });
  };

  return (
    <>
      <button
        onClick={handleOpen}
        className="px-2 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 rounded-lg transition-colors cursor-pointer"
        title="Calculate Statutory Termination Payout under Article 80(2)"
      >
        Termination Payout (Art. 80)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-indigo-600">
                <DollarSign className="w-5 h-5" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Termination Leave Payout Assessment (Article 80(2))
                </h3>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Prohibition Warning Banner */}
            <div className="mt-3 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-xs text-rose-800 dark:text-rose-300 space-y-1">
              <span className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                Strict Legal Constraint — Article 80(1):
              </span>
              <p className="leading-tight text-[11px]">
                Under Ethiopian Labour Proclamation No. 1156/2019 Art. 80(1), paying wages in lieu of annual leave during active service is <strong>strictly null and void</strong>. Cash compensation is legally payable only upon final contract termination.
              </p>
            </div>

            {result ? (
              <div className="mt-4 space-y-3 text-xs">
                <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl space-y-1.5 font-mono">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Employee:</span>
                    <span className="font-bold text-gray-900 dark:text-white">{result.employeeName} ({result.employeeCode})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Tenure Completed:</span>
                    <span className="font-semibold text-blue-600">{result.tenureYears} Years</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Monthly Basic Salary:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{result.basicSalary.toLocaleString()} ETB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Daily Statutory Wage (Base 26d):</span>
                    <span className="font-bold text-slate-900 dark:text-white">{result.dailyWage.toLocaleString()} ETB / Day</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Total Statutory Quota (Art. 77):</span>
                    <span className="font-bold text-blue-600">{result.statutoryQuotaDays} Days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Annual Leave Taken to Date:</span>
                    <span className="font-bold text-amber-600">{result.annualLeaveTakenDays} Days</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-gray-200 dark:border-slate-700">
                    <span className="text-gray-500 font-bold">Unused Accrued Balance:</span>
                    <span className="font-black text-emerald-600">{result.unusedAccruedDays} Working Days</span>
                  </div>
                </div>

                {/* Final Gross Payout */}
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 text-center space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Gross Statutory Termination Leave Compensation
                  </span>
                  <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 font-mono">
                    {result.grossPayout.toLocaleString()} ETB
                  </div>
                  <p className="text-[10px] text-gray-500 font-mono">{result.formula}</p>
                  <p className="text-[10px] text-emerald-800 dark:text-emerald-400 italic">
                    {formatBirrInWordsEn(result.grossPayout)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-gray-400">
                Calculating statutory termination payout...
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
              >
                Close Assessment
              </button>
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

export function ViewLeaveRequestModal({
  leave,
}: {
  leave: {
    id: string;
    certificateNo: string;
    employeeName: string;
    employeeNameAmharic?: string | null;
    employeeCode: string;
    department: string;
    position: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    durationDays: number;
    reason: string | null;
    status: string;
    appliedAt?: string;
    medicalCertNo?: string | null;
    hospitalName?: string | null;
    isSuspended?: boolean;
    suspendedDate?: string | null;
    suspensionRemarks?: string | null;
    payTierBreakdown?: string | null;
    statutoryArticle?: string | null;
    reviewedBy?: string | null;
    reviewedAt?: string | null;
    remarks?: string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const reg = LEAVE_REGULATIONS_PROCLAMATION_1156[leave.leaveType];

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1 text-gray-400 hover:text-blue-600 transition-colors cursor-pointer"
        title="View Leave Certificate Dossier"
      >
        <Eye className="w-3.5 h-3.5 text-blue-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      Statutory Leave Certificate Dossier
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border ${
                        leave.status === "APPROVED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : leave.status === "REJECTED"
                          ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300"
                          : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {leave.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                    Cert No: {leave.certificateNo} • Enterprise HRM Directorate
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

            {/* Dossier Content */}
            <div className="space-y-4 mt-5 text-xs">
              {/* Employee Card */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                  Employee Details
                </span>
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                  {leave.employeeName}
                  {leave.employeeNameAmharic ? ` (${leave.employeeNameAmharic})` : ""}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400 font-mono mt-0.5">
                  Code: {leave.employeeCode} • {leave.department} • {leave.position}
                </div>
              </div>

              {/* Leave Specifications */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Leave Category</span>
                  <span className="font-bold text-gray-900 dark:text-white mt-1 block">
                    {reg?.nameEn || leave.leaveType}
                  </span>
                  <span className="text-[11px] text-gray-500 block">
                    {reg?.nameAm || ""}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Authorized Duration</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 mt-1 block text-sm">
                    {leave.durationDays} Working Days
                  </span>
                  <span className="text-[10px] text-gray-500 block">
                    {formatDeterministicDate(leave.startDate)} to {formatDeterministicDate(leave.endDate)}
                  </span>
                </div>
              </div>

              {/* Remuneration & Pay Tier */}
              <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-100 dark:border-blue-900/40 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 dark:text-blue-400 block">
                  Statutory Pay & Remuneration Tier
                </span>
                <div className="font-medium text-gray-900 dark:text-white">
                  {leave.payTierBreakdown || `${reg?.payPercentage || 100}% Statutory Remuneration`}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  Legal Basis: {leave.statutoryArticle || reg?.legalArticle || "Labour Proclamation No. 1156/2019"}
                </div>
              </div>

              {/* Reason / Medical Cert */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Application Reason & Justification</span>
                <p className="text-gray-800 dark:text-gray-200 italic">
                  &quot;{leave.reason || "Standard statutory leave entitlement."}&quot;
                </p>
                {(leave.medicalCertNo || leave.hospitalName) && (
                  <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-[11px] font-mono text-gray-600 dark:text-gray-400">
                    <span>Medical Cert: {leave.medicalCertNo || "Attached"}</span>
                    <span>Hospital: {leave.hospitalName || "Accredited Medical Facility"}</span>
                  </div>
                )}
              </div>

              {/* Reviewer / Decision notes */}
              {leave.reviewedBy && (
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200 dark:border-slate-700/60">
                  <div className="flex justify-between text-[11px] font-semibold text-gray-700 dark:text-gray-300">
                    <span>Decision by: {leave.reviewedBy}</span>
                    <span>{leave.reviewedAt ? formatDeterministicDate(leave.reviewedAt) : ""}</span>
                  </div>
                  {leave.remarks && (
                    <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-1">
                      Remarks: {leave.remarks}
                    </p>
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

export function EditLeaveRequestModal({
  leave,
}: {
  leave: {
    id: string;
    certificateNo: string;
    employeeName: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    reason: string | null;
    medicalCertNo?: string | null;
    hospitalName?: string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const [leaveType, setLeaveType] = useState(leave.leaveType);
  const [startDate, setStartDate] = useState(leave.startDate.slice(0, 10));
  const [endDate, setEndDate] = useState(leave.endDate.slice(0, 10));
  const [reason, setReason] = useState(leave.reason || "");
  const [medicalCertNo, setMedicalCertNo] = useState(leave.medicalCertNo || "");
  const [hospitalName, setHospitalName] = useState(leave.hospitalName || "");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData();
    formData.append("id", leave.id);
    formData.append("leaveType", leaveType);
    formData.append("startDate", startDate);
    formData.append("endDate", endDate);
    if (reason) formData.append("reason", reason);
    if (medicalCertNo) formData.append("medicalCertNo", medicalCertNo);
    if (hospitalName) formData.append("hospitalName", hospitalName);

    startTransition(async () => {
      const res = await updateLeaveRequest(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update leave request.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1 text-gray-400 hover:text-amber-600 transition-colors cursor-pointer"
        title="Edit Leave Request"
      >
        <Edit3 className="w-3.5 h-3.5 text-amber-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Statutory Leave Request
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    Cert: {leave.certificateNo} • {leave.employeeName}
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
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Leave Category *
                </label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                >
                  {Object.entries(LEAVE_REGULATIONS_PROCLAMATION_1156).map(([key, reg]) => (
                    <option key={key} value={key}>
                      {reg.nameEn} ({reg.nameAm})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    End Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {leaveType === "SICK" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Medical Cert No
                    </label>
                    <input
                      type="text"
                      value={medicalCertNo}
                      onChange={(e) => setMedicalCertNo(e.target.value)}
                      placeholder="e.g. MC-98214"
                      className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Hospital / Clinic
                    </label>
                    <input
                      type="text"
                      value={hospitalName}
                      onChange={(e) => setHospitalName(e.target.value)}
                      placeholder="e.g. Tikur Anbessa Hospital"
                      className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Reason / Purpose
                </label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide brief context or emergency details..."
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

export function DeleteLeaveRequestButton({
  leaveId,
  employeeName,
  certificateNo,
  leaveType,
}: {
  leaveId: string;
  employeeName: string;
  certificateNo?: string;
  leaveType?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteLeaveRequest(leaveId);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to cancel leave request.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1 text-gray-400 hover:text-rose-600 transition-colors cursor-pointer"
        title="Cancel / Delete Leave Request"
      >
        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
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
                  Cancel Leave Request
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  Cert: {certificateNo || leaveId.slice(0, 8)}
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs text-gray-600 dark:text-gray-300">
              <p>Are you sure you want to cancel and delete this leave request?</p>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-500">Employee:</span>
                  <span className="font-bold text-gray-900 dark:text-white">{employeeName}</span>
                </div>
                {leaveType && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Category:</span>
                    <span className="font-semibold text-blue-600">{leaveType}</span>
                  </div>
                )}
              </div>

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Once cancelled, this request will be permanently removed and logged in the HR audit trail.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
              >
                Keep Request
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
              >
                {isPending ? "Cancelling..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

