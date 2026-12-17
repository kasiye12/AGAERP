"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  Calendar,
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  Filter,
  User,
  ShieldCheck,
  Scale,
  Building2,
  FileSpreadsheet,
  FileText,
  ArrowRight,
  ChevronRight,
  Users,
  Activity,
  Award,
  HeartPulse,
  Baby,
  Briefcase,
  DollarSign,
  Printer,
  CalendarPlus,
  BookOpen,
  Palmtree,
} from "lucide-react";
import {
  ApplyLeaveModal,
  ReviewLeaveModal,
  CancelLeaveButton,
  SuspendAnnualLeaveModal,
  TerminationPayoutModal,
  EmployeeOption,
  ViewLeaveRequestModal,
  EditLeaveRequestModal,
  DeleteLeaveRequestButton,
} from "./LeaveModals";
import { LeaveRequestCertificateModal, LeaveCertificateData } from "@/components/common/LeaveRequestCertificateModal";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { LEAVE_REGULATIONS_PROCLAMATION_1156 } from "@/lib/statutoryLeave";

export interface SerializedLeave {
  id: string;
  certificateNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  gender?: string | null;
  hireDate: string;
  basicSalary: number;
  leaveType: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  reason: string | null;
  status: string;
  appliedAt: string;
  // Statutory Fields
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
  annualLeaveDaysTaken: number;
  sickLeaveDaysTaken: number;
}

export interface EmployeeLeaveBalance {
  id: string;
  employeeCode: string;
  name: string;
  nameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  gender?: string | null;
  hireDate: string;
  basicSalary: number;
  tenureYears: number;
  completedMonths: number;
  statutoryEntitlement: number;
  annualLeaveDaysTaken: number;
  sickLeaveDaysTaken: number;
  maternityDaysTaken?: number;
  remainingBalance: number;
}

interface LeaveClientViewProps {
  leaves: SerializedLeave[];
  employees: EmployeeLeaveBalance[];
  departments: string[];
}

export default function LeaveClientView({
  leaves,
  employees,
  departments,
}: LeaveClientViewProps) {
  const [activeTab, setActiveTab] = useState<"register" | "ledger" | "roster" | "regulations">("register");
  const [searchQuery, setSearchQuery] = useState("");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Certificate Modal State
  const [selectedCertLeave, setSelectedCertLeave] = useState<LeaveCertificateData | null>(null);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);

  // KPI Calculations
  const stats = useMemo(() => {
    const totalRequests = leaves.length;
    const pendingCount = leaves.filter((l) => l.status === "PENDING").length;
    const approvedLeaves = leaves.filter((l) => l.status === "APPROVED");
    const totalApprovedDays = approvedLeaves.reduce((acc, l) => acc + l.durationDays, 0);

    const todayStr = new Date().toISOString().split("T")[0];
    const currentlyOnLeave = approvedLeaves.filter(
      (l) => l.startDate <= todayStr && l.endDate >= todayStr
    ).length;

    const totalStaff = employees.length;
    const availabilityRate =
      totalStaff > 0 ? Math.round(((totalStaff - currentlyOnLeave) / totalStaff) * 100) : 100;

    return {
      totalRequests,
      pendingCount,
      totalApprovedDays,
      currentlyOnLeave,
      availabilityRate,
      totalStaff,
    };
  }, [leaves, employees]);

  // Filtering
  const filteredLeaves = useMemo(() => {
    return leaves.filter((l) => {
      const matchesSearch =
        l.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (l.certificateNo && l.certificateNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (l.reason && l.reason.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (l.hospitalName && l.hospitalName.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesType = leaveTypeFilter === "ALL" || l.leaveType === leaveTypeFilter;
      const matchesDept = departmentFilter === "ALL" || l.department === departmentFilter;
      const matchesStatus = statusFilter === "ALL" || l.status === statusFilter;

      return matchesSearch && matchesType && matchesDept && matchesStatus;
    });
  }, [leaves, searchQuery, leaveTypeFilter, departmentFilter, statusFilter]);

  const getLeaveTypeBadge = (type: string) => {
    switch (type) {
      case "ANNUAL":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800";
      case "SICK":
        return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800";
      case "MATERNITY":
        return "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800";
      case "PATERNITY":
        return "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-300 dark:border-teal-800";
      case "FAMILY_EVENT":
      case "COMPASSIONATE":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800";
      case "CIVIC_DUTY":
        return "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800";
      case "TRAINING":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300 border-gray-300 dark:border-slate-700";
    }
  };

  const getStatusBadge = (status: string, isSuspended?: boolean) => {
    if (isSuspended) {
      return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-400";
    }
    switch (status) {
      case "APPROVED":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "REJECTED":
        return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800";
      default:
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800";
    }
  };

  const employeeOptions: EmployeeOption[] = useMemo(() => {
    return employees.map((e) => ({
      id: e.id,
      employeeCode: e.employeeCode,
      name: e.name,
      nameAmharic: e.nameAmharic,
      department: e.department,
      position: e.position,
      gender: e.gender,
      hireDate: e.hireDate,
      basicSalary: e.basicSalary,
      statutoryQuota: e.statutoryEntitlement,
      annualLeaveDaysTaken: e.annualLeaveDaysTaken,
      sickLeaveDaysTaken: e.sickLeaveDaysTaken,
      remainingAnnualBalance: e.remainingBalance,
    }));
  }, [employees]);

  const handleOpenCertificate = (leave: SerializedLeave) => {
    setSelectedCertLeave({
      id: leave.id,
      certificateNo: leave.certificateNo,
      appliedAt: leave.appliedAt,
      employeeId: leave.employeeId,
      employeeCode: leave.employeeCode,
      employeeName: leave.employeeName,
      employeeNameAmharic: leave.employeeNameAmharic,
      department: leave.department,
      departmentAmharic: leave.departmentAmharic,
      position: leave.position,
      positionAmharic: leave.positionAmharic,
      gender: leave.gender,
      hireDate: leave.hireDate,
      basicSalary: leave.basicSalary,
      leaveType: leave.leaveType,
      startDate: leave.startDate,
      endDate: leave.endDate,
      durationDays: leave.durationDays,
      reason: leave.reason,
      status: leave.status,
      medicalCertNo: leave.medicalCertNo,
      hospitalName: leave.hospitalName,
      isSuspended: leave.isSuspended,
      suspendedDate: leave.suspendedDate,
      suspensionRemarks: leave.suspensionRemarks,
      payTierBreakdown: leave.payTierBreakdown,
      statutoryArticle: leave.statutoryArticle,
      reviewedBy: leave.reviewedBy,
      reviewedAt: leave.reviewedAt,
      remarks: leave.remarks,
      annualLeaveDaysTaken: leave.annualLeaveDaysTaken,
      sickLeaveDaysTaken: leave.sickLeaveDaysTaken,
    });
    setIsCertModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              Labour Proclamation No. 1156/2019 Articles 76–88
            </span>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
              MODEL LR-01
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">
            Statutory Leave & Attendance Administration
          </h1>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Art. 77 tenure quotas (16+ days), Art. 85/86 medical 3-tier pay, Art. 84 inpatient hospital suspension, Art. 88 maternity (120 days), and Art. 80 termination compensation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/hr/leave/reports/of-017"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-300 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors shadow-xs"
            title="Form OF/AGA/HR/017 • Statutory Leave Entitlements & Utilization Dossier"
          >
            <FileSpreadsheet className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Official Dossier (OF-017)</span>
          </Link>
          <Link
            href="/hr/leave/roster"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors shadow-xs"
          >
            <Palmtree className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Annual Roster (Model AL-01)</span>
          </Link>
          <ApplyLeaveModal employees={employeeOptions} />
        </div>
      </div>

      {/* 4 Executive Leave KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Currently On-Leave */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Currently On Leave
            </span>
            <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {stats.currentlyOnLeave}{" "}
            <span className="text-xs font-normal text-gray-500">
              / {stats.totalStaff} Personnel
            </span>
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Active workforce availability: <strong>{stats.availabilityRate}%</strong>
          </div>
        </div>

        {/* KPI 2: Pending Authorizations */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
              Pending Approvals
            </span>
            <Clock className="w-5 h-5 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600">
            {stats.pendingCount}
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Requires PM / HR statutory sign-off
          </div>
        </div>

        {/* KPI 3: Approved Absence Days */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Approved Leave Days
            </span>
            <CalendarCheck className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600">
            {stats.totalApprovedDays}{" "}
            <span className="text-xs font-normal text-gray-500">Days</span>
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Authorized across construction sites
          </div>
        </div>

        {/* KPI 4: Compliance Quotas */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Statutory Quotas
            </span>
            <ShieldCheck className="w-5 h-5 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-teal-600">
            16+ Working Days
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Base 16d + 1d per 2 yrs tenure (Art. 77)
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200 dark:border-slate-800 flex items-center gap-4 overflow-x-auto">
        {[
          { id: "register", label: "Active Leave Applications (የፈቃድ ማመልከቻዎች)", count: leaves.length },
          { id: "ledger", label: "Statutory Leave Accrual & Balance Ledger (የዓመት ፈቃድ ስሌት)", count: employees.length },
          { id: "roster", label: "Site Handover & Annual Leave Roster (የጊዜ ሠሌዳ)" },
          { id: "regulations", label: "Proclamation 1156/2019 Regulatory Hub (ሕጋዊ ማዕቀፍ)" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === tab.id
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-semibold">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: Active Leave Applications */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* Search & Filter Controls */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by certificate #, employee name, code, hospital, or reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-2.5 text-xs text-gray-400 hover:text-gray-600"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="w-56">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={leaveTypeFilter}
                  onChange={(val) => setLeaveTypeFilter(val || "ALL")}
                  placeholder="All Leave Classifications"
                  searchPlaceholder="Search leave type..."
                  options={[
                    { value: "ALL", label: "All Leave Classifications" },
                    { value: "ANNUAL", label: "ANNUAL (Art. 77: 16+ Days)" },
                    { value: "SICK", label: "SICK (Art. 85-86: Medical)" },
                    { value: "MATERNITY", label: "MATERNITY (Art. 88: 120 Days)" },
                    { value: "PATERNITY", label: "PATERNITY (Art. 81(2): 3 Days)" },
                    { value: "FAMILY_EVENT", label: "FAMILY_EVENT (Art. 81(1): 3 Days)" },
                    { value: "CIVIC_DUTY", label: "CIVIC_DUTY (Art. 82: Court/Civic)" },
                    { value: "TRAINING", label: "TRAINING (Art. 83: Approved)" },
                    { value: "UNPAID", label: "UNPAID (Art. 81(3))" },
                  ]}
                />
              </div>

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

              <div className="w-40">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val || "ALL")}
                  placeholder="All Statuses"
                  searchPlaceholder="Search status..."
                  options={[
                    { value: "ALL", label: "All Statuses" },
                    { value: "PENDING", label: "PENDING" },
                    { value: "APPROVED", label: "APPROVED" },
                    { value: "REJECTED", label: "REJECTED" },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Master Applications Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Certificate # & Applicant</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3">Classification</th>
                    <th className="py-3 px-3">Date Range</th>
                    <th className="py-3 px-3 text-center">Duration</th>
                    <th className="py-3 px-3">Reason / Medical Certification</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-800 dark:text-gray-200">
                  {filteredLeaves.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400 italic">
                        No leave requests found matching your filter criteria. Click &quot;Apply for Leave&quot; above.
                      </td>
                    </tr>
                  ) : (
                    filteredLeaves.map((leave) => (
                      <tr
                        key={leave.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-mono text-[10px] text-blue-700 dark:text-blue-400 block font-bold">
                            {leave.certificateNo}
                          </span>
                          <Link
                            href={`/hr/employee/${leave.employeeId}`}
                            className="font-bold text-gray-900 dark:text-white hover:text-blue-600 block text-xs"
                          >
                            {leave.employeeName}
                          </Link>
                          <span className="text-[10px] text-gray-400 font-mono">
                            {leave.employeeCode} • {leave.gender || "Staff"}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-gray-600 dark:text-gray-300">
                          <span className="font-semibold block">{leave.department}</span>
                          <span className="text-[10px] text-gray-400">{leave.position}</span>
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${getLeaveTypeBadge(
                              leave.leaveType
                            )}`}
                          >
                            {leave.leaveType}
                          </span>
                          <span className="text-[9px] text-slate-400 block mt-0.5 font-mono">
                            {leave.statutoryArticle || "Proc. 1156/2019"}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-mono text-[11px] text-gray-700 dark:text-gray-300">
                            {leave.startDate} to {leave.endDate}
                          </div>
                          <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                            {formatEthiopianDate(leave.startDate, "short")} - {formatEthiopianDate(leave.endDate, "short")}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-center font-bold">
                          <span className="text-xs text-slate-900 dark:text-white">
                            {leave.durationDays} {leave.durationDays === 1 ? "Day" : "Days"}
                          </span>
                        </td>

                        <td className="py-3 px-3 max-w-xs">
                          {leave.isSuspended && (
                            <span className="inline-block px-1.5 py-0.2 rounded text-[9px] font-black bg-amber-100 text-amber-900 border border-amber-300 mr-1">
                              Art. 84 Suspended
                            </span>
                          )}
                          <span className="text-gray-600 dark:text-gray-300 text-xs block truncate">
                            {leave.reason || "-"}
                          </span>
                          {leave.medicalCertNo && (
                            <span className="text-[10px] text-rose-700 dark:text-rose-400 font-mono block">
                              Cert: {leave.medicalCertNo} ({leave.hospitalName || "Hospital"})
                            </span>
                          )}
                          {leave.payTierBreakdown && (
                            <span className="text-[9px] text-slate-500 block truncate">
                              Pay: {leave.payTierBreakdown}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-center">
                          <ApprovalStatusBadge
                            entityType="LeaveRequest"
                            entityId={leave.id}
                            entityTitle={`Leave Request: ${leave.employeeName} (${leave.leaveType})`}
                            currentStatus={leave.isSuspended ? "SUSPENDED" : leave.status}
                            size="xs"
                          />
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {/* Universal 360 View Dossier */}
                            <ViewLeaveRequestModal leave={leave} />

                            {/* Certificate (Model LR-01) Preview Button */}
                            <button
                              onClick={() => handleOpenCertificate(leave)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 rounded-lg border border-blue-200 dark:border-blue-800 transition-colors shadow-xs cursor-pointer"
                              title="View & Print Official Model LR-01 Certificate"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Model LR-01</span>
                            </button>

                            {/* Sickness During Annual Leave Suspension (Art. 84) */}
                            {leave.status === "APPROVED" && leave.leaveType === "ANNUAL" && !leave.isSuspended && (
                              <SuspendAnnualLeaveModal
                                leave={{
                                  id: leave.id,
                                  certificateNo: leave.certificateNo,
                                  employeeName: leave.employeeName,
                                  startDate: leave.startDate,
                                  endDate: leave.endDate,
                                }}
                              />
                            )}

                            {/* Review Action for PENDING */}
                            {leave.status === "PENDING" && (
                              <ReviewLeaveModal
                                leave={{
                                  id: leave.id,
                                  certificateNo: leave.certificateNo,
                                  employeeName: leave.employeeName,
                                  employeeCode: leave.employeeCode,
                                  department: leave.department,
                                  leaveType: leave.leaveType,
                                  startDate: leave.startDate,
                                  endDate: leave.endDate,
                                  durationDays: leave.durationDays,
                                  reason: leave.reason,
                                  medicalCertNo: leave.medicalCertNo,
                                  hospitalName: leave.hospitalName,
                                  payTierBreakdown: leave.payTierBreakdown,
                                }}
                              />
                            )}

                            {/* Edit Action for non-approved leaves */}
                            {leave.status !== "APPROVED" && (
                              <EditLeaveRequestModal leave={leave} />
                            )}

                            {/* Delete/Cancel Action for non-approved leaves */}
                            {leave.status !== "APPROVED" && (
                              <DeleteLeaveRequestButton
                                leaveId={leave.id}
                                employeeName={leave.employeeName}
                                certificateNo={leave.certificateNo}
                                leaveType={leave.leaveType}
                              />
                            )}

                            {/* Official Amharic Approval Letter Link */}
                            {leave.status === "APPROVED" && (
                              <Link
                                href={`/hr/letters?employeeId=${leave.employeeId}&template=LEAVE_APPROVAL`}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 rounded-lg transition-colors"
                                title="Amharic Letter"
                              >
                                <FileText className="w-3 h-3" />
                                <span>Letter</span>
                              </Link>
                            )}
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

      {/* TAB 2: Statutory Leave Accrual & Balance Ledger */}
      {activeTab === "ledger" && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                Staff Annual Vacation Accrual & Balance Register (የዓመት ፈቃድ ስሌትና ቀሪ ሂሳብ)
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Computed strictly under Ethiopian Labour Proclamation No. 1156/2019 Article 77: 16 working days after 1st year of service, +1 working day for every additional 2 years of service.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 font-semibold uppercase text-gray-600 dark:text-gray-400">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-3">Dept & Position</th>
                    <th className="py-3 px-3">Hire Date</th>
                    <th className="py-3 px-3 text-center">Tenure (Yrs)</th>
                    <th className="py-3 px-3 text-center text-blue-600">Statutory Quota (Art. 77)</th>
                    <th className="py-3 px-3 text-center text-amber-600">Annual Taken</th>
                    <th className="py-3 px-3 text-center text-rose-600">Sick Days (12M)</th>
                    <th className="py-3 px-3 text-center text-emerald-600 font-bold">Remaining Balance</th>
                    <th className="py-3 px-4 text-right">Termination Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-800 dark:text-gray-200">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 px-4">
                        <Link
                          href={`/hr/employee/${emp.id}`}
                          className="font-bold text-gray-900 dark:text-white hover:text-blue-600 block text-xs"
                        >
                          {emp.name}
                        </Link>
                        <span className="text-[10px] text-gray-400 block font-mono">
                          {emp.employeeCode} • {emp.gender || "Staff"}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-semibold block">{emp.position}</span>
                        <span className="text-[10px] text-gray-400">{emp.department}</span>
                      </td>

                      <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-400">
                        <div>{emp.hireDate}</div>
                        <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {formatEthiopianDate(emp.hireDate, "short")} ዓ.ም
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center font-bold">
                        {emp.tenureYears} Yrs
                      </td>

                      <td className="py-3 px-3 text-center font-bold text-blue-600 dark:text-blue-400">
                        {emp.statutoryEntitlement} Working Days
                      </td>

                      <td className="py-3 px-3 text-center font-semibold text-amber-600 dark:text-amber-400">
                        {emp.annualLeaveDaysTaken} Days
                      </td>

                      <td className="py-3 px-3 text-center font-semibold text-rose-600 dark:text-rose-400">
                        {emp.sickLeaveDaysTaken} Days
                      </td>

                      <td className="py-3 px-3 text-center font-black text-sm text-emerald-600 dark:text-emerald-400 font-mono">
                        {emp.remainingBalance} Days
                      </td>

                      <td className="py-3 px-4 text-right">
                        <TerminationPayoutModal
                          employee={{
                            id: emp.id,
                            employeeCode: emp.employeeCode,
                            name: emp.name,
                            nameAmharic: emp.nameAmharic,
                            department: emp.department,
                            position: emp.position,
                            gender: emp.gender,
                            hireDate: emp.hireDate,
                            basicSalary: emp.basicSalary,
                            statutoryQuota: emp.statutoryEntitlement,
                            annualLeaveDaysTaken: emp.annualLeaveDaysTaken,
                            sickLeaveDaysTaken: emp.sickLeaveDaysTaken,
                            remainingAnnualBalance: emp.remainingBalance,
                          }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Absence Calendar & Duty Handover Roster */}
      {activeTab === "roster" && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-600" />
              Annual Leave Schedule & Duty Handover Roster (Articles 78 & 79)
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Statutory annual leave schedule drawn up by employer taking operational site requirements and worker preferences into account. Postponement capped at 2 years maximum.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {leaves
              .filter((l) => l.status === "APPROVED")
              .map((l) => (
                <div
                  key={l.id}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400 font-bold block">
                        {l.certificateNo}
                      </span>
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                        {l.employeeName}
                      </h4>
                      <p className="text-xs text-gray-500">
                        {l.employeeCode} • {l.department} ({l.position})
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${getLeaveTypeBadge(
                        l.leaveType
                      )}`}
                    >
                      {l.leaveType}
                    </span>
                  </div>

                  <div className="p-2.5 bg-gray-50 dark:bg-slate-800/50 rounded-lg text-xs space-y-1">
                    <div className="flex justify-between font-mono">
                      <span className="text-gray-500">Scheduled Dates:</span>
                      <span className="font-bold text-gray-900 dark:text-white">
                        {l.startDate} to {l.endDate} ({l.durationDays} Days)
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                      <span>ዓ.ም (E.C.):</span>
                      <span>
                        {formatEthiopianDate(l.startDate, "short")} - {formatEthiopianDate(l.endDate, "short")}
                      </span>
                    </div>
                  </div>

                  {l.reason && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 italic">
                      &ldquo;{l.reason}&rdquo;
                    </p>
                  )}

                  <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-mono">
                      Approved By: {l.reviewedBy || "HR Directorate"}
                    </span>
                    <button
                      onClick={() => handleOpenCertificate(l)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Model LR-01 Certificate</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 4: Proclamation 1156/2019 Regulatory Hub */}
      {activeTab === "regulations" && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  Ethiopian Labour Proclamation No. 1156/2019 Statutory Leave Framework
                </h3>
                <p className="text-xs text-gray-500">
                  Comprehensive legal codified standards governing annual leave, sick leave, maternity protection, and employee paid rest rights.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.values(LEAVE_REGULATIONS_PROCLAMATION_1156).map((reg) => (
              <div
                key={reg.code}
                className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      {reg.legalArticle}
                    </span>
                    <h4 className="text-sm font-black text-gray-900 dark:text-white">
                      {reg.nameEn}
                    </h4>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 font-serif">
                      {reg.nameAm}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono">
                    {reg.payPercentage}% Pay
                  </span>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {reg.descriptionEn}
                </p>

                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Statutory Rules & Safeguards:
                  </span>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                    {reg.statutoryRules.map((rule, idx) => (
                      <li key={idx} className="leading-tight">{rule}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Model LR-01 Certificate Modal Mount */}
      <LeaveRequestCertificateModal
        data={selectedCertLeave}
        isOpen={isCertModalOpen}
        onClose={() => {
          setIsCertModalOpen(false);
          setSelectedCertLeave(null);
        }}
      />
    </div>
  );
}
