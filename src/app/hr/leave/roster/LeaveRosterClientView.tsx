"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Palmtree,
  Calendar,
  CalendarRange,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  User,
  Users,
  Building,
  Scale,
  ShieldCheck,
  Printer,
  ChevronRight,
  AlertTriangle,
  UserCheck,
  Sparkles,
  ArrowRight,
  Eye,
} from "lucide-react";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  AddRosterEntryModal,
  PostponeLeaveModal,
  EndorseRosterModal,
  AutoGenerateRosterButton,
  DeleteRosterButton,
  RosterEmployeeOption,
  RosterProjectOption,
} from "./LeaveRosterModals";
import {
  AnnualLeaveRosterModal,
  AnnualLeaveRosterCertificateData,
} from "@/components/common/AnnualLeaveRosterModal";
import {
  STAGGERED_LEAVE_BATCHES,
  POSTPONEMENT_REASONS,
  validatePostponementLimit,
} from "@/lib/statutoryLeaveRoster";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface SerializedLeaveRoster {
  id: string;
  rosterNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  basicSalary: number;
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
}

interface LeaveRosterClientViewProps {
  rosters: SerializedLeaveRoster[];
  employees: RosterEmployeeOption[];
  projects: RosterProjectOption[];
  departments: string[];
}

export default function LeaveRosterClientView({
  rosters,
  employees,
  projects,
  departments,
}: LeaveRosterClientViewProps) {
  const [activeTab, setActiveTab] = useState<"register" | "gantt" | "postponements" | "legal">("register");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("ALL");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const [selectedRosterForModal, setSelectedRosterForModal] = useState<AnnualLeaveRosterCertificateData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filtered rosters
  const filteredRosters = useMemo(() => {
    return rosters.filter((r) => {
      const matchesSearch =
        searchQuery === "" ||
        r.rosterNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.reliefEmployeeName && r.reliefEmployeeName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        r.department.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesBatch = selectedBatch === "ALL" || r.staggeredBatch === selectedBatch;
      const matchesDept = selectedDept === "ALL" || r.department === selectedDept;
      const matchesStatus = selectedStatus === "ALL" || r.status === selectedStatus;

      return matchesSearch && matchesBatch && matchesDept && matchesStatus;
    });
  }, [rosters, searchQuery, selectedBatch, selectedDept, selectedStatus]);

  // Executive KPI Computations
  const totalRostered = rosters.length;
  const totalVacationDays = rosters.reduce((sum, r) => sum + r.totalEntitlementDays, 0);
  const activePostponements = rosters.filter((r) => r.isPostponed).length;
  const approvedCount = rosters.filter((r) => r.status === "HR_APPROVED" || r.status === "COMPLETED_TAKEN").length;
  const approvalRatePercent = totalRostered > 0 ? Math.round((approvedCount / totalRostered) * 100) : 0;

  // Staggered distribution counts
  const batchCounts = useMemo(() => {
    const counts: Record<string, number> = { BATCH_Q1: 0, BATCH_Q2: 0, BATCH_Q3: 0, BATCH_Q4: 0 };
    rosters.forEach((r) => {
      if (counts[r.staggeredBatch] !== undefined) {
        counts[r.staggeredBatch]++;
      }
    });
    return counts;
  }, [rosters]);

  const handleOpenCertificate = (r: SerializedLeaveRoster) => {
    setSelectedRosterForModal(r);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      
      {/* HERO TITLE & ACTIONS */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 rounded-xl">
            <Palmtree className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Statutory Annual Leave Scheduling &amp; Roster Hub
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-mono">
                Model AL-01
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-serif mt-0.5">
              የዓመት የዕረፍት ፈቃድ መርሐ-ግብር እና እቅድ ማሳወቂያ • የኢትዮጵያ አሰሪና ሠራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011 አንቀጽ 78
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AutoGenerateRosterButton departments={departments} />
          <AddRosterEntryModal employees={employees} projects={projects} />
        </div>
      </div>

      {/* 4 EXECUTIVE KPI HERO CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1 */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Scheduled Workforce</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {totalRostered} <span className="text-xs font-sans text-slate-500">Staff</span>
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 font-bold border border-emerald-200">
              Art. 78 Roster
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-serif">
            ጠቅላላ መርሐ-ግብር የተያዘላቸው ሠራተኞች ብዛት
          </div>
        </div>

        {/* KPI 2 */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Total Vacation Quota</span>
            <Calendar className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-blue-700 dark:text-blue-400 font-mono">
              {totalVacationDays} <span className="text-xs font-sans text-slate-500">Days</span>
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 font-bold border border-blue-200">
              16d+ Tenure
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-serif">
            በአዋጅ አንቀጽ 77 የተሰላ ጠቅላላ የተፈቀደ የዕረፍት ቀናት
          </div>
        </div>

        {/* KPI 3 */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Postponed Leaves</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-amber-700 dark:text-amber-400 font-mono">
              {activePostponements} <span className="text-xs font-sans text-slate-500">Cases</span>
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 font-bold border border-amber-200">
              Max 2 Years
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-serif">
            በአንቀጽ 79 የተላለፉ የዕረፍት ፈቃዶች ኦዲት
          </div>
        </div>

        {/* KPI 4 */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Endorsement &amp; Approval</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono">
              {approvalRatePercent}%
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 font-bold border border-emerald-200">
              {approvedCount}/{totalRostered} Approved
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-serif">
            በአመራርና በሰው ሃብት የተረጋገጠ መርሐ-ግብር ምጣኔ
          </div>
        </div>

      </div>

      {/* NAVIGATION TABS */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex gap-2 overflow-x-auto pb-1 text-xs">
        <button
          onClick={() => setActiveTab("register")}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === "register"
              ? "bg-emerald-700 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Annual Vacation Master Roster (Model AL-01)</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {rosters.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("gantt")}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === "gantt"
              ? "bg-emerald-700 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <CalendarRange className="w-4 h-4" />
          <span>Quarterly Staggered Gantt &amp; Relief Matrix</span>
        </button>

        <button
          onClick={() => setActiveTab("postponements")}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === "postponements"
              ? "bg-emerald-700 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Article 79 Postponement Audit Radar</span>
          {activePostponements > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500 text-white font-bold">
              {activePostponements}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("legal")}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === "legal"
              ? "bg-emerald-700 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Labour Proclamation No. 1156/2019 Part 6 Legal Code</span>
        </button>
      </div>

      {/* TAB CONTENT 1: MASTER ROSTER */}
      {activeTab === "register" && (
        <div className="space-y-4">
          
          {/* FILTER BAR */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search worker, badge, relief officer..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="min-w-[180px]">
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search quarter batch..."
                  value={selectedBatch}
                  onChange={setSelectedBatch}
                  options={[
                    { value: "ALL", label: "All Quarterly Batches" },
                    ...Object.values(STAGGERED_LEAVE_BATCHES).map((b) => ({
                      value: b.code,
                      label: `${b.quarter} (${b.monthsEn})`,
                    })),
                  ]}
                />
              </div>

              <div className="min-w-[190px]">
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search department..."
                  value={selectedDept}
                  onChange={setSelectedDept}
                  options={[
                    { value: "ALL", label: "All Departments" },
                    ...departments.map((d) => ({ value: d, label: d })),
                  ]}
                />
              </div>

              <div className="min-w-[175px]">
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search status..."
                  value={selectedStatus}
                  onChange={setSelectedStatus}
                  options={[
                    { value: "ALL", label: "All Statuses" },
                    { value: "DRAFT_PROPOSED", label: "DRAFT_PROPOSED" },
                    { value: "SUPERVISOR_ENDORSED", label: "SUPERVISOR_ENDORSED" },
                    { value: "HR_APPROVED", label: "HR_APPROVED" },
                    { value: "POSTPONED", label: "POSTPONED" },
                    { value: "COMPLETED_TAKEN", label: "COMPLETED_TAKEN" },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* TABLE */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Document / Serial</th>
                    <th className="py-3 px-4">Employee / Vacationer</th>
                    <th className="py-3 px-4">Tenure &amp; Quota</th>
                    <th className="py-3 px-4">Batch &amp; Vacation Dates</th>
                    <th className="py-3 px-4">Assigned Relief Officer</th>
                    <th className="py-3 px-4">Postponement Status</th>
                    <th className="py-3 px-4">Workflow Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredRosters.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        No annual leave roster entries found matching current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredRosters.map((r) => {
                      const batch = STAGGERED_LEAVE_BATCHES[r.staggeredBatch] || STAGGERED_LEAVE_BATCHES.BATCH_Q1;
                      const postLimit = validatePostponementLimit(r.consecutivePostponementYears);

                      return (
                        <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                          
                          {/* Document Serial */}
                          <td className="py-3 px-4 font-mono font-bold text-emerald-900 dark:text-emerald-300">
                            <div>{r.rosterNo}</div>
                            <span className="text-[9px] text-slate-400 font-sans">
                              {r.calendarYear} ({r.calendarYearEth})
                            </span>
                          </td>

                          {/* Employee */}
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {r.employeeName}
                            </div>
                            {r.employeeNameAmharic && (
                              <div className="text-[10px] text-slate-500 font-serif">
                                {r.employeeNameAmharic}
                              </div>
                            )}
                            <div className="text-[10px] text-slate-400 font-mono">
                              {r.employeeCode} • {r.department}
                            </div>
                          </td>

                          {/* Tenure & Statutory Quota */}
                          <td className="py-3 px-4 font-mono">
                            <div className="font-bold text-emerald-700 dark:text-emerald-400 text-xs">
                              {r.totalEntitlementDays} Working Days
                            </div>
                            <div className="text-[10px] text-slate-500 font-sans">
                              Base: {r.baseStatutoryDays}d | Incr: +{r.serviceIncrementDays}d
                            </div>
                            <div className="text-[9px] text-slate-400 font-mono">
                              {r.tenureYears} yrs tenure
                            </div>
                          </td>

                          {/* Batch & Dates */}
                          <td className="py-3 px-4">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${batch.badgeClass}`}>
                              {batch.quarter} ({batch.monthsEn})
                            </span>
                            <div className="font-semibold text-slate-800 dark:text-slate-200 mt-1 font-mono text-[11px]">
                              {formatDeterministicDate(r.scheduledStart)} &rarr; {formatDeterministicDate(r.scheduledEnd)}
                            </div>
                            <span className="text-[9px] text-slate-400 font-mono">
                              {r.scheduledDurationDays} days scheduled
                            </span>
                          </td>

                          {/* Relief Officer */}
                          <td className="py-3 px-4 max-w-[170px]">
                            {r.reliefEmployeeName ? (
                              <div className="flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-200 truncate">
                                <UserCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                <span className="truncate">{r.reliefEmployeeName}</span>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[10px]">Unassigned</span>
                            )}
                            {r.handoverPlan && (
                              <div className="text-[9px] text-slate-500 truncate" title={r.handoverPlan}>
                                Handover: {r.handoverPlan}
                              </div>
                            )}
                          </td>

                          {/* Postponement Status */}
                          <td className="py-3 px-4">
                            {r.isPostponed ? (
                              <div className="space-y-1">
                                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300">
                                  Postponed ({r.consecutivePostponementYears}/2 yrs)
                                </span>
                                {r.postponedToDate && (
                                  <div className="text-[9px] text-slate-500 font-mono">
                                    To: {formatDeterministicDate(r.postponedToDate)}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                Regular Schedule
                              </span>
                            )}
                          </td>

                          {/* Workflow Status */}
                          <td className="py-3 px-4">
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                              {r.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => handleOpenCertificate(r)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors"
                              title="Print Model AL-01 Certificate"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>AL-01</span>
                            </button>

                            {!r.isPostponed && r.status !== "COMPLETED_TAKEN" && (
                              <PostponeLeaveModal
                                rosterId={r.id}
                                rosterNo={r.rosterNo}
                                consecutiveYears={r.consecutivePostponementYears}
                              />
                            )}

                            {r.status !== "COMPLETED_TAKEN" && (
                              <EndorseRosterModal
                                rosterId={r.id}
                                rosterNo={r.rosterNo}
                                currentStatus={r.status}
                              />
                            )}

                            <DeleteRosterButton
                              rosterId={r.id}
                              rosterNo={r.rosterNo}
                            />
                          </td>

                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB CONTENT 2: QUARTERLY STAGGERED GANTT & RELIEF MATRIX */}
      {activeTab === "gantt" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.values(STAGGERED_LEAVE_BATCHES).map((batch) => {
            const batchStaff = rosters.filter((r) => r.staggeredBatch === batch.code);
            return (
              <div
                key={batch.code}
                className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
              >
                <div className="flex justify-between items-center border-b pb-2">
                  <span className={`px-2.5 py-0.5 rounded text-xs font-bold border ${batch.badgeClass}`}>
                    {batch.quarter}
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                    {batchStaff.length} Vacationers
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {batch.nameEn}
                  </h4>
                  <div className="text-xs text-slate-500 font-serif">
                    {batch.nameAm}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
                    Window: {batch.monthsEn} ({batch.monthsAm})
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 max-h-64 overflow-y-auto">
                  {batchStaff.length === 0 ? (
                    <div className="text-slate-400 text-center py-4 text-[11px]">
                      No staff scheduled for this quarter.
                    </div>
                  ) : (
                    batchStaff.map((staff) => (
                      <div
                        key={staff.id}
                        className="p-2 bg-slate-50 dark:bg-slate-800/60 rounded border border-slate-200 dark:border-slate-700 text-[11px] space-y-1"
                      >
                        <div className="flex justify-between font-bold text-slate-900 dark:text-white">
                          <span>{staff.employeeName}</span>
                          <span className="font-mono text-emerald-700">{staff.totalEntitlementDays}d</span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {staff.department} • {staff.position}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {formatDeterministicDate(staff.scheduledStart)} &rarr; {formatDeterministicDate(staff.scheduledEnd)}
                        </div>
                        {staff.reliefEmployeeName && (
                          <div className="text-[9px] text-blue-600 flex items-center gap-1 font-medium">
                            <UserCheck className="w-3 h-3" /> Relief: {staff.reliefEmployeeName}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB CONTENT 3: ARTICLE 79 POSTPONEMENT AUDIT RADAR */}
      {activeTab === "postponements" && (
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs space-y-1">
            <h3 className="font-bold flex items-center gap-2 text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
              <span>Article 79 Statutory Postponement Compliance Engine</span>
            </h3>
            <p>
              Under Ethiopian Labour Proclamation No. 1156/2019 Article 79(3), annual leave postponed either upon worker request or due to urgent employer requirements <strong>CANNOT BE DELAYED FOR MORE THAN TWO (2) YEARS</strong>. Postponed leave from the preceding year must be taken together with leave of the current year.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 text-[10px] uppercase font-semibold text-slate-600">
                <tr>
                  <th className="py-3 px-4">Roster Serial</th>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Original Scheduled Dates</th>
                  <th className="py-3 px-4">Postponed Target Date</th>
                  <th className="py-3 px-4">Grounds &amp; Justification</th>
                  <th className="py-3 px-4">Consecutive Years</th>
                  <th className="py-3 px-4">Compliance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rosters.filter((r) => r.isPostponed).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No active postponements on record. All annual vacation leaves are currently scheduled on track.
                    </td>
                  </tr>
                ) : (
                  rosters
                    .filter((r) => r.isPostponed)
                    .map((r) => {
                      const postLimit = validatePostponementLimit(r.consecutivePostponementYears);
                      const reasonDef = r.postponementReason ? POSTPONEMENT_REASONS[r.postponementReason] : null;

                      return (
                        <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-mono font-bold text-amber-900 dark:text-amber-300">
                            {r.rosterNo}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 dark:text-white">{r.employeeName}</div>
                            <div className="text-[10px] text-slate-500">{r.department}</div>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px]">
                            {formatDeterministicDate(r.scheduledStart)} &rarr; {formatDeterministicDate(r.scheduledEnd)}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-amber-800 text-[11px]">
                            {r.postponedToDate ? formatDeterministicDate(r.postponedToDate) : "TBD"}
                          </td>
                          <td className="py-3 px-4 max-w-[200px]">
                            <div className="font-semibold text-slate-800">{reasonDef?.nameEn || r.postponementReason}</div>
                            <div className="text-[10px] text-slate-500 truncate" title={r.postponementJustification || ""}>
                              {r.postponementJustification}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-center">
                            <span className="px-2 py-0.5 rounded bg-slate-100 border text-xs">
                              {r.consecutivePostponementYears} / 2 yrs
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] border ${postLimit.badgeClass}`}>
                              {postLimit.warningNotice}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: LEGAL CODE */}
      {activeTab === "legal" && (
        <div className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-5 text-xs">
          <div className="border-b pb-3">
            <h2 className="text-base font-black text-slate-900 dark:text-white font-serif">
              Federal Democratic Republic of Ethiopia • Labour Proclamation No. 1156/2019 Part 6: Leave
            </h2>
            <p className="text-slate-500 font-serif">
              የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ የአሰሪና ሠራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011 ክፍል 6 (ፈቃድ - የዓመት ዕረፍት ፈቃድ)
            </p>
          </div>

          <div className="space-y-4 leading-relaxed text-slate-700 dark:text-slate-300">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border space-y-1">
              <h4 className="font-bold text-slate-900 dark:text-white">Article 76: General Principle &amp; Prohibition of Cash Buyout (ጠቅላላ መርህ)</h4>
              <p>
                1. An agreement by a worker to waive his right to annual leave shall be <strong>null and void</strong>.
                <br />
                2. Replacing annual leave by payment in cash shall be prohibited. The worker must actually take the leave as rest.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border space-y-1">
              <h4 className="font-bold text-slate-900 dark:text-white">Article 77: Amount of Annual Leave (የዓመት ዕረፍት ፈቃድ መጠን)</h4>
              <p>
                1. A worker who has completed one year of service shall be entitled to uninterrupted annual leave with pay of <strong>sixteen (16) working days</strong>.
                <br />
                2. A worker who has served for more than one year shall be entitled to an additional <strong>one (1) working day for every additional two (2) years</strong> of service.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border space-y-1">
              <h4 className="font-bold text-slate-900 dark:text-white">Article 78: Granting of Leave &amp; Annual Roster (የዕረፍት ፈቃድ አሰጣጥ)</h4>
              <p>
                1. An employer shall draw up a leave schedule for the calendar year, taking into consideration both the operational needs of the enterprise and the employee's personal preferences.
                <br />
                2. The employer shall notify the worker of the scheduled date of his leave at least <strong>one (1) month in advance</strong>.
              </p>
            </div>

            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 rounded-lg border border-amber-200 text-amber-950 dark:text-amber-200 space-y-1">
              <h4 className="font-bold">Article 79: Postponement of Annual Leave (የዓመት ዕረፍት ፈቃድን ስለማስተላለፍ)</h4>
              <p>
                1. Annual leave may be postponed if requested by the worker and approved by the employer, or if dictated by urgent operational requirements of the enterprise.
                <br />
                2. Postponed annual leave <strong>CANNOT BE DELAYED FOR MORE THAN TWO (2) YEARS</strong>. A worker must not be prevented from taking his postponed leave in the subsequent year.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border space-y-1">
              <h4 className="font-bold text-slate-900 dark:text-white">Article 84: Sickness During Annual Leave (በዓመት ዕረፍት ወቅት ስለሚደርስ ህመም)</h4>
              <p>
                If a worker falls sick and requires inpatient medical treatment while on annual leave, the annual leave shall be suspended and replaced by sick leave upon submission of a medical certificate issued in accordance with Article 85.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MOUNTED PRINTABLE CERTIFICATE MODAL */}
      <AnnualLeaveRosterModal
        data={selectedRosterForModal}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />

    </div>
  );
}
