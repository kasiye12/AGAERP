"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  HeartPulse,
  Stethoscope,
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building,
  DollarSign,
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  Phone,
  MapPin,
  Search,
  Filter,
  Download,
  Printer,
  ChevronDown,
  LayoutGrid,
  Table as TableIcon,
  Check,
  Calendar,
  Layers,
  ArrowRight,
  Activity,
  Award,
  Users,
  Building2,
  FileCheck,
  XCircle,
} from "lucide-react";
import {
  LodgeClaimModal,
  AdjudicateClaimModal,
  AddFacilityModal,
  ViewMedicalClaimModal,
  DeleteClaimButton,
  DeleteFacilityButton,
} from "./HealthModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface SerializedFacility {
  id: string;
  facilityCode: string;
  name: string;
  type: string;
  location: string;
  contactNumber: string | null;
  status: string;
  claimsCount: number;
}

export interface SerializedMedicalClaim {
  id: string;
  claimNumber: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string | null;
  facilityId: string;
  facilityName: string;
  facilityType: string;
  claimType: string;
  description: string;
  amountClaimed: number;
  amountApproved: number | null;
  incidentDate: string;
  filingDate: string;
  status: string;
}

export interface EmployeeOption {
  id: string;
  name: string;
  code: string;
  department: string;
}

export interface FacilityOption {
  id: string;
  name: string;
  type: string;
}

interface HealthClientViewProps {
  claims: SerializedMedicalClaim[];
  facilities: SerializedFacility[];
  employees: EmployeeOption[];
}

export function HealthClientView({
  claims,
  facilities,
  employees,
}: HealthClientViewProps) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<
    "claims" | "facilities" | "statutory" | "analytics"
  >("claims");

  // View mode
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [claimTypeFilter, setClaimTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [facilityFilter, setFacilityFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");

  // Unique departments for filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    claims.forEach((c) => {
      if (c.department) set.add(c.department);
    });
    return Array.from(set).sort();
  }, [claims]);

  // Unique facilities for filter
  const facilityNames = useMemo(() => {
    const set = new Set<string>();
    facilities.forEach((f) => set.add(f.name));
    return Array.from(set).sort();
  }, [facilities]);

  // Facility options for modals
  const facilityOptions: FacilityOption[] = useMemo(
    () => facilities.map((f) => ({ id: f.id, name: f.name, type: f.type })),
    [facilities]
  );

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalClaims = claims.length;
    const accidentCount = claims.filter(
      (c) => c.claimType === "WORKPLACE_ACCIDENT"
    ).length;
    const totalApprovedETB = claims.reduce(
      (acc, c) => acc + (c.amountApproved || 0),
      0
    );
    const totalClaimedETB = claims.reduce(
      (acc, c) => acc + c.amountClaimed,
      0
    );
    const pendingReviewCount = claims.filter(
      (c) => c.status === "SUBMITTED" || c.status === "UNDER_REVIEW"
    ).length;
    const approvedCount = claims.filter((c) => c.status === "APPROVED").length;
    const rejectedCount = claims.filter((c) => c.status === "REJECTED").length;

    return {
      totalClaims,
      accidentCount,
      totalApprovedETB,
      totalClaimedETB,
      pendingReviewCount,
      approvedCount,
      rejectedCount,
      networkSize: facilities.length,
    };
  }, [claims, facilities]);

  // Filtered Claims
  const filteredClaims = useMemo(() => {
    return claims.filter((c) => {
      if (claimTypeFilter !== "ALL" && c.claimType !== claimTypeFilter)
        return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (facilityFilter !== "ALL" && c.facilityName !== facilityFilter)
        return false;
      if (departmentFilter !== "ALL" && c.department !== departmentFilter)
        return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const inNum = c.claimNumber.toLowerCase().includes(q);
        const inEmp = c.employeeName.toLowerCase().includes(q);
        const inCode = c.employeeCode.toLowerCase().includes(q);
        const inFac = c.facilityName.toLowerCase().includes(q);
        const inDesc = c.description.toLowerCase().includes(q);
        return inNum || inEmp || inCode || inFac || inDesc;
      }
      return true;
    });
  }, [
    claims,
    claimTypeFilter,
    statusFilter,
    facilityFilter,
    departmentFilter,
    searchTerm,
  ]);

  // Filtered Facilities
  const filteredFacilities = useMemo(() => {
    return facilities.filter((f) => {
      if (searchTerm && activeTab === "facilities") {
        const q = searchTerm.toLowerCase();
        const inCode = f.facilityCode.toLowerCase().includes(q);
        const inName = f.name.toLowerCase().includes(q);
        const inLoc = f.location.toLowerCase().includes(q);
        const inType = f.type.toLowerCase().includes(q);
        return inCode || inName || inLoc || inType;
      }
      return true;
    });
  }, [facilities, searchTerm, activeTab]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Claim Number",
      "Employee Code",
      "Employee Name",
      "Department",
      "Claim Type",
      "Healthcare Facility",
      "Facility Type",
      "Incident Date",
      "Filing Date",
      "Amount Claimed (ETB)",
      "Amount Approved (ETB)",
      "Adjudication Status",
      "Description",
    ];

    const rows = claims.map((c) => [
      c.claimNumber,
      c.employeeCode,
      `"${c.employeeName.replace(/"/g, '""')}"`,
      c.department || "",
      c.claimType,
      `"${c.facilityName.replace(/"/g, '""')}"`,
      c.facilityType,
      c.incidentDate.split("T")[0],
      c.filingDate.split("T")[0],
      String(c.amountClaimed),
      c.amountApproved !== null ? String(c.amountApproved) : "",
      c.status,
      `"${c.description.replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute(
      "download",
      `AGA_OCCUPATIONAL_HEALTH_CLAIMS_${dateStr}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-red-600 text-white shadow-md shadow-red-500/20">
              <HeartPulse className="w-6 h-6" />
            </span>
            Occupational Health, Safety & Medical Subsidies (GS-SH)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Enterprise Operations • Labour Proclamation No. 1156/2019 Workplace Safety & Medical Subsidies
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/general-service/health/reports/of-002"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg hover:bg-rose-100 shadow-xs transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            Official Dossier (OF-002)
          </Link>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            Export Claims CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700/60 shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-gray-500" />
            Print Report
          </button>
          <AddFacilityModal />
          <LodgeClaimModal
            employees={employees}
            facilities={facilityOptions}
          />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Medical Claims */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Medical Claims
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
              {metrics.totalClaims}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {metrics.approvedCount} Approved • {metrics.pendingReviewCount} Pending
            </p>
          </div>
          <div className="p-3 bg-red-50 dark:bg-red-950/50 text-red-600 rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: Workplace Injuries (OSHA) */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Workplace Injuries (OSHA)
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
              {metrics.accidentCount}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Site incidents under Procl. 1156/2019
            </p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3: Settlements Approved */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Settlements Disbursed
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {(metrics.totalApprovedETB / 1000).toFixed(1)}{" "}
              <span className="text-xs font-normal text-gray-500">k ETB</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-mono">
              {metrics.totalApprovedETB.toLocaleString()} ETB paid out
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4: Healthcare Network */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Healthcare Network
            </p>
            <h3 className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
              {metrics.networkSize}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Hospitals, trauma units & insurers
            </p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <Stethoscope className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-slate-800 gap-4 pb-2">
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setActiveTab("claims")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "claims"
                  ? "bg-red-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Medical Claims & Incidents ({claims.length})
            </button>
            <button
              onClick={() => setActiveTab("facilities")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "facilities"
                  ? "bg-red-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Healthcare Network ({facilities.length})
            </button>
            <button
              onClick={() => setActiveTab("statutory")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "statutory"
                  ? "bg-red-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Labour Proclamation No. 1156/2019
            </button>
            <button
              onClick={() => setActiveTab("analytics")}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === "analytics"
                  ? "bg-red-600 text-white shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Claims & Expense Analytics
            </button>
          </div>
        </div>

        {/* Search & Filter Bar (Claims Tab) */}
        {activeTab === "claims" && (
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search claim #, employee name, code, facility, or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Claim Type Filter */}
              <select
                value={claimTypeFilter}
                onChange={(e) => setClaimTypeFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="ALL">All Claim Types</option>
                <option value="WORKPLACE_ACCIDENT">Workplace Accident</option>
                <option value="REIMBURSEMENT">Medical Reimbursement</option>
                <option value="REFERRAL">Hospital Referral</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>

              {/* Facility Filter */}
              <select
                value={facilityFilter}
                onChange={(e) => setFacilityFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="ALL">All Healthcare Facilities</option>
                {facilityNames.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              {/* View Mode Toggle */}
              <div className="flex items-center bg-gray-100 dark:bg-slate-800 p-0.5 rounded-lg border border-gray-200 dark:border-slate-700">
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-1.5 rounded-md ${
                    viewMode === "table"
                      ? "bg-white dark:bg-slate-700 text-red-600 dark:text-red-400 shadow-xs"
                      : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  title="Table View"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode("cards")}
                  className={`p-1.5 rounded-md ${
                    viewMode === "cards"
                      ? "bg-white dark:bg-slate-700 text-red-600 dark:text-red-400 shadow-xs"
                      : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  title="Cards View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: MEDICAL CLAIMS & INCIDENT ADJUDICATION LEDGER */}
      {/* ========================================================= */}
      {activeTab === "claims" && (
        <div className="space-y-6">
          {filteredClaims.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800">
              <FileText className="w-12 h-12 text-gray-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                No Medical Claims Found
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">
                No claims matched your search filters. Lodge a new medical claim using the button above.
              </p>
            </div>
          ) : viewMode === "table" ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Claim #</th>
                      <th className="py-3 px-4">Employee</th>
                      <th className="py-3 px-4">Claim Classification</th>
                      <th className="py-3 px-4">Healthcare Facility</th>
                      <th className="py-3 px-4">Incident Date</th>
                      <th className="py-3 px-4 text-right">Claimed (ETB)</th>
                      <th className="py-3 px-4 text-right">Approved (ETB)</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                    {filteredClaims.map((claim) => (
                      <tr
                        key={claim.id}
                        className="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                          {claim.claimNumber}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-semibold text-gray-900 dark:text-white block">
                            {claim.employeeName}
                          </span>
                          <span className="text-[10px] text-gray-500 font-mono">
                            {claim.employeeCode} {claim.department ? `• ${claim.department}` : ""}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              claim.claimType === "WORKPLACE_ACCIDENT"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-900"
                                : "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-900"
                            }`}
                          >
                            {claim.claimType.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-medium text-gray-800 dark:text-gray-200 block">
                            {claim.facilityName}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            {claim.facilityType}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px]">
                          {formatDeterministicDate(claim.incidentDate)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                          {claim.amountClaimed.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {claim.amountApproved !== null
                            ? `${claim.amountApproved.toLocaleString()} ETB`
                            : "—"}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              claim.status === "APPROVED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                                : claim.status === "REJECTED"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
                                : claim.status === "UNDER_REVIEW"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                            }`}
                          >
                            {claim.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <ViewMedicalClaimModal claim={claim} />
                            <AdjudicateClaimModal
                              claimId={claim.id}
                              claimNumber={claim.claimNumber}
                              employeeName={claim.employeeName}
                              claimedAmount={claim.amountClaimed}
                              currentStatus={claim.status}
                            />
                            <DeleteClaimButton
                              claimId={claim.id}
                              claimNumber={claim.claimNumber}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredClaims.map((claim) => (
                <div
                  key={claim.id}
                  className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-gray-300 dark:hover:border-slate-700 transition-all space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-mono text-xs font-bold text-gray-500">
                          {claim.claimNumber}
                        </span>
                        <h4 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                          {claim.employeeName}
                        </h4>
                        <span className="text-[11px] text-gray-500 font-mono">
                          {claim.employeeCode} {claim.department ? `• ${claim.department}` : ""}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          claim.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                            : claim.status === "REJECTED"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300"
                            : claim.status === "UNDER_REVIEW"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                        }`}
                      >
                        {claim.status.replace(/_/g, " ")}
                      </span>
                    </div>

                    <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-800 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Type:</span>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          {claim.claimType.replace(/_/g, " ")}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Facility:</span>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          {claim.facilityName}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Claimed:</span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">
                          {claim.amountClaimed.toLocaleString()} ETB
                        </span>
                      </div>
                      {claim.amountApproved !== null && (
                        <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                          <span>Approved:</span>
                          <span className="font-mono">
                            {claim.amountApproved.toLocaleString()} ETB
                          </span>
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 italic">
                      "{claim.description}"
                    </p>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs text-gray-500">
                    <span>
                      Incident: {formatDeterministicDate(claim.incidentDate)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <ViewMedicalClaimModal claim={claim} />
                      <AdjudicateClaimModal
                        claimId={claim.id}
                        claimNumber={claim.claimNumber}
                        employeeName={claim.employeeName}
                        claimedAmount={claim.amountClaimed}
                        currentStatus={claim.status}
                      />
                      <DeleteClaimButton
                        claimId={claim.id}
                        claimNumber={claim.claimNumber}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: ACCREDITED HEALTHCARE NETWORK */}
      {/* ========================================================= */}
      {activeTab === "facilities" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredFacilities.map((facility) => (
              <div
                key={facility.id}
                className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-gray-300 dark:hover:border-slate-700 transition-all space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                        {facility.facilityCode}
                      </span>
                      <h4 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                        {facility.name}
                      </h4>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                      {facility.type}
                    </span>
                  </div>

                  <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-red-500" />
                      <span>{facility.location}</span>
                    </div>
                    {facility.contactNumber && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="font-mono">{facility.contactNumber}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-gray-500">
                    Claims Handled: <strong>{facility.claimsCount}</strong>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Accredited
                    </span>
                    <DeleteFacilityButton
                      facilityId={facility.id}
                      name={facility.name}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: STATUTORY SAFETY & LABOUR PROCLAMATION NO. 1156/2019 */}
      {/* ========================================================= */}
      {activeTab === "statutory" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-red-50 dark:bg-red-950/60 rounded-xl text-red-600 dark:text-red-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Labour Proclamation No. 1156/2019 Occupational Health & Safety (OHS) Matrix
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Statutory obligations for construction site safety, employment injury compensation, and disability benefits
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-600 dark:text-gray-400">
              <div className="space-y-2 border-l-2 border-red-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  Article 95: Employer's Safety Obligations
                </h4>
                <p>
                  The Main Contractor is legally mandated to provide safe working conditions, certified Personal Protective Equipment (hard hats, steel-toe boots, fall arrest harnesses), and conduct periodic safety inductions for heavy equipment operators.
                </p>
                <p className="text-gray-500">
                  First aid stations equipped with trauma dressings must be manned on every active construction site exceeding 20 workers.
                </p>
              </div>

              <div className="space-y-2 border-l-2 border-amber-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  Article 100: Employment Injury Compensation
                </h4>
                <p>
                  Any injury sustained by an employee while carrying out assigned duties or traveling on company-provided transport is classified as an Employment Injury.
                </p>
                <p className="text-gray-500">
                  Full medical coverage (doctor fees, surgical procedures, prescription drugs, prosthetic appliances) must be settled by the Employer without employee co-pay.
                </p>
              </div>

              <div className="space-y-2 border-l-2 border-emerald-500 pl-4">
                <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
                  Article 107 & 109: Disability Assessment
                </h4>
                <p>
                  Disability assessments must be performed by an authorized Medical Board. Permanent partial or total disability entitles the employee to lump-sum statutory compensation and sick leave with full pay for the first 30 days.
                </p>
                <p className="text-gray-500">
                  All severe site incidents must be reported to the Ministry of Labour and Skills within 30 days.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: CLAIMS & EXPENSE ANALYTICS */}
      {/* ========================================================= */}
      {activeTab === "analytics" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4">
              Claims Breakdown by Classification
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/60 space-y-1">
                <span className="font-bold text-amber-950 dark:text-amber-200 block">
                  Workplace Accidents
                </span>
                <span className="text-xl font-bold font-mono text-amber-700 dark:text-amber-400">
                  {claims.filter((c) => c.claimType === "WORKPLACE_ACCIDENT").length} claims
                </span>
                <p className="text-gray-500">Direct site incident treatments</p>
              </div>

              <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/60 space-y-1">
                <span className="font-bold text-blue-950 dark:text-blue-200 block">
                  Medical Reimbursements
                </span>
                <span className="text-xl font-bold font-mono text-blue-700 dark:text-blue-400">
                  {claims.filter((c) => c.claimType === "REIMBURSEMENT").length} claims
                </span>
                <p className="text-gray-500">Out-of-pocket pharmacy & consultations</p>
              </div>

              <div className="p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-900/60 space-y-1">
                <span className="font-bold text-purple-950 dark:text-purple-200 block">
                  Hospital Referrals
                </span>
                <span className="text-xl font-bold font-mono text-purple-700 dark:text-purple-400">
                  {claims.filter((c) => c.claimType === "REFERRAL").length} claims
                </span>
                <p className="text-gray-500">Specialized diagnostics & surgeries</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
