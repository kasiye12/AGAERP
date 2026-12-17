"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Award,
  ShieldCheck,
  Scale,
  Calendar,
  AlertTriangle,
  User,
  Building,
  CheckCircle2,
  DollarSign,
  FileText,
  Search,
  Filter,
  Check,
  Printer,
  ChevronRight,
  Clock,
  Briefcase,
  TrendingDown,
  Layers,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  STATUTORY_TERMINATION_TYPES,
  CLEARANCE_DEPARTMENTS,
} from "@/lib/statutoryClearance";
import {
  ClearanceCertificateModal,
  ClearanceCertificateData,
} from "@/components/common/ClearanceCertificateModal";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  InitiateClearanceModal,
  DepartmentChecklistModal,
  DisbursePaymentButton,
  ViewClearanceRecordModal,
  EditClearanceRecordModal,
  DeleteClearanceButton,
} from "./ClearanceModals";

interface ClearanceRecordItem {
  id: string;
  clearanceNo: string;
  employeeId: string;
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
    basicSalary: any;
  };
  projectId?: string | null;
  project?: {
    id: string;
    code: string;
    name: string;
  } | null;
  terminationDate: Date | string;
  terminationDateEth?: string | null;
  terminationType: string;
  reasonDescription?: string | null;
  hireDateSnapshot: Date | string;
  tenureYears: any;
  tenureMonths: number;
  dailyWage: any;
  severanceDays: any;
  severancePay: any;
  unusedLeaveDays: any;
  unusedLeavePayout: any;
  noticePay: any;
  grossTerminalBenefit: any;
  deductions: any;
  netTerminalPay: any;
  siteToolsCleared: boolean;
  siteToolsOfficer?: string | null;
  storeInventoryCleared: boolean;
  storeKeeperOfficer?: string | null;
  fleetTransportCleared: boolean;
  fleetOfficer?: string | null;
  financeSettled: boolean;
  financeOfficer?: string | null;
  itAccessRevoked: boolean;
  itOfficer?: string | null;
  securityPassReturned: boolean;
  securityOfficer?: string | null;
  jobSummary?: string | null;
  conductGrade?: string;
  certificateNotes?: string | null;
  status: string;
  disbursedAt?: Date | string | null;
  approvedBy?: string | null;
  createdAt: Date | string;
}

interface ClearanceClientViewProps {
  records: ClearanceRecordItem[];
  employees: Array<{
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    department: string;
    position: string;
    basicSalary: number;
    hireDate: string;
    outstandingLoanBalance?: number;
    activeLoansCount?: number;
    activeLoanNumbers?: string[];
    accruedLeaveDays?: number;
  }>;
  projects: Array<{
    id: string;
    code: string;
    name: string;
  }>;
  companySetting?: any;
}

export function ClearanceClientView({
  records,
  employees,
  projects,
  companySetting,
}: ClearanceClientViewProps) {
  const [activeTab, setActiveTab] = useState<"register" | "ledger" | "matrix" | "legal">("register");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [selectedRecord, setSelectedRecord] = useState<ClearanceCertificateData | null>(null);

  // Compute 4 Executive KPIs
  const totalExits = records.length;
  const fullyCleared = records.filter(
    (r) =>
      r.siteToolsCleared &&
      r.storeInventoryCleared &&
      r.fleetTransportCleared &&
      r.financeSettled &&
      r.itAccessRevoked &&
      r.securityPassReturned
  ).length;
  const totalTerminalBenefits = records.reduce(
    (sum, r) => sum + Number(r.netTerminalPay || 0),
    0
  );
  const disbursedCount = records.filter(
    (r) => r.status === "TERMINAL_PAY_DISBURSED" || r.status === "CERTIFICATE_ISSUED"
  ).length;

  // Filtered records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchesSearch =
        searchQuery === "" ||
        r.clearanceNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.employee.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.employee.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.employee.employeeCode.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === "ALL" || r.status === statusFilter;
      const matchesType = typeFilter === "ALL" || r.terminationType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [records, searchQuery, statusFilter, typeFilter]);

  const openCertificateModal = (record: ClearanceRecordItem) => {
    setSelectedRecord({
      id: record.id,
      clearanceNo: record.clearanceNo,
      employeeId: record.employeeId,
      employeeCode: record.employee.employeeCode,
      employeeName: `${record.employee.firstName} ${record.employee.lastName}`,
      employeeNameAmharic: record.employee.nameAmharic,
      department: record.employee.department,
      departmentAmharic: record.employee.departmentAmharic,
      position: record.employee.position,
      positionAmharic: record.employee.positionAmharic,
      basicSalary: Number(record.employee.basicSalary),
      projectName: record.project?.name,
      hireDate: String(record.hireDateSnapshot),
      terminationDate: String(record.terminationDate),
      terminationDateEth: record.terminationDateEth,
      terminationType: record.terminationType,
      reasonDescription: record.reasonDescription,
      tenureYears: Number(record.tenureYears),
      tenureMonths: record.tenureMonths,
      dailyWage: Number(record.dailyWage),
      severanceDays: Number(record.severanceDays),
      severancePay: Number(record.severancePay),
      unusedLeaveDays: Number(record.unusedLeaveDays),
      unusedLeavePayout: Number(record.unusedLeavePayout),
      noticePay: Number(record.noticePay),
      grossTerminalBenefit: Number(record.grossTerminalBenefit),
      deductions: Number(record.deductions),
      netTerminalPay: Number(record.netTerminalPay),
      siteToolsCleared: record.siteToolsCleared,
      siteToolsOfficer: record.siteToolsOfficer,
      storeInventoryCleared: record.storeInventoryCleared,
      storeKeeperOfficer: record.storeKeeperOfficer,
      fleetTransportCleared: record.fleetTransportCleared,
      fleetOfficer: record.fleetOfficer,
      financeSettled: record.financeSettled,
      financeOfficer: record.financeOfficer,
      itAccessRevoked: record.itAccessRevoked,
      itOfficer: record.itOfficer,
      securityPassReturned: record.securityPassReturned,
      securityOfficer: record.securityOfficer,
      jobSummary: record.jobSummary,
      conductGrade: record.conductGrade,
      certificateNotes: record.certificateNotes,
      status: record.status,
      disbursedAt: record.disbursedAt ? String(record.disbursedAt) : null,
      approvedBy: record.approvedBy,
      createdAt: String(record.createdAt),
    });
  };

  return (
    <div className="space-y-6">
      
      {/* HERO SECTION */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-400 rounded-lg">
              <Award className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Statutory Severance Pay &amp; Service Clearance Engine
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-mono">
              Model TC-01 / ሞዴል ቲሲ 01
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl font-serif">
            Official terminal compensation, 6-department property handover, and Article 45 Certificate of Service under Ethiopian Labour Proclamation No. 1156/2019.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/hr/clearance/reports/of-019"
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 shadow-xs flex items-center gap-1.5 transition-all"
            title="Form OF/AGA/HR/019 • Employee Clearance & Terminal Settlement Dossier"
          >
            <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>OF-019 Dossier</span>
          </Link>
          <InitiateClearanceModal employees={employees} projects={projects} />
        </div>
      </div>

      {/* 4 EXECUTIVE CLEARANCE KPIS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Exit Cases</span>
            <FileText className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{totalExits}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-serif">የተመዘገቡ የስንብት ፋይሎች</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-blue-600 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider">Departmentally Cleared</span>
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-blue-600">{fullyCleared}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-serif">6ቱን ክፍሎች ያጠናቀቁ</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider">Terminal Benefits Pool</span>
            <DollarSign className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-emerald-600 font-mono">
            {totalTerminalBenefits.toLocaleString()} <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-serif">የስንብትና የዕረፍት ክፍያ</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-purple-600 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider">Benefits Disbursed</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-purple-600">{disbursedCount}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-serif">የተከፈሉና ሰርተፊኬት የተሰጣቸው</div>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-6 text-xs font-semibold">
          <button
            onClick={() => setActiveTab("register")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "register"
                ? "border-blue-700 text-blue-700 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Clearance Master Register ({filteredRecords.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("ledger")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "ledger"
                ? "border-blue-700 text-blue-700 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Statutory Severance &amp; Benefits Ledger</span>
          </button>

          <button
            onClick={() => setActiveTab("matrix")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "matrix"
                ? "border-blue-700 text-blue-700 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>6-Department Property Handover Matrix</span>
          </button>

          <button
            onClick={() => setActiveTab("legal")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "legal"
                ? "border-blue-700 text-blue-700 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Labour Proclamation No. 1156/2019 Code</span>
          </button>
        </nav>
      </div>

      {/* TAB 1: MASTER REGISTER */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* SEARCH & FILTERS BAR */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search certificate no, employee, badge..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="w-56">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={typeFilter}
                  onChange={(val) => setTypeFilter(val || "ALL")}
                  placeholder="All Exit Categories"
                  searchPlaceholder="Search exit category..."
                  options={[
                    { value: "ALL", label: "All Exit Categories" },
                    ...Object.entries(STATUTORY_TERMINATION_TYPES).map(([key, def]) => ({
                      value: key,
                      label: def.nameEn,
                    })),
                  ]}
                />
              </div>

              <div className="w-48">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val || "ALL")}
                  placeholder="All Case Statuses"
                  searchPlaceholder="Search status..."
                  options={[
                    { value: "ALL", label: "All Case Statuses" },
                    { value: "CLEARANCE_IN_PROGRESS", label: "In Progress" },
                    { value: "DEPARTMENTALLY_CLEARED", label: "Departmentally Cleared" },
                    { value: "TERMINAL_PAY_DISBURSED", label: "Paid / Disbursed" },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* TABLE */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 py-3">Order Ref</th>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Exit Category</th>
                    <th className="px-4 py-3">Tenure</th>
                    <th className="px-4 py-3">Net Terminal Pay</th>
                    <th className="px-4 py-3">6-Dept Clearance</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-slate-500">
                        No clearance records match the selected search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => {
                      const termDef = STATUTORY_TERMINATION_TYPES[rec.terminationType];
                      const deptsCount = [
                        rec.siteToolsCleared,
                        rec.storeInventoryCleared,
                        rec.fleetTransportCleared,
                        rec.financeSettled,
                        rec.itAccessRevoked,
                        rec.securityPassReturned,
                      ].filter(Boolean).length;

                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">
                            {rec.clearanceNo}
                            <span className="block text-[10px] text-slate-400 font-normal">
                              {formatDeterministicDate(rec.terminationDate)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-bold text-slate-900 dark:text-white block">
                              {rec.employee.firstName} {rec.employee.lastName}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              {rec.employee.employeeCode} • {rec.employee.department}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${termDef?.badgeClass || "bg-slate-100"}`}>
                              {termDef?.nameEn || rec.terminationType}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-bold text-slate-900 dark:text-white block">
                              {Number(rec.tenureYears)} yrs, {rec.tenureMonths} mos
                            </span>
                            <span className="text-[10px] text-slate-500 block">
                              Hired: {formatDeterministicDate(rec.hireDateSnapshot)}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {Number(rec.netTerminalPay).toLocaleString()} ETB
                            <span className="text-[10px] text-slate-400 block font-normal">
                              Severance: {Number(rec.severancePay).toLocaleString()} ETB
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  deptsCount === 6
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                    : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                }`}
                              >
                                {deptsCount} / 6 Cleared
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                rec.status === "TERMINAL_PAY_DISBURSED"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : rec.status === "DEPARTMENTALLY_CLEARED"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              }`}
                            >
                              {rec.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <ViewClearanceRecordModal
                                clearance={rec}
                                onPrintClick={() => openCertificateModal(rec)}
                              />
                              {rec.status !== "TERMINAL_PAY_DISBURSED" && (
                                <EditClearanceRecordModal clearance={rec} />
                              )}
                              <button
                                onClick={() => openCertificateModal(rec)}
                                className="px-2.5 py-1 text-xs font-semibold bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/80 text-blue-700 dark:text-blue-300 rounded border border-blue-200 dark:border-blue-800 flex items-center gap-1 cursor-pointer"
                                title="Print / Export Model TC-01 Certificate of Service"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Model TC-01</span>
                              </button>
                              <DepartmentChecklistModal
                                clearance={{
                                  id: rec.id,
                                  clearanceNo: rec.clearanceNo,
                                  employeeName: `${rec.employee.firstName} ${rec.employee.lastName}`,
                                  siteToolsCleared: rec.siteToolsCleared,
                                  siteToolsOfficer: rec.siteToolsOfficer,
                                  storeInventoryCleared: rec.storeInventoryCleared,
                                  storeKeeperOfficer: rec.storeKeeperOfficer,
                                  fleetTransportCleared: rec.fleetTransportCleared,
                                  fleetOfficer: rec.fleetOfficer,
                                  financeSettled: rec.financeSettled,
                                  financeOfficer: rec.financeOfficer,
                                  itAccessRevoked: rec.itAccessRevoked,
                                  itOfficer: rec.itOfficer,
                                  securityPassReturned: rec.securityPassReturned,
                                  securityOfficer: rec.securityOfficer,
                                }}
                              />
                              {rec.status !== "TERMINAL_PAY_DISBURSED" && (
                                <DisbursePaymentButton
                                  clearanceId={rec.id}
                                  clearanceNo={rec.clearanceNo}
                                  amount={Number(rec.netTerminalPay)}
                                />
                              )}
                              <DeleteClearanceButton
                                clearanceId={rec.id}
                                clearanceNo={rec.clearanceNo}
                                employeeName={`${rec.employee.firstName} ${rec.employee.lastName}`}
                                terminationType={rec.terminationType}
                                netTerminalPay={Number(rec.netTerminalPay)}
                              />
                            </div>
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

      {/* TAB 2: SEVERANCE & BENEFITS LEDGER */}
      {activeTab === "ledger" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Scale className="w-4 h-4 text-blue-600" />
              <span>Articles 40 &amp; 80 Statutory Terminal Entitlement Ledger</span>
            </h3>
            <span className="text-xs text-slate-500 font-mono">
              Divisor: 26 Working Days / Month
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Daily Wage</th>
                  <th className="px-4 py-3">Severance Days</th>
                  <th className="px-4 py-3">Severance Pay (Art. 40)</th>
                  <th className="px-4 py-3">Leave Payout (Art. 80)</th>
                  <th className="px-4 py-3">Notice Pay</th>
                  <th className="px-4 py-3">Deductions</th>
                  <th className="px-4 py-3 font-bold text-emerald-700">Net Payable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 font-sans font-bold text-slate-900 dark:text-white">
                      {r.employee.firstName} {r.employee.lastName}
                      <span className="block text-[10px] text-slate-400 font-mono font-normal">
                        {r.clearanceNo}
                      </span>
                    </td>
                    <td className="px-4 py-3">{Number(r.dailyWage).toFixed(2)} ETB</td>
                    <td className="px-4 py-3">{Number(r.severanceDays)} Days</td>
                    <td className="px-4 py-3 font-bold text-blue-700 dark:text-blue-400">
                      {Number(r.severancePay).toLocaleString()} ETB
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {Number(r.unusedLeavePayout).toLocaleString()} ETB ({Number(r.unusedLeaveDays)}d)
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {Number(r.noticePay).toLocaleString()} ETB
                    </td>
                    <td className="px-4 py-3 text-red-600">
                      -{Number(r.deductions).toLocaleString()} ETB
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                      {Number(r.netTerminalPay).toLocaleString()} ETB
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: 6-DEPARTMENT PROPERTY HANDOVER MATRIX */}
      {activeTab === "matrix" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CLEARANCE_DEPARTMENTS.map((dept) => {
            const clearedCount = records.filter((r) => (r as any)[dept.clearedField]).length;
            return (
              <div
                key={dept.key}
                className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 font-mono">
                    {dept.code}
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {clearedCount} / {records.length} Cleared
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {dept.nameEn}
                  </h3>
                  <h4 className="text-xs font-bold text-blue-900 dark:text-blue-400 font-serif mb-1">
                    {dept.nameAm}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">{dept.descriptionEn}</p>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                  <div className="flex justify-between items-center">
                    <span>Handover Compliance:</span>
                    <span className="font-bold">
                      {records.length > 0
                        ? `${Math.round((clearedCount / records.length) * 100)}%`
                        : "0%"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: LEGAL CODE */}
      {activeTab === "legal" && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 text-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <Award className="w-5 h-5 text-blue-700" />
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                Ethiopian Labour Proclamation No. 1156/2019 – Severance Pay &amp; Service Certification
              </h2>
              <p className="text-slate-500 font-serif text-[11px]">
                የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ የሠራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011
              </p>
            </div>
          </div>

          <div className="space-y-4 leading-relaxed text-slate-700 dark:text-slate-300">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                Article 40: Severance Pay Calculation Formula (የሥራ ስንብት ክፍያ መጠንና ቀመር)
              </h3>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>First Year of Service:</strong> 30 times the average daily wage (30 × Daily Wage).</li>
                <li><strong>Service Under 1 Year:</strong> Proportional to the exact length of service worked (30 × Fractional Years).</li>
                <li><strong>Subsequent Years Beyond 1st:</strong> One-third of the first year (10 times daily wage) for each additional completed year.</li>
                <li><strong>Ceiling / Statutory Cap (Art. 40(2)):</strong> Total severance pay shall NOT exceed 12 months&apos; wages (12 × Basic Monthly Salary).</li>
                <li><strong>Bankruptcy Exception (Art. 40(3)):</strong> In enterprise closure/bankruptcy, maximum severance is strictly capped at 60 days&apos; wages.</li>
              </ul>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                Article 45: Statutory Certificate of Service (የሥራ ልምድ ምስክር ወረቀት)
              </h3>
              <p>
                An employer shall, upon termination of a contract of employment, furnish the worker free of charge with a Certificate of Service. It must clearly state:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>The specific nature and title of work performed;</li>
                <li>The length of service (from hire date to termination date);</li>
                <li>The regular wage paid to the worker.</li>
              </ul>
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-300 dark:border-blue-800 rounded font-semibold text-blue-950 dark:text-blue-200 mt-2">
                Mandatory Statutory Safeguard (Article 45(2)): &ldquo;The Certificate of Service shall NOT contain anything to the prejudice or disadvantage of the worker.&rdquo;
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CERTIFICATE MODAL MOUNT */}
      <ClearanceCertificateModal
        data={selectedRecord}
        isOpen={!!selectedRecord}
        onClose={() => setSelectedRecord(null)}
        companySetting={companySetting}
      />

    </div>
  );
}
