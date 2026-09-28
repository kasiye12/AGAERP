"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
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
} from "lucide-react";
import {
  ApplyLeaveModal,
  ReviewLeaveModal,
  CancelLeaveButton,
} from "./LeaveModals";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

export interface SerializedLeave {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  reason: string | null;
  status: string;
  appliedAt: string;
}

export interface EmployeeLeaveBalance {
  id: string;
  employeeCode: string;
  name: string;
  department: string;
  position: string;
  hireDate: string;
  tenureYears: number;
  statutoryEntitlement: number;
  annualLeaveDaysTaken: number;
  sickLeaveDaysTaken: number;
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
  const [activeTab, setActiveTab] = useState<"register" | "ledger" | "roster">("register");
  const [searchQuery, setSearchQuery] = useState("");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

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
        (l.reason && l.reason.toLowerCase().includes(searchQuery.toLowerCase()));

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
      case "COMPASSIONATE":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300 border-gray-300 dark:border-slate-700";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
      case "REJECTED":
        return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800";
      default:
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800";
    }
  };

  const employeeOptions = useMemo(() => {
    return employees.map((e) => ({
      id: e.id,
      employeeCode: e.employeeCode,
      name: e.name,
      department: e.department,
    }));
  }, [employees]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              Labour Proclamation No. 1156/2019 Articles 76–88
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">
            Statutory Leave & Attendance Administration
          </h1>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Annual vacation accrual calculations, certified medical leaves, 120-day maternity provisions, and absence approvals.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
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
            Site workforce availability: <strong>{stats.availabilityRate}%</strong>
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
            Requires Project Manager / HR action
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
            Cumulatively approved across all sites
          </div>
        </div>

        {/* KPI 4: Compliance Matrix */}
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Statutory Quotas
            </span>
            <ShieldCheck className="w-5 h-5 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-teal-600">
            16+ Days
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Base 16d + 1d per 2 yrs tenure (Art. 77)
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200 dark:border-slate-800 flex items-center gap-4">
        {[
          { id: "register", label: "Active Leave Applications", count: leaves.length },
          { id: "ledger", label: "Statutory Leave Balances & Accrual", count: employees.length },
          { id: "roster", label: "Site Duty Handover & Schedule" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 ${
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
                placeholder="Search by employee name, code, department, or reason..."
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
              <select
                value={leaveTypeFilter}
                onChange={(e) => setLeaveTypeFilter(e.target.value)}
                className="px-3 py-2 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Leave Types</option>
                <option value="ANNUAL">ANNUAL (Vacation)</option>
                <option value="SICK">SICK (Medical)</option>
                <option value="MATERNITY">MATERNITY</option>
                <option value="PATERNITY">PATERNITY</option>
                <option value="COMPASSIONATE">COMPASSIONATE</option>
                <option value="UNPAID">UNPAID</option>
              </select>

              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="px-3 py-2 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs font-semibold rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">PENDING</option>
                <option value="APPROVED">APPROVED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>
          </div>

          {/* Master Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Applicant Employee</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3">Leave Classification</th>
                    <th className="py-3 px-3">Date Range</th>
                    <th className="py-3 px-3 text-center">Duration</th>
                    <th className="py-3 px-3">Reason / Handover</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-800 dark:text-gray-200">
                  {filteredLeaves.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400 italic">
                        No leave requests found matching your search. Click &quot;Apply for Leave&quot; above.
                      </td>
                    </tr>
                  ) : (
                    filteredLeaves.map((leave) => (
                      <tr
                        key={leave.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <Link
                            href={`/hr/employee/${leave.employeeId}`}
                            className="font-bold text-gray-900 dark:text-white hover:text-blue-600 block"
                          >
                            {leave.employeeName}
                          </Link>
                          <span className="text-[10px] text-gray-400 font-mono">
                            {leave.employeeCode}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-gray-600 dark:text-gray-300">
                          {leave.department}
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${getLeaveTypeBadge(
                              leave.leaveType
                            )}`}
                          >
                            {leave.leaveType}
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
                          {leave.durationDays} {leave.durationDays === 1 ? "Day" : "Days"}
                        </td>

                        <td className="py-3 px-3 text-gray-500 max-w-xs truncate">
                          {leave.reason || "-"}
                        </td>

                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(
                              leave.status
                            )}`}
                          >
                            {leave.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {leave.status === "PENDING" && (
                              <>
                                <ReviewLeaveModal leave={leave} />
                                <CancelLeaveButton
                                  leaveId={leave.id}
                                  employeeName={leave.employeeName}
                                />
                              </>
                            )}
                            {leave.status === "APPROVED" && (
                              <Link
                                href={`/hr/letters?employeeId=${leave.employeeId}&template=LEAVE_APPROVAL`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 rounded-lg border border-blue-200 dark:border-blue-800 transition-colors shadow-xs"
                                title="Generate Official Amharic Leave Approval Letter"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Approval Letter</span>
                              </Link>
                            )}
                            {leave.status === "REJECTED" && (
                              <span className="text-[10px] text-gray-400">Rejected / Archived</span>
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
                Staff Annual Vacation Accrual & Balance Register
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Computed strictly under Ethiopian Labour Proclamation No. 1156/2019 Article 77 (16 Base Days + 1 additional day per 2 years tenure).
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 font-semibold uppercase text-gray-600 dark:text-gray-400">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-3">Dept & Role</th>
                    <th className="py-3 px-3">Hire Date</th>
                    <th className="py-3 px-3 text-center">Tenure (Yrs)</th>
                    <th className="py-3 px-3 text-center text-blue-600">Statutory Quota (Art. 77)</th>
                    <th className="py-3 px-3 text-center text-amber-600">Annual Taken</th>
                    <th className="py-3 px-3 text-center text-rose-600">Sick Taken</th>
                    <th className="py-3 px-4 text-right text-emerald-600 font-bold">Remaining Vacation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-800 dark:text-gray-200">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 px-4">
                        <Link
                          href={`/hr/employee/${emp.id}`}
                          className="font-bold text-gray-900 dark:text-white hover:text-blue-600"
                        >
                          {emp.name}
                        </Link>
                        <span className="text-[10px] text-gray-400 block font-mono">
                          {emp.employeeCode}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-medium block">{emp.position}</span>
                        <span className="text-[10px] text-gray-400">{emp.department}</span>
                      </td>

                      <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-400">
                        {emp.hireDate.split("T")[0]}
                      </td>

                      <td className="py-3 px-3 text-center font-bold">
                        {emp.tenureYears} Yrs
                      </td>

                      <td className="py-3 px-3 text-center font-bold text-blue-600 dark:text-blue-400">
                        {emp.statutoryEntitlement} Days
                      </td>

                      <td className="py-3 px-3 text-center font-semibold text-amber-600 dark:text-amber-400">
                        {emp.annualLeaveDaysTaken} Days
                      </td>

                      <td className="py-3 px-3 text-center font-semibold text-rose-600 dark:text-rose-400">
                        {emp.sickLeaveDaysTaken} Days
                      </td>

                      <td className="py-3 px-4 text-right font-black text-sm text-emerald-600 dark:text-emerald-400 font-mono">
                        {emp.remainingBalance} Days
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Absence Calendar & Handover Roster */}
      {activeTab === "roster" && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-600" />
              Site Duty Handover & Absence Coverage Roster
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Chronological schedule of approved absences to ensure uninterrupted construction project delivery.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {leaves
              .filter((l) => l.status === "APPROVED")
              .map((l) => (
                <div
                  key={l.id}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs space-y-2.5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                        {l.employeeName}
                      </h4>
                      <p className="text-xs text-gray-500">
                        {l.employeeCode} • {l.department}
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
                      <span className="text-gray-500">Dates:</span>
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
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Statutory Ethiopian Labour Proclamation Matrix Footer */}
      <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Scale className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-white">
            Ethiopian Statutory Leave Provisions & Labour Code Framework
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              Annual Leave Accrual (Art. 77)
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              An employee is entitled to an uninterrupted paid annual leave of not less than 16 working days for the first year of service, plus 1 additional working day for every additional 2 years of service.
            </p>
          </div>
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              Maternity Leave (Art. 88)
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Pregnant employees are entitled to a total of 120 consecutive days of paid maternity leave (30 days pre-natal and 90 days post-natal) with 100% full remuneration.
            </p>
          </div>
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              Sick & Special Leaves (Art. 81 & 85)
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Certified sick leave up to 6 months: 1st month 100% pay, next 2 months 50% pay, next 3 months unpaid. Bereavement and marriage leaves are granted for 3 consecutive days with pay.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
