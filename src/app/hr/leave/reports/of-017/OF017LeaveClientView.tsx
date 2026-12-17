"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Calendar,
  CalendarCheck,
  Scale,
  HeartPulse,
  Baby,
  Search,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  Printer,
  X,
  Palmtree,
  DollarSign,
  Users,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF017LeaveExcelXml,
  downloadStyledExcelFile,
} from "@/lib/styledExcelExport";
import { SearchableSelect } from "@/components/common/SearchableSelect";

export interface SerializedLeaveDossier {
  id: string;
  certificateNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  position: string;
  leaveType: string;
  statutoryArticle: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  status: string;
  appliedAt: string;
  reason: string;
  medicalCertNo?: string | null;
  hospitalName?: string | null;
  isSuspended: boolean;
  suspensionRemarks?: string | null;
  remainingBalance: number;
}

export interface SerializedLeaveBalanceDossier {
  id: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  position: string;
  hireDate: string;
  basicSalary: number;
  tenureYears: number;
  statutoryEntitlement: number;
  annualLeaveDaysTaken: number;
  sickLeaveDaysTaken: number;
  maternityDaysTaken: number;
  remainingBalance: number;
  accruedLiabilityEtb: number;
}

interface OF017LeaveClientViewProps {
  leaves: SerializedLeaveDossier[];
  balances: SerializedLeaveBalanceDossier[];
}

export function OF017LeaveClientView({
  leaves,
  balances,
}: OF017LeaveClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "applications" | "balances" | "medical" | "governance"
  >("applications");
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [inspectLeave, setInspectLeave] = useState<SerializedLeaveDossier | null>(
    null
  );

  const filteredLeaves = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return leaves.filter((l) => {
      if (typeFilter !== "ALL" && l.leaveType !== typeFilter) return false;
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      if (
        q &&
        !l.certificateNo.toLowerCase().includes(q) &&
        !l.employeeName.toLowerCase().includes(q) &&
        !l.employeeCode.toLowerCase().includes(q) &&
        !l.department.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [leaves, typeFilter, statusFilter, searchTerm]);

  const filteredBalances = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return balances.filter((b) => {
      if (
        q &&
        !b.employeeName.toLowerCase().includes(q) &&
        !b.employeeCode.toLowerCase().includes(q) &&
        !b.department.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [balances, searchTerm]);

  const medicalMaternityLeaves = useMemo(
    () =>
      filteredLeaves.filter(
        (l) =>
          l.leaveType === "SICK" ||
          l.leaveType === "MATERNITY" ||
          l.isSuspended
      ),
    [filteredLeaves]
  );

  const kpis = useMemo(() => {
    const approvedDaysCount = filteredLeaves
      .filter((l) => l.status === "APPROVED")
      .reduce((sum, l) => sum + l.durationDays, 0);
    const pendingCount = filteredLeaves.filter((l) => l.status === "PENDING").length;
    const totalRemainingDays = filteredBalances.reduce(
      (sum, b) => sum + b.remainingBalance,
      0
    );
    const totalLiabilityEtb = filteredBalances.reduce(
      (sum, b) => sum + b.accruedLiabilityEtb,
      0
    );
    return {
      totalApplications: filteredLeaves.length,
      approvedDaysCount,
      pendingCount,
      medicalCount: medicalMaternityLeaves.length,
      totalRemainingDays,
      totalLiabilityEtb,
    };
  }, [filteredLeaves, filteredBalances, medicalMaternityLeaves]);

  const handleExportExcel = () => {
    const xml = buildOF017LeaveExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "HR & Personnel Directorate",
        totalApplications: kpis.totalApplications,
        approvedDaysCount: kpis.approvedDaysCount,
        pendingCount: kpis.pendingCount,
        totalRemainingDays: kpis.totalRemainingDays,
        totalLiabilityEtb: kpis.totalLiabilityEtb,
        items: filteredLeaves.map((l) => ({
          certificateNo: l.certificateNo,
          employeeCode: l.employeeCode,
          employeeName: l.employeeName,
          department: l.department,
          leaveType: l.leaveType,
          statutoryArticle: l.statutoryArticle,
          startDate: l.startDate,
          endDate: l.endDate,
          durationDays: l.durationDays,
          status: l.status,
          isSuspended: l.isSuspended,
        })),
        balances: filteredBalances.map((b) => ({
          employeeCode: b.employeeCode,
          employeeName: b.employeeName,
          department: b.department,
          tenureYears: b.tenureYears,
          statutoryEntitlement: b.statutoryEntitlement,
          annualLeaveDaysTaken: b.annualLeaveDaysTaken,
          sickLeaveDaysTaken: b.sickLeaveDaysTaken,
          remainingBalance: b.remainingBalance,
          accruedLiabilityEtb: b.accruedLiabilityEtb,
        })),
      },
      {
        companyNameAm: settings.companyNameAm,
        companyNameEn: settings.companyNameEn,
      }
    );

    const dateTag = new Date().toISOString().split("T")[0].replace(/-/g, "");
    downloadStyledExcelFile(xml, `OF_AGA_HR_017_Statutory_Leave_${dateTag}.xls`);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 pb-16">
      {/* Executive Banner */}
      <div className="bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 text-white rounded-2xl border border-slate-800 p-6 shadow-lg print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <CompanyLogo size={52} showRing className="shrink-0 bg-white/10" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href="/hr/leave"
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Leave Hub
                </Link>
                <Link
                  href="/hr/leave/roster"
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 hover:text-white bg-emerald-900/50 px-2.5 py-1 rounded-lg border border-emerald-700/60 transition"
                >
                  <Palmtree className="w-3.5 h-3.5" />
                  Annual Roster (AL-01)
                </Link>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-mono">
                  FORM OF/AGA/HR/017 &bull; MODEL LV-01
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-2">
                Statutory Leave Entitlements &amp; Utilization Dossier
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                የሠራተኞች የፈቃድ መጠየቂያ እና ሕጋዊ የፈቃድ ቀሪ ሂሳብ መዝገብ &bull; Ethiopian Labour Proclamation No. 1156/2019 (Art. 76–88)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Styled Excel (OF-017)
            </button>
            <PrintButton label="Print Official Dossier" />
          </div>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-600 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Leave Applications</span>
            <CalendarCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {kpis.totalApplications}{" "}
            <span className="text-xs font-medium text-slate-500">Requests</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Approved: <strong>{kpis.approvedDaysCount} Days</strong></span>
            <span className="text-amber-600 font-bold">{kpis.pendingCount} Pending</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-600 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Active Leave Balances</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400">
            {kpis.totalRemainingDays.toLocaleString()}{" "}
            <span className="text-xs font-medium text-slate-500">Remaining Days</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Tracked Staff: <strong>{filteredBalances.length}</strong></span>
            <span>Art. 77 Quotas</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-rose-500 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Sick, Maternity &amp; Susp.</span>
            <HeartPulse className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600 dark:text-rose-400">
            {kpis.medicalCount}{" "}
            <span className="text-xs font-medium text-slate-500">Statutory Cases</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Art. 84 / 85–86 / 88</span>
            <span className="font-mono">Procl. 1156</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Art. 80 Leave Liability</span>
            <DollarSign className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
            {kpis.totalLiabilityEtb.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-medium text-slate-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Accrued Cash Equivalent</span>
            <span>IFRS IAS 19</span>
          </div>
        </div>
      </div>

      {/* Main Desk Container */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "applications", label: `Leave Applications (${filteredLeaves.length})` },
                { id: "balances", label: `Art. 77 Entitlements & Liability (${filteredBalances.length})` },
                { id: "medical", label: `Medical, Maternity & Suspensions (${medicalMaternityLeaves.length})` },
                { id: "governance", label: "5-Tier Governance" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === t.id
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search cert, employee, dept..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs w-52"
              />
            </div>

            {activeTab === "applications" && (
              <>
                <div className="min-w-[165px]">
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    allowCustom={false}
                    searchPlaceholder="Search leave type..."
                    value={typeFilter}
                    onChange={setTypeFilter}
                    options={[
                      { value: "ALL", label: "All Leave Types" },
                      { value: "ANNUAL", label: "Annual Leave" },
                      { value: "SICK", label: "Sick Leave" },
                      { value: "MATERNITY", label: "Maternity Leave" },
                      { value: "PATERNITY", label: "Paternity Leave" },
                      { value: "UNPAID", label: "Unpaid / Special" },
                    ]}
                  />
                </div>
                <div className="min-w-[150px]">
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    allowCustom={false}
                    searchPlaceholder="Search status..."
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={[
                      { value: "ALL", label: "All Statuses" },
                      { value: "APPROVED", label: "APPROVED" },
                      { value: "PENDING", label: "PENDING" },
                      { value: "REJECTED", label: "REJECTED" },
                    ]}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Desk 1: Leave Applications */}
        {activeTab === "applications" && (
          <div className="overflow-x-auto p-4">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Cert No.</th>
                  <th className="py-3 px-4">Employee &amp; Dept</th>
                  <th className="py-3 px-4">Leave Type &amp; Article</th>
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4 text-center">Days</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right print:hidden">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLeaves.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 italic">
                      No matching leave applications found.
                    </td>
                  </tr>
                ) : (
                  filteredLeaves.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        {l.certificateNo}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {l.employeeName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {l.employeeCode} &bull; {l.department}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {l.leaveType}
                        </span>
                        <span className="ml-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          {l.statutoryArticle}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                        {formatDeterministicDate(l.startDate)} → {formatDeterministicDate(l.endDate)}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-900 dark:text-white">
                        {l.durationDays}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            l.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800"
                              : l.status === "PENDING"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right print:hidden">
                        <button
                          onClick={() => setInspectLeave(l)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold hover:bg-emerald-100 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> OF-017
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Desk 2: Art. 77 Entitlements & Art. 80 Liability */}
        {activeTab === "balances" && (
          <div className="overflow-x-auto p-4">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Emp Code</th>
                  <th className="py-3 px-4">Employee &amp; Dept</th>
                  <th className="py-3 px-4 text-center">Tenure</th>
                  <th className="py-3 px-4 text-center">Statutory Days</th>
                  <th className="py-3 px-4 text-center">Annual Taken</th>
                  <th className="py-3 px-4 text-center">Sick Days</th>
                  <th className="py-3 px-4 text-center">Remaining</th>
                  <th className="py-3 px-4 text-right">Art. 80 Liability (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBalances.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                      {b.employeeCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {b.employeeName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {b.department} &bull; {b.position}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-600 dark:text-slate-300">
                      {b.tenureYears.toFixed(1)} yrs
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-blue-600">
                      {b.statutoryEntitlement}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-700 dark:text-slate-300">
                      {b.annualLeaveDaysTaken}
                    </td>
                    <td className="py-3 px-4 text-center text-rose-600">
                      {b.sickLeaveDaysTaken}
                    </td>
                    <td className="py-3 px-4 text-center font-black text-emerald-600">
                      {b.remainingBalance} Days
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {b.accruedLiabilityEtb.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Desk 3: Medical / Maternity / Suspension Cases */}
        {activeTab === "medical" && (
          <div className="overflow-x-auto p-4">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Cert No.</th>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Category / Article</th>
                  <th className="py-3 px-4">Hospital / Medical Ref</th>
                  <th className="py-3 px-4 text-center">Duration</th>
                  <th className="py-3 px-4 text-center">Hospital Susp.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {medicalMaternityLeaves.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400 italic">
                      No medical, maternity, or Art. 84 hospital suspension records found.
                    </td>
                  </tr>
                ) : (
                  medicalMaternityLeaves.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 px-4 font-mono font-bold">{m.certificateNo}</td>
                      <td className="py-3 px-4 font-bold">{m.employeeName}</td>
                      <td className="py-3 px-4">
                        {m.leaveType} ({m.statutoryArticle})
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {m.hospitalName || "Registered Medical Board"}{" "}
                        {m.medicalCertNo ? `• #${m.medicalCertNo}` : ""}
                      </td>
                      <td className="py-3 px-4 text-center font-bold">{m.durationDays} Days</td>
                      <td className="py-3 px-4 text-center">
                        {m.isSuspended ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            Art. 84 SUSPENDED
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Desk 4: 5-Tier Governance */}
        {activeTab === "governance" && (
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
              <Scale className="w-5 h-5 text-emerald-600" />
              <span>5-Tier Statutory Leave Verification &amp; Authorization Matrix (OF/AGA/HR/017)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
              {[
                {
                  tier: "L1 Intake & Balance Check",
                  role: "HR Leave Officer",
                  am: "የሰው ኃይል ባለሙያ",
                  scope: "Proclamation 1156 Art. 77 quota & overlapping roster verification",
                },
                {
                  tier: "L2 Operational Release",
                  role: "Department / Site PM",
                  am: "የክፍል / ሳይት ኃላፊ",
                  scope: "Site workload handover & substitute coverage clearance",
                },
                {
                  tier: "L3 HR Policy Verification",
                  role: "HR Director",
                  am: "የሰው ኃይል መምሪያ ኃላፊ",
                  scope: "Medical board & maternity (Art. 88) statutory certification",
                },
                {
                  tier: "L4 Payroll & Accrual",
                  role: "Payroll & Finance",
                  am: "የደመወዝና ፋይናንስ ክፍል",
                  scope: "Sick leave 3-tier pay & Art. 80 leave balance valuation",
                },
                {
                  tier: "L5 Executive Approval",
                  role: "Managing Director / CEO",
                  am: "ዋና ሥራ አስኪያጅ",
                  scope: "Executive leave & extended special leave sign-off",
                },
              ].map((g) => (
                <div
                  key={g.tier}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5"
                >
                  <div className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    {g.tier}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white">{g.role}</div>
                  <div className="text-[11px] text-slate-500">{g.am}</div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 pt-1">{g.scope}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Print / Inspection Leave Certificate Modal */}
      {inspectLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl space-y-5 my-8">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div className="flex items-center gap-3">
                <CompanyLogo size={48} />
                <div>
                  <div className="text-sm font-black uppercase tracking-wide">
                    {settings.companyNameEn}
                  </div>
                  <div className="text-xs font-bold text-slate-600">
                    {settings.companyNameAm}
                  </div>
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="font-black text-emerald-900">FORM: OF/AGA/HR/017</div>
                <div className="font-mono text-slate-500">MODEL LV-01</div>
              </div>
            </div>

            <div className="text-center">
              <h2 className="text-base font-black uppercase tracking-wider text-slate-900">
                Official Statutory Leave Authorization Certificate
              </h2>
              <p className="text-xs text-slate-600">
                Certificate: {inspectLeave.certificateNo} &bull; Labour Proclamation No. 1156/2019 ({inspectLeave.statutoryArticle})
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs border border-slate-300 rounded-xl p-4 bg-slate-50">
              <div>
                <span className="text-slate-500 block">Employee Name &amp; ID:</span>
                <strong>
                  {inspectLeave.employeeName} ({inspectLeave.employeeCode})
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Department &amp; Position:</span>
                <strong>
                  {inspectLeave.department} &bull; {inspectLeave.position}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Leave Classification:</span>
                <strong>
                  {inspectLeave.leaveType} ({inspectLeave.statutoryArticle})
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Authorized Duration:</span>
                <strong className="font-mono">
                  {formatDeterministicDate(inspectLeave.startDate)} →{" "}
                  {formatDeterministicDate(inspectLeave.endDate)} ({inspectLeave.durationDays} Days)
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Post-Leave Remaining Annual Balance:</span>
                <strong className="text-emerald-700 font-bold">
                  {inspectLeave.remainingBalance} Days
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Approval Status:</span>
                <strong>{inspectLeave.status}</strong>
              </div>
              <div className="col-span-2 pt-2 border-t border-slate-200">
                <span className="text-slate-500 block mb-1">Justification / Remarks:</span>
                <p className="text-slate-800">{inspectLeave.reason}</p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 pt-4 text-[10px]">
              {[
                "1. Prepared By\n(HR Leave Officer)",
                "2. Endorsed By\n(Dept / Site PM)",
                "3. Verified By\n(HR Director)",
                "4. Reviewed By\n(Payroll / Finance)",
                "5. Authorized By\n(General Manager)",
              ].map((sig) => (
                <div key={sig} className="border border-slate-300 p-2 rounded-lg space-y-5">
                  <div className="font-bold whitespace-pre-line text-slate-800">{sig}</div>
                  <div className="border-t border-slate-400 pt-1 text-slate-500">
                    Sign / Date
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Form OF-017
              </button>
              <button
                onClick={() => setInspectLeave(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
