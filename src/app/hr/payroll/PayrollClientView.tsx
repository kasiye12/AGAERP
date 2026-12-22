"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Filter,
  Landmark,
  Layers,
  MapPin,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  GeneratePayrollModal,
  EditPayrollRecordModal,
  BatchWorkflowModal,
  ViewPayrollRecordModal,
  DeletePayrollRecordButton,
  SyncApprovedTimesheetsButton,
  BulkAdditionalPaymentModal,
  CreatePerDiemClaimModal,
} from "./PayrollModals";
import {
  OfficialBankLetterModal,
  MoRevPIT01Modal,
  PoepaPEN01Modal,
} from "./PayrollReportingModals";
import { EthiopianPayrollReportPanel } from "./components/EthiopianPayrollReportPanel";
import { MultiEmployeePreparationPanel } from "./components/MultiEmployeePreparationPanel";
import {
  updatePayrollStatus,
  postPayrollToGeneralLedger,
  approvePerDiemClaim,
  rejectPerDiemClaim,
  deletePerDiemClaim,
  syncApprovedPerDiemsToPayroll,
} from "./actions";
import { TaxDrilldownModal } from "@/components/common/TaxDrilldownModal";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { PerDiemVoucherModal } from "@/components/common/PerDiemVoucherModal";
import {
  ETHIOPIAN_PAYROLL_MONTHS,
  ETHIOPIAN_PAYROLL_YEARS,
  getEthiopianPayrollMonthName,
} from "@/lib/ethiopianCalendar";
import {
  SerializedPayrollRecord,
  SerializedPerDiemClaim,
  PayrollCompanyInfo,
  PayrollProjectOption,
  PayrollActiveEmployeeOption,
  PayrollRetirementAlert,
  PayrollPreparationEmployee,
  PayrollPermissions,
  formatEtb,
  getPayrollLineBreakdown,
} from "./types";

export type { SerializedPayrollRecord, SerializedPerDiemClaim };

interface PayrollClientViewProps {
  month: number;
  year: number;
  payrolls: SerializedPayrollRecord[];
  departments: string[];
  projects?: PayrollProjectOption[];
  locations?: string[];
  isPostedToGL?: boolean;
  postedVoucherRef?: string | null;
  postedVoucherDate?: string | null;
  pendingTimesheetsCount?: number;
  pendingTimesheetsTotalOt?: number;
  prevPayrolls?: SerializedPayrollRecord[];
  prevMonth?: number;
  prevYear?: number;
  perDiemClaims?: SerializedPerDiemClaim[];
  activeEmployees?: PayrollActiveEmployeeOption[];
  preparationEmployees?: PayrollPreparationEmployee[];
  retirementAlerts?: PayrollRetirementAlert[];
  companyInfo?: PayrollCompanyInfo;
  permissions?: PayrollPermissions;
}

type PayrollTab = "prepare" | "register" | "reports" | "compliance" | "perdiem" | "accounting";

function downloadCsv(filename: string, csvContent: string) {
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function PayrollClientView({
  month,
  year,
  payrolls,
  departments,
  projects = [],
  locations = [],
  isPostedToGL = false,
  postedVoucherRef = null,
  pendingTimesheetsCount = 0,
  pendingTimesheetsTotalOt = 0,
  prevPayrolls = [],
  prevMonth,
  prevYear,
  perDiemClaims = [],
  activeEmployees = [],
  preparationEmployees = [],
  retirementAlerts = [],
  companyInfo,
  permissions,
}: PayrollClientViewProps) {
  const canEdit = permissions ? permissions.canEdit : true;
  const canApprove = permissions ? permissions.canApprove : true;
  const canDelete = permissions ? permissions.canDelete : true;
  const canPostGL = permissions ? permissions.canPostGL : true;
  const canExport = permissions ? permissions.canExport : true;
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<PayrollTab>("prepare");

  // Unified filters across Payroll Register & Payroll Report Studio
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL"); // Optional project filter ("ALL" or "UNASSIGNED" or project name)
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState("ALL");

  // Bank Advice sub-filter
  const [selectedBankFilter, setSelectedBankFilter] = useState<
    "ALL" | "CBE" | "AWASH" | "DASHEN" | "TELEBIRR"
  >("ALL");

  // GL & Per Diem Feedback States
  const [postingToGL, setPostingToGL] = useState(false);
  const [glStatus, setGlStatus] = useState<{
    posted: boolean;
    ref: string | null;
    error: string | null;
  }>({
    posted: isPostedToGL,
    ref: postedVoucherRef,
    error: null,
  });
  const [perDiemBusy, setPerDiemBusy] = useState(false);
  const [perDiemMessage, setPerDiemMessage] = useState<string | null>(null);
  const [selectedVoucherClaim, setSelectedVoucherClaim] =
    useState<SerializedPerDiemClaim | null>(null);

  const resetAllFilters = () => {
    setSearchQuery("");
    setLocationFilter("ALL");
    setDepartmentFilter("ALL");
    setProjectFilter("ALL");
    setStatusFilter("ALL");
    setEmploymentTypeFilter("ALL");
  };

  const handlePeriodChange = (newMonth: number, newYear: number) => {
    router.push(`/hr/payroll?month=${newMonth}&year=${newYear}`);
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    locationFilter !== "ALL" ||
    departmentFilter !== "ALL" ||
    projectFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    employmentTypeFilter !== "ALL";

  // Unified filtered payroll list (used across Register, Reports, Bank, MoREV/POEPA)
  const filteredPayrolls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payrolls.filter((p) => {
      if (locationFilter !== "ALL" && (p.location || "Head Office") !== locationFilter) {
        return false;
      }
      if (departmentFilter !== "ALL" && p.department !== departmentFilter) {
        return false;
      }
      if (projectFilter === "UNASSIGNED") {
        if (p.projectId || p.projectName) return false;
      } else if (projectFilter !== "ALL") {
        if (p.projectName !== projectFilter) return false;
      }
      if (statusFilter !== "ALL" && p.status !== statusFilter) {
        return false;
      }
      if (employmentTypeFilter !== "ALL") {
        const type = (p.employmentType || "PERMANENT").toUpperCase();
        if (employmentTypeFilter === "DAILY_LABOR") {
          if (type !== "DAILY_LABOR" && type !== "CASUAL") return false;
        } else if (type !== employmentTypeFilter) {
          return false;
        }
      }
      if (q) {
        const hit =
          p.employeeName.toLowerCase().includes(q) ||
          p.employeeCode.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q) ||
          p.position.toLowerCase().includes(q) ||
          (p.tinNumber || "").toLowerCase().includes(q) ||
          (p.bankAccount || "").toLowerCase().includes(q) ||
          (p.projectName || "").toLowerCase().includes(q) ||
          (p.location || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    payrolls,
    searchQuery,
    locationFilter,
    departmentFilter,
    projectFilter,
    statusFilter,
    employmentTypeFilter,
  ]);

  // Batch status metrics (over whole period for batch progression)
  const batchSummary = useMemo(() => {
    const draftCount = payrolls.filter((p) => p.status === "DRAFT").length;
    const checkedCount = payrolls.filter((p) => p.status === "CHECKED").length;
    const verifiedCount = payrolls.filter((p) => p.status === "VERIFIED").length;
    const approvedCount = payrolls.filter((p) => p.status === "APPROVED").length;
    const paidCount = payrolls.filter((p) => p.status === "PAID").length;

    let batchStatus: "DRAFT" | "CHECKED" | "VERIFIED" | "APPROVED" | "PAID" = "DRAFT";
    if (payrolls.length > 0) {
      if (paidCount === payrolls.length) batchStatus = "PAID";
      else if (approvedCount + paidCount === payrolls.length) batchStatus = "APPROVED";
      else if (verifiedCount + approvedCount + paidCount === payrolls.length) batchStatus = "VERIFIED";
      else if (checkedCount + verifiedCount + approvedCount + paidCount === payrolls.length)
        batchStatus = "CHECKED";
    }

    const batchNetPay = payrolls.reduce((acc, p) => acc + Number(p.netPay || 0), 0);
    return { draftCount, batchStatus, batchNetPay };
  }, [payrolls]);

  // Filtered KPI Totals (reflects active Location/Dept/Optional Project selection!)
  const totals = useMemo(() => {
    return filteredPayrolls.reduce(
      (acc, p) => {
        const b = getPayrollLineBreakdown(p);
        acc.totalBasic += b.basic;
        acc.totalAllow += b.allowances;
        acc.totalExemptPerDiem += b.nonTaxablePerDiem;
        acc.totalGross += b.grossEarnings;
        acc.totalTaxable += b.taxableIncome;
        acc.totalTax += b.incomeTax;
        acc.totalEmpPension += b.empPension;
        acc.totalEmployerPension += b.empyrPension;
        acc.totalLoan += b.loanDeduction;
        acc.totalNet += b.netPay;
        acc.totalPension18 += b.empPension + b.empyrPension;
        acc.totalCompanyCost += b.grossEarnings + b.empyrPension;
        return acc;
      },
      {
        totalBasic: 0,
        totalAllow: 0,
        totalExemptPerDiem: 0,
        totalGross: 0,
        totalTaxable: 0,
        totalTax: 0,
        totalEmpPension: 0,
        totalEmployerPension: 0,
        totalLoan: 0,
        totalNet: 0,
        totalPension18: 0,
        totalCompanyCost: 0,
      }
    );
  }, [filteredPayrolls]);

  // Bank classification & filtering
  const bankMetrics = useMemo(() => {
    let cbe = 0;
    let awash = 0;
    let dashen = 0;
    let tele = 0;
    let missing = 0;
    for (const p of filteredPayrolls) {
      if (!p.bankAccount) missing++;
      if (p.bankAccount?.startsWith("AWASH")) awash++;
      else if (p.bankAccount?.startsWith("DASHEN")) dashen++;
      else if (p.bankAccount?.startsWith("TELE")) tele++;
      else cbe++;
    }
    const rows = filteredPayrolls.filter((p) => {
      if (selectedBankFilter === "ALL") return true;
      if (selectedBankFilter === "AWASH") return p.bankAccount?.startsWith("AWASH");
      if (selectedBankFilter === "DASHEN") return p.bankAccount?.startsWith("DASHEN");
      if (selectedBankFilter === "TELEBIRR") return p.bankAccount?.startsWith("TELE");
      return (
        !p.bankAccount?.startsWith("AWASH") &&
        !p.bankAccount?.startsWith("DASHEN") &&
        !p.bankAccount?.startsWith("TELE")
      );
    });
    return { cbe, awash, dashen, tele, missing, rows };
  }, [filteredPayrolls, selectedBankFilter]);

  // Ethiopian Income Tax Bracket Distribution
  const taxBracketBreakdown = useMemo(() => {
    const brackets = [
      { label: "0 – 2,000 ETB (0% Tax-Exempt)", count: 0 },
      { label: "2,001 – 4,000 ETB (15% - 300)", count: 0 },
      { label: "4,001 – 7,000 ETB (20% - 500)", count: 0 },
      { label: "7,001 – 10,000 ETB (25% - 850)", count: 0 },
      { label: "10,001 – 14,000 ETB (30% - 1,350)", count: 0 },
      { label: "Over 14,000 ETB (35% - 2,050)", count: 0 },
    ];
    for (const p of filteredPayrolls) {
      const { taxableIncome } = getPayrollLineBreakdown(p);
      if (taxableIncome <= 2000) brackets[0].count++;
      else if (taxableIncome <= 4000) brackets[1].count++;
      else if (taxableIncome <= 7000) brackets[2].count++;
      else if (taxableIncome <= 10000) brackets[3].count++;
      else if (taxableIncome <= 14000) brackets[4].count++;
      else brackets[5].count++;
    }
    return brackets;
  }, [filteredPayrolls]);

  // Month-over-Month Reconciliation
  const reconciliation = useMemo(() => {
    const prevMap = new Map(prevPayrolls.map((p) => [p.employeeId, p]));
    const currMap = new Map(payrolls.map((p) => [p.employeeId, p]));

    const items: Array<{
      id: string;
      employeeCode: string;
      employeeName: string;
      department: string;
      movement: "NEW" | "EXITED" | "ADJUSTED" | "UNCHANGED";
      prevNet: number;
      currNet: number;
      netDelta: number;
      note: string;
    }> = [];

    for (const curr of payrolls) {
      const prev = prevMap.get(curr.employeeId);
      if (!prev) {
        items.push({
          id: curr.id,
          employeeCode: curr.employeeCode,
          employeeName: curr.employeeName,
          department: curr.department,
          movement: "NEW",
          prevNet: 0,
          currNet: curr.netPay,
          netDelta: curr.netPay,
          note: "Newly onboarded / added to payroll",
        });
      } else {
        const netDelta = Math.round((curr.netPay - prev.netPay) * 100) / 100;
        const basicDiff = Math.round((curr.basicSalary - prev.basicSalary) * 100) / 100;
        const allowDiff = Math.round((curr.allowances - prev.allowances) * 100) / 100;
        const movement = Math.abs(netDelta) > 0.5 ? "ADJUSTED" : "UNCHANGED";
        items.push({
          id: curr.id,
          employeeCode: curr.employeeCode,
          employeeName: curr.employeeName,
          department: curr.department,
          movement,
          prevNet: prev.netPay,
          currNet: curr.netPay,
          netDelta,
          note:
            movement === "UNCHANGED"
              ? "Fixed compensation"
              : [
                  basicDiff !== 0 ? `Basic ${basicDiff > 0 ? "+" : ""}${basicDiff.toFixed(0)}` : null,
                  allowDiff !== 0 ? `Allow ${allowDiff > 0 ? "+" : ""}${allowDiff.toFixed(0)}` : null,
                ]
                  .filter(Boolean)
                  .join(", ") || "Tax/Deduction adjustment",
        });
      }
    }

    for (const prev of prevPayrolls) {
      if (!currMap.has(prev.employeeId)) {
        items.push({
          id: `exit-${prev.id}`,
          employeeCode: prev.employeeCode,
          employeeName: prev.employeeName,
          department: prev.department,
          movement: "EXITED",
          prevNet: prev.netPay,
          currNet: 0,
          netDelta: -prev.netPay,
          note: "Removed / Exited from current run",
        });
      }
    }

    const prevNetTotal = prevPayrolls.reduce((s, p) => s + p.netPay, 0);
    const currNetTotal = payrolls.reduce((s, p) => s + p.netPay, 0);
    return {
      items,
      prevHeadcount: prevPayrolls.length,
      currHeadcount: payrolls.length,
      prevNetTotal,
      currNetTotal,
      netDelta: currNetTotal - prevNetTotal,
    };
  }, [payrolls, prevPayrolls]);

  const handleExportMoREV = () => {
    const headers = [
      "No",
      "Employee Code",
      "Employee Name",
      "TIN",
      "Department",
      "Location",
      "Project",
      "Basic Salary",
      "Taxable Allowances",
      "Taxable Income",
      "Income Tax",
    ];
    const rows = filteredPayrolls.map((p, idx) => {
      const b = getPayrollLineBreakdown(p);
      return [
        idx + 1,
        `"${p.employeeCode}"`,
        `"${p.employeeName.replace(/"/g, '""')}"`,
        `"${p.tinNumber || "N/A"}"`,
        `"${p.department}"`,
        `"${p.location || ""}"`,
        `"${p.projectName || "No Project"}"`,
        b.basic.toFixed(2),
        Math.max(0, b.taxableIncome - b.basic).toFixed(2),
        b.taxableIncome.toFixed(2),
        b.incomeTax.toFixed(2),
      ].join(",");
    });
    downloadCsv(`MoREV_SCHEDULE_A_${year}_${month}.csv`, [headers.join(","), ...rows].join("\n"));
  };

  const handleExportPOEPA = () => {
    const headers = [
      "No",
      "Employee Code",
      "Employee Name",
      "Pension ID",
      "Department",
      "Basic Salary",
      "Employee 7%",
      "Employer 11%",
      "Total 18%",
    ];
    const rows = filteredPayrolls.map((p, idx) => [
      idx + 1,
      `"${p.employeeCode}"`,
      `"${p.employeeName.replace(/"/g, '""')}"`,
      `"${p.pensionId || "N/A"}"`,
      `"${p.department}"`,
      p.basicSalary.toFixed(2),
      p.employeePension.toFixed(2),
      p.employerPension.toFixed(2),
      p.totalPension.toFixed(2),
    ].join(","));
    downloadCsv(`POEPA_PENSION_${year}_${month}.csv`, [headers.join(","), ...rows].join("\n"));
  };

  const handleExportBankCsv = () => {
    const headers = ["Employee Code", "Beneficiary Name", "Account Number", "TIN", "Department", "Location", "Net Pay (ETB)"];
    const rows = bankMetrics.rows.map((p) =>
      [
        `"${p.employeeCode}"`,
        `"${p.employeeName.replace(/"/g, '""')}"`,
        `"${p.bankAccount || "PENDING"}"`,
        `"${p.tinNumber || ""}"`,
        `"${p.department}"`,
        `"${p.location || ""}"`,
        p.netPay.toFixed(2),
      ].join(",")
    );
    downloadCsv(`BANK_SALARY_ADVICE_${year}_${month}.csv`, [headers.join(","), ...rows].join("\n"));
  };

  const handlePostToGL = async () => {
    setPostingToGL(true);
    setGlStatus((prev) => ({ ...prev, error: null }));
    const res = await postPayrollToGeneralLedger(month, year);
    setPostingToGL(false);
    if (res.success) {
      setGlStatus({ posted: true, ref: res.reference || `JV-PR-${year}-${String(month).padStart(2, "0")}`, error: null });
      router.refresh();
    } else {
      setGlStatus((prev) => ({ ...prev, error: res.message || "Failed to post GL voucher." }));
    }
  };

  const of014Href = useMemo(() => {
    const qs = new URLSearchParams({ month: String(month), year: String(year) });
    if (locationFilter !== "ALL") qs.set("location", locationFilter);
    if (departmentFilter !== "ALL") qs.set("department", departmentFilter);
    if (projectFilter !== "ALL") qs.set("project", projectFilter);
    return `/hr/payroll/reports/of-014?${qs.toString()}`;
  }, [month, year, locationFilter, departmentFilter, projectFilter]);

  return (
    <div className="space-y-6">
      {/* Header & Period / Primary Actions */}
      <div className="print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Proc. No. 979/2016 &amp; POEPA 1268/2022
            </span>
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              Period: {getEthiopianPayrollMonthName(month)} {year} ዓ.ም
            </span>
            {permissions && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                  canApprove
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                    : canEdit
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800"
                    : "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                }`}
              >
                {permissions.roleName} •{" "}
                {canApprove
                  ? "Full Prepare & Approve"
                  : canEdit
                  ? "Prepare & Edit Access"
                  : "View-Only Access"}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            Ethiopian Payroll Management &amp; Preparation
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Schedule &apos;A&apos; PAYE • Non-Taxable Transport vs Taxable Prof/Other Allowances • POEPA Pension (Age ≥60 Auto-Exempt) • Branch/Dept/Project Reporting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[175px]">
            <SearchableSelect
              size="sm"
              clearable={false}
              allowCustom={false}
              searchPlaceholder="Search month..."
              value={String(month)}
              onChange={(val) => handlePeriodChange(parseInt(val, 10), year)}
              options={ETHIOPIAN_PAYROLL_MONTHS.map((m) => ({
                value: String(m.id),
                label: `${m.nameAm} (${m.nameEn})`,
              }))}
            />
          </div>
          <div className="min-w-[110px]">
            <SearchableSelect
              size="sm"
              clearable={false}
              allowCustom={false}
              searchPlaceholder="Search year..."
              value={String(year)}
              onChange={(val) => handlePeriodChange(month, parseInt(val, 10))}
              options={ETHIOPIAN_PAYROLL_YEARS.map((y) => ({
                value: String(y.year),
                label: `${y.year} ዓ.ም`,
              }))}
            />
          </div>

          {canEdit && (
            <>
              <GeneratePayrollModal
                currentMonth={month}
                currentYear={year}
                locations={locations}
                departments={departments}
                projects={projects}
              />

              <BulkAdditionalPaymentModal
                month={month}
                year={year}
                payrolls={payrolls}
                projects={projects}
                departments={departments}
              />

              {pendingTimesheetsCount > 0 && (
                <SyncApprovedTimesheetsButton
                  month={month}
                  year={year}
                  pendingCount={pendingTimesheetsCount}
                  pendingOt={pendingTimesheetsTotalOt}
                />
              )}
            </>
          )}

          <Link
            href={of014Href}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            OF-014 Master Dossier
          </Link>
        </div>
      </div>

      {/* Compact 5-Stage Payroll Authorization Bar */}
      {payrolls.length > 0 && (
        <div className="print:hidden p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-gray-700 dark:text-gray-300 mr-1">Batch Workflow:</span>
            {(["DRAFT", "CHECKED", "VERIFIED", "APPROVED", "PAID"] as const).map((st, idx) => {
              const order = { DRAFT: 0, CHECKED: 1, VERIFIED: 2, APPROVED: 3, PAID: 4 };
              const reached = order[batchSummary.batchStatus] >= idx;
              return (
                <span
                  key={st}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    batchSummary.batchStatus === st
                      ? "bg-blue-600 text-white border-blue-600"
                      : reached
                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                      : "bg-gray-50 dark:bg-slate-800 text-gray-400 border-gray-200 dark:border-slate-700"
                  }`}
                >
                  {idx + 1}. {st}
                </span>
              );
            })}
          </div>

          {canApprove && (
            <div className="flex flex-wrap items-center gap-2">
              {batchSummary.batchStatus === "DRAFT" && batchSummary.draftCount > 0 && (
                <BatchWorkflowModal stage="CHECKED" month={month} year={year} count={batchSummary.draftCount} />
              )}
              {batchSummary.batchStatus === "CHECKED" && (
                <>
                  <BatchWorkflowModal stage="VERIFIED" month={month} year={year} count={payrolls.length} />
                  <BatchWorkflowModal stage="REVERT" revertToStatus="DRAFT" month={month} year={year} count={payrolls.length} />
                </>
              )}
              {batchSummary.batchStatus === "VERIFIED" && (
                <>
                  <BatchWorkflowModal stage="APPROVED" month={month} year={year} count={payrolls.length} />
                  <BatchWorkflowModal stage="REVERT" revertToStatus="CHECKED" month={month} year={year} count={payrolls.length} />
                </>
              )}
              {batchSummary.batchStatus === "APPROVED" && (
                <>
                  <BatchWorkflowModal
                    stage="PAID"
                    month={month}
                    year={year}
                    count={payrolls.length}
                    totalNetPay={batchSummary.batchNetPay}
                  />
                  <BatchWorkflowModal stage="REVERT" revertToStatus="VERIFIED" month={month} year={year} count={payrolls.length} />
                </>
              )}
              {batchSummary.batchStatus === "PAID" && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" /> Disbursed &amp; Locked
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Retirement & Automatic Pension Exemption Alerts Banner */}
      {retirementAlerts.length > 0 && (
        <div className="print:hidden p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                Retirement Eligibility &amp; Automatic Pension Alerts ({retirementAlerts.length})
              </h2>
            </div>
            <span className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
              Employees aged ≥60 are automatically excluded from pension deductions
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {retirementAlerts.slice(0, 6).map((alert) => (
              <Link
                key={alert.employeeId}
                href={`/hr/employee/${alert.employeeId}`}
                className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors ${
                  alert.isRetirementReached
                    ? "bg-rose-50/80 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 hover:bg-rose-100/70"
                    : "bg-white dark:bg-slate-900 border-amber-200/80 dark:border-amber-800/50 text-gray-800 dark:text-gray-200 hover:bg-amber-50"
                }`}
              >
                <div className="min-w-0">
                  <div className="font-bold truncate">
                    {alert.employeeName}{" "}
                    <span className="font-mono text-[10px] opacity-70">({alert.employeeCode})</span>
                  </div>
                  <div className="text-[11px] opacity-80 truncate">
                    {alert.department} • Age: {alert.currentAge ?? "—"} yrs
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-[10px] uppercase">
                    {alert.isRetirementReached
                      ? "Retired / Exempt (0%)"
                      : `In ${alert.daysUntilRetirement}d`}
                  </div>
                  <div className="font-mono text-[10px] opacity-75">
                    {alert.retirementDate
                      ? new Date(alert.retirementDate).toLocaleDateString()
                      : "—"}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 5 Clean Ethiopian Statutory KPI Cards */}
      <div className="print:hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-[10px] font-bold uppercase tracking-wider">
            <span>Gross Earnings</span>
            <Building2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-lg font-black font-mono text-gray-900 dark:text-white mt-1">
            {formatEtb(totals.totalGross)} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Basic: {formatEtb(totals.totalBasic)} • Allow: {formatEtb(totals.totalAllow)}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-rose-600 text-[10px] font-bold uppercase tracking-wider">
            <span>Income Tax (PAYE)</span>
            <Receipt className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-lg font-black font-mono text-rose-600 mt-1">
            {formatEtb(totals.totalTax)} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Taxable Base: {formatEtb(totals.totalTaxable)} ETB
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-amber-600 text-[10px] font-bold uppercase tracking-wider">
            <span>POEPA Pension (18%)</span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-lg font-black font-mono text-amber-600 mt-1">
            {formatEtb(totals.totalPension18)} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            7% Staff ({formatEtb(totals.totalEmpPension)}) + 11% Co. ({formatEtb(totals.totalEmployerPension)})
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/50 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600 text-[10px] font-bold uppercase tracking-wider">
            <span>Net Pay Payable</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-lg font-black font-mono text-emerald-600 mt-1">
            {formatEtb(totals.totalNet)} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            {filteredPayrolls.length} Staff • Loans Ded: {formatEtb(totals.totalLoan)}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-indigo-600 text-[10px] font-bold uppercase tracking-wider">
            <span>Employer Burden</span>
            <Scale className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-lg font-black font-mono text-indigo-600 mt-1">
            {formatEtb(totals.totalCompanyCost)} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Gross Earnings + 11% Employer Pension
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="print:hidden border-b border-gray-200 dark:border-slate-800 flex items-center gap-5 overflow-x-auto">
        {[
          { id: "prepare", label: "Multi-Employee Preparation", count: preparationEmployees.length },
          { id: "register", label: "Payroll Register", count: filteredPayrolls.length },
          { id: "reports", label: "Payroll Reports (Loc / Dept / Project)" },
          { id: "compliance", label: "Bank Advice & MoREV / POEPA" },
          { id: "perdiem", label: "Per Diem (>25 km)", count: perDiemClaims.length },
          { id: "accounting", label: "Reconciliation & GL Voucher" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as PayrollTab)}
            className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === tab.id
                ? "border-blue-600 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white"
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 0: MULTI-EMPLOYEE PAYROLL PREPARATION & BULK PROCESSING */}
      {activeTab === "prepare" && (
        <MultiEmployeePreparationPanel
          month={month}
          year={year}
          employees={preparationEmployees}
          locations={locations}
          departments={departments}
          projects={projects}
          companyInfo={companyInfo}
          permissions={permissions}
        />
      )}

      {/* TAB 1: PAYROLL REGISTER & CALCULATIONS */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* Unified Filter Bar */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search staff name, code, TIN, account, location, department, or project..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 dark:bg-slate-800 p-1 rounded-xl text-xs">
                {[
                  { id: "ALL", label: "All" },
                  { id: "PERMANENT", label: "Permanent" },
                  { id: "CONTRACT", label: "Contract" },
                  { id: "DAILY_LABOR", label: "Daily Labor" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setEmploymentTypeFilter(cat.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition ${
                      employmentTypeFilter === cat.id
                        ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-2xs"
                        : "text-gray-600 dark:text-gray-300"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-3 py-2 text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900 cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <Filter className="w-3.5 h-3.5" />
                  Reset ({filteredPayrolls.length}/{payrolls.length})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Location / Site (ሳይት)
                </label>
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={locationFilter}
                  onChange={(val) => setLocationFilter(val || "ALL")}
                  searchPlaceholder="Search location..."
                  options={[
                    { value: "ALL", label: `All Locations (${locations.length})` },
                    ...locations.map((loc) => ({ value: loc, label: loc })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Department (የሥራ ክፍል)
                </label>
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={departmentFilter}
                  onChange={(val) => setDepartmentFilter(val || "ALL")}
                  searchPlaceholder="Search department..."
                  options={[
                    { value: "ALL", label: `All Departments (${departments.length})` },
                    ...departments.map((d) => ({ value: d, label: d })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Project (Optional)
                </label>
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={projectFilter}
                  onChange={(val) => setProjectFilter(val || "ALL")}
                  searchPlaceholder="Search project (optional)..."
                  options={[
                    { value: "ALL", label: "All Projects (No Filter)" },
                    { value: "UNASSIGNED", label: "Head Office / No Project" },
                    ...projects.map((p) => ({
                      value: p.name,
                      label: p.name,
                      subLabel: p.code,
                    })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Status (ሁኔታ)
                </label>
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val || "ALL")}
                  searchPlaceholder="Search status..."
                  options={[
                    { value: "ALL", label: "All Statuses" },
                    { value: "DRAFT", label: "DRAFT" },
                    { value: "CHECKED", label: "CHECKED" },
                    { value: "VERIFIED", label: "VERIFIED" },
                    { value: "APPROVED", label: "APPROVED" },
                    { value: "PAID", label: "PAID" },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Payroll Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-3">Location / Dept / Project</th>
                    <th className="py-3 px-3 text-right">Basic Salary</th>
                    <th className="py-3 px-3 text-right">Allowances / PD</th>
                    <th className="py-3 px-3 text-right">Gross</th>
                    <th className="py-3 px-3 text-right">Taxable Base</th>
                    <th className="py-3 px-3 text-right text-rose-600">Income Tax</th>
                    <th className="py-3 px-3 text-right text-amber-600">Pension (Emp / Co.)</th>
                    <th className="py-3 px-3 text-right">Loan Ded.</th>
                    <th className="py-3 px-3 text-right text-emerald-600 font-bold">Net Salary</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-800 dark:text-gray-200">
                  {filteredPayrolls.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-12 text-center text-gray-400 italic">
                        {payrolls.length === 0
                          ? "No payroll generated for this Ethiopian period yet. Click Generate / Recalculate Payroll above."
                          : "No records matched your active Location, Department, Project, or search filters."}
                      </td>
                    </tr>
                  ) : (
                    filteredPayrolls.map((pr) => {
                      const b = getPayrollLineBreakdown(pr);
                      return (
                        <tr
                          key={pr.id}
                          className="hover:bg-gray-50/70 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="font-bold text-gray-900 dark:text-white">
                              {pr.employeeName}
                            </div>
                            <div className="text-[10px] font-mono text-gray-500">
                              {pr.employeeCode} • {pr.position}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-gray-800 dark:text-gray-200">
                              {pr.department}
                            </div>
                            <div className="text-[10px] text-gray-500">
                              {pr.location || "Head Office"}
                              {pr.projectName ? ` • ${pr.projectName}` : ""}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono">
                            {formatEtb(b.basic)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono">
                            <div title="Total Regular Allowances">{formatEtb(b.allowances)}</div>
                            {b.transportAllowance > 0 && (
                              <div className="text-[9px] text-emerald-600">
                                Tr: {formatEtb(b.transportAllowance)} (Non-Tax)
                              </div>
                            )}
                            {b.otherAllowances > 0 && (
                              <div className="text-[9px] text-blue-600">
                                Prof/Oth: {formatEtb(b.otherAllowances)} (Tax)
                              </div>
                            )}
                            {b.overtimePay > 0 && (
                              <div className="text-[10px] text-amber-600">
                                +{formatEtb(b.overtimePay)} OT
                              </div>
                            )}
                            {b.bonusAmount > 0 && (
                              <div className="text-[10px] text-indigo-600">
                                +{formatEtb(b.bonusAmount)} Bonus
                              </div>
                            )}
                            {b.nonTaxablePerDiem > 0 && (
                              <div className="text-[10px] text-emerald-600">
                                +{formatEtb(b.nonTaxablePerDiem)} PD
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold">
                            {formatEtb(b.grossEarnings)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-gray-600 dark:text-gray-300">
                            {formatEtb(b.taxableIncome)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-rose-600">
                            <div>{formatEtb(b.incomeTax)}</div>
                            <TaxDrilldownModal
                              basicSalary={b.basic}
                              allowances={b.allowances + b.taxablePerDiemExcess}
                              exemptAllowances={b.exemptTransport}
                              employeeName={pr.employeeName}
                              isPensionExempt={Boolean(pr.isPensionExempt)}
                              pensionExemptReason={pr.pensionExemptReason || undefined}
                            />
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-amber-600">
                            {pr.isPensionExempt ? (
                              <span
                                className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                                title={pr.pensionExemptReason || "Pension Exempt"}
                              >
                                {pr.pensionExemptReason === "OVER_60" || pr.isRetirementReached
                                  ? "Auto-Exempt (≥60)"
                                  : "Exempt (0%)"}
                              </span>
                            ) : (
                              <>
                                <div>
                                  {formatEtb(b.empPension)}{" "}
                                  <span className="text-[9px] text-gray-400">
                                    ({pr.employeePensionRate ?? 7}%)
                                  </span>
                                </div>
                                <div className="text-[10px] text-gray-400">
                                  Co: {formatEtb(b.empyrPension)} ({pr.employerPensionRate ?? 11}%)
                                </div>
                              </>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right font-mono">
                            <div>{formatEtb(b.loanDeduction + b.absenceDeduction + b.otherDeductions)}</div>
                            {b.absenceDeduction > 0 && (
                              <div className="text-[9px] text-rose-600">
                                Abs: {formatEtb(b.absenceDeduction)}
                              </div>
                            )}
                            {b.otherDeductions > 0 && (
                              <div className="text-[9px] text-gray-500">
                                Oth: {formatEtb(b.otherDeductions)}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-black text-emerald-600">
                            {formatEtb(b.netPay)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                pr.status === "PAID"
                                  ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                                  : pr.status === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : pr.status === "VERIFIED"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                  : pr.status === "CHECKED"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              }`}
                            >
                              {pr.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <Link
                                href={`/hr/payroll/payslip/${pr.id}`}
                                target="_blank"
                                className="p-1.5 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800"
                                title="View / Print Official Payslip"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </Link>
                              <ViewPayrollRecordModal record={pr} month={month} year={year} />
                              {canEdit && pr.status !== "PAID" && (
                                <EditPayrollRecordModal
                                  record={{
                                    ...pr,
                                    deductions: pr.employeePension + (pr.loanDeduction || 0),
                                  }}
                                />
                              )}
                              {canApprove && pr.status === "DRAFT" && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await updatePayrollStatus(pr.id, "APPROVED");
                                    if (res.success) router.refresh();
                                  }}
                                  className="px-2 py-1 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                >
                                  Approve
                                </button>
                              )}
                              {canDelete && pr.status !== "PAID" && (
                                <DeletePayrollRecordButton
                                  recordId={pr.id}
                                  employeeName={pr.employeeName}
                                  employeeCode={pr.employeeCode}
                                  netPay={pr.netPay}
                                  status={pr.status}
                                />
                              )}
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

      {/* TAB 2: ETHIOPIAN PAYROLL REPORT STUDIO */}
      {activeTab === "reports" && (
        <EthiopianPayrollReportPanel
          month={month}
          year={year}
          onPeriodChange={handlePeriodChange}
          records={filteredPayrolls}
          locations={locations}
          departments={departments}
          projects={projects}
          locationFilter={locationFilter}
          departmentFilter={departmentFilter}
          projectFilter={projectFilter}
          employmentTypeFilter={employmentTypeFilter}
          onLocationChange={setLocationFilter}
          onDepartmentChange={setDepartmentFilter}
          onProjectChange={setProjectFilter}
          onEmploymentTypeChange={setEmploymentTypeFilter}
          onResetFilters={resetAllFilters}
          companyInfo={companyInfo}
        />
      )}

      {/* TAB 3: BANK ADVICE & STATUTORY COMPLIANCE (MoREV & POEPA) */}
      {activeTab === "compliance" && (
        <div className="space-y-6">
          {/* Commercial Bank Transfer Advice */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
              <div>
                <h3 className="text-base font-black text-gray-900 dark:text-white flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-blue-600" />
                  Bank Salary Transfer Schedule ({bankMetrics.rows.length} Beneficiaries)
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Direct net salary disbursement schedule for CBE, Awash Bank, Dashen Bank, and Telebirr.
                  {bankMetrics.missing > 0 && ` (${bankMetrics.missing} missing account numbers)`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <OfficialBankLetterModal
                  month={month}
                  year={year}
                  payrolls={bankMetrics.rows}
                  companyInfo={companyInfo}
                />
                <button
                  type="button"
                  onClick={handleExportBankCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Bank CSV
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {[
                { id: "ALL", label: `All Banks (${filteredPayrolls.length})` },
                { id: "CBE", label: `CBE (${bankMetrics.cbe})` },
                { id: "AWASH", label: `Awash (${bankMetrics.awash})` },
                { id: "DASHEN", label: `Dashen (${bankMetrics.dashen})` },
                { id: "TELEBIRR", label: `Telebirr (${bankMetrics.tele})` },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBankFilter(b.id as typeof selectedBankFilter)}
                  className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                    selectedBankFilter === b.id
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto max-h-80">
              <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 uppercase text-[10px] sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Code</th>
                    <th className="py-2 px-3">Beneficiary Staff</th>
                    <th className="py-2 px-3">Account No.</th>
                    <th className="py-2 px-3">Location / Dept</th>
                    <th className="py-2 px-3 text-right">Net Transfer (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {bankMetrics.rows.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2 px-3 font-mono">{p.employeeCode}</td>
                      <td className="py-2 px-3 font-semibold">{p.employeeName}</td>
                      <td className="py-2 px-3 font-mono">{p.bankAccount || "PENDING"}</td>
                      <td className="py-2 px-3 text-gray-500">
                        {p.location || "Head Office"} • {p.department}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-emerald-600">
                        {formatEtb(p.netPay)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* MoREV & POEPA Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    MoREV Schedule &apos;A&apos; Income Tax Return
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    Federal Income Tax Proclamation No. 979/2016
                  </p>
                </div>
                <span className="text-sm font-mono font-black text-rose-600">
                  {formatEtb(totals.totalTax)} ETB
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <MoRevPIT01Modal
                  month={month}
                  year={year}
                  payrolls={filteredPayrolls}
                  companyInfo={companyInfo}
                />
                <button
                  type="button"
                  onClick={handleExportMoREV}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 text-gray-700 dark:text-gray-200 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export MoREV CSV
                </button>
              </div>

              <div className="space-y-1.5 text-xs">
                {taxBracketBreakdown.map((b) => (
                  <div
                    key={b.label}
                    className="flex justify-between p-2 rounded-lg bg-gray-50 dark:bg-slate-800/50"
                  >
                    <span className="font-mono text-[11px]">{b.label}</span>
                    <span className="font-bold">{b.count} Staff</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    POEPA 18% Pension Declaration
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    Private Organizations Pension Proc. No. 1268/2022
                  </p>
                </div>
                <span className="text-sm font-mono font-black text-amber-600">
                  {formatEtb(totals.totalPension18)} ETB
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <PoepaPEN01Modal
                  month={month}
                  year={year}
                  payrolls={filteredPayrolls}
                  companyInfo={companyInfo}
                />
                <button
                  type="button"
                  onClick={handleExportPOEPA}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 text-gray-700 dark:text-gray-200 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export POEPA CSV
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-slate-800/60 flex justify-between">
                  <span>Basic Salary Base:</span>
                  <strong className="font-mono">{formatEtb(totals.totalBasic)} ETB</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 flex justify-between">
                  <span>Employee Contribution (7%):</span>
                  <strong className="font-mono">{formatEtb(totals.totalEmpPension)} ETB</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/30 flex justify-between">
                  <span>Employer Contribution (11%):</span>
                  <strong className="font-mono">{formatEtb(totals.totalEmployerPension)} ETB</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 flex justify-between font-bold">
                  <span>Total Statutory Remittance (18%):</span>
                  <span className="font-mono">{formatEtb(totals.totalPension18)} ETB</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PER DIEM CONTROLLING */}
      {activeTab === "perdiem" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
            <div>
              <h3 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600" />
                Ethiopian Standard Per Diem Controlling (ውሎ አበል ቁጥጥር)
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Field travel (&gt; 25 km) is Income Tax &amp; Pension Exempt under Reg. No. 410/2017 Art. 8.
              </p>
            </div>
            {canEdit && (
              <div className="flex items-center gap-2 flex-wrap">
                <CreatePerDiemClaimModal
                  month={month}
                  year={year}
                  employees={activeEmployees}
                  projects={projects}
                />
                <button
                  type="button"
                  disabled={perDiemBusy || !perDiemClaims.some((c) => c.status === "APPROVED" && !c.syncedToPayroll)}
                  onClick={async () => {
                    setPerDiemBusy(true);
                    setPerDiemMessage(null);
                    const res = await syncApprovedPerDiemsToPayroll(month, year);
                    setPerDiemBusy(false);
                    setPerDiemMessage(res.message);
                    if (res.success) router.refresh();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${perDiemBusy ? "animate-spin" : ""}`} />
                  Sync Approved Per Diems
                </button>
              </div>
            )}
          </div>

          {perDiemMessage && (
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-blue-800 dark:text-blue-200">
              {perDiemMessage}
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Claim # / Employee</th>
                    <th className="py-3 px-3">Destination &amp; Dates</th>
                    <th className="py-3 px-3 text-center">Distance</th>
                    <th className="py-3 px-3 text-right">Gross</th>
                    <th className="py-3 px-3 text-right">Exempt</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {perDiemClaims.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-400 italic">
                        No field travel per diem claims recorded for this period.
                      </td>
                    </tr>
                  ) : (
                    perDiemClaims.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-blue-600">{c.claimNumber}</div>
                          <div className="font-semibold">{c.employeeName}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium">{c.destination}</div>
                          <div className="text-[10px] text-gray-500 font-mono">
                            {c.departureDate.slice(0, 10)} → {c.returnDate.slice(0, 10)} ({c.totalDays}d)
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-mono">
                          {c.distanceKm} km
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold">
                          {formatEtb(c.grossAmount)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-emerald-600 font-bold">
                          {formatEtb(c.nonTaxableAmount)}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-[10px]">
                          {c.status.replace(/_/g, " ")}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedVoucherClaim(c)}
                              className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3 h-3" />
                              PD-01
                            </button>
                            {canApprove && c.status === "PENDING" && (
                              <>
                                <button
                                  type="button"
                                  disabled={perDiemBusy}
                                  onClick={async () => {
                                    setPerDiemBusy(true);
                                    const res = await approvePerDiemClaim(c.id);
                                    setPerDiemBusy(false);
                                    setPerDiemMessage(res.message);
                                    if (res.success) router.refresh();
                                  }}
                                  className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  <Check className="w-3 h-3 inline" /> Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={perDiemBusy}
                                  onClick={async () => {
                                    const reason = prompt("Rejection reason:");
                                    if (!reason) return;
                                    setPerDiemBusy(true);
                                    const res = await rejectPerDiemClaim(c.id, reason);
                                    setPerDiemBusy(false);
                                    setPerDiemMessage(res.message);
                                    if (res.success) router.refresh();
                                  }}
                                  className="px-2 py-1 rounded bg-rose-50 text-rose-600 text-[10px] font-bold cursor-pointer"
                                >
                                  <X className="w-3 h-3 inline" />
                                </button>
                              </>
                            )}
                            {canDelete && !c.syncedToPayroll && (
                              <button
                                type="button"
                                disabled={perDiemBusy}
                                onClick={async () => {
                                  if (!confirm(`Delete claim ${c.claimNumber}?`)) return;
                                  setPerDiemBusy(true);
                                  const res = await deletePerDiemClaim(c.id);
                                  setPerDiemBusy(false);
                                  setPerDiemMessage(res.message);
                                  if (res.success) router.refresh();
                                }}
                                className="p-1 text-gray-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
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

      {/* TAB 5: RECONCILIATION & GL JOURNAL VOUCHER */}
      {activeTab === "accounting" && (
        <div className="space-y-6">
          {/* GL Voucher */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <span className="text-[10px] font-mono font-bold text-blue-600 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded">
                  JV-PR-{year}-{String(month).padStart(2, "0")}
                </span>
                <h3 className="text-base font-bold text-gray-900 dark:text-white mt-1">
                  Payroll General Ledger Journal Voucher
                </h3>
              </div>
              {glStatus.posted ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                    <BadgeCheck className="w-4 h-4" /> Posted ({glStatus.ref})
                  </span>
                  <Link
                    href={`/finance/ledger/reports/journal-voucher?ref=${glStatus.ref}`}
                    target="_blank"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print JV
                  </Link>
                  <Link
                    href={`/finance/ledger?q=${glStatus.ref}`}
                    className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 font-bold inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Ledger
                  </Link>
                </div>
              ) : canPostGL ? (
                <button
                  type="button"
                  onClick={handlePostToGL}
                  disabled={postingToGL || totals.totalGross === 0}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {postingToGL ? <Clock className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {postingToGL ? "Posting..." : "Post Balanced JV to Ledger"}
                </button>
              ) : (
                <span className="text-xs text-gray-500 font-medium">
                  View-Only (Requires GL Post clearance)
                </span>
              )}
            </div>

            {glStatus.error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4" /> {glStatus.error}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left divide-y divide-gray-200 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-4">Account</th>
                    <th className="py-2.5 px-4">Description</th>
                    <th className="py-2.5 px-4 text-right">Debit (ETB)</th>
                    <th className="py-2.5 px-4 text-right">Credit (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-mono">
                  <tr>
                    <td className="py-2.5 px-4 font-bold text-blue-600">5100</td>
                    <td className="py-2.5 px-4 font-sans">Gross Staff Wages &amp; Allowances</td>
                    <td className="py-2.5 px-4 text-right">{formatEtb(totals.totalGross)}</td>
                    <td className="py-2.5 px-4 text-right text-gray-400">-</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-bold text-blue-600">6000</td>
                    <td className="py-2.5 px-4 font-sans">Employer POEPA Pension Expense (11%)</td>
                    <td className="py-2.5 px-4 text-right">{formatEtb(totals.totalEmployerPension)}</td>
                    <td className="py-2.5 px-4 text-right text-gray-400">-</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-bold text-amber-600">2200</td>
                    <td className="py-2.5 px-4 font-sans">Income Tax &amp; 18% POEPA Pension Payable</td>
                    <td className="py-2.5 px-4 text-right text-gray-400">-</td>
                    <td className="py-2.5 px-4 text-right text-amber-600">
                      {formatEtb(totals.totalTax + totals.totalPension18)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-bold text-emerald-600">1000</td>
                    <td className="py-2.5 px-4 font-sans">Bank Payable — Net Staff Salaries</td>
                    <td className="py-2.5 px-4 text-right text-gray-400">-</td>
                    <td className="py-2.5 px-4 text-right text-emerald-600">{formatEtb(totals.totalNet)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Month-over-Month Variance */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  Month-over-Month Reconciliation ({getEthiopianPayrollMonthName(month)} {year} vs{" "}
                  {getEthiopianPayrollMonthName(prevMonth || (month === 1 ? 12 : month - 1))}{" "}
                  {prevYear || year})
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Headcount: {reconciliation.prevHeadcount} → {reconciliation.currHeadcount} • Net Delta:{" "}
                  {reconciliation.netDelta >= 0 ? "+" : ""}
                  {formatEtb(reconciliation.netDelta)} ETB
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-mono font-bold">
                {reconciliation.netDelta >= 0 ? (
                  <ArrowUpRight className="w-4 h-4 text-blue-600" />
                ) : (
                  <ArrowDownRight className="w-4 h-4 text-rose-600" />
                )}
                {formatEtb(reconciliation.currNetTotal)} ETB
              </span>
            </div>

            <div className="overflow-x-auto max-h-80">
              <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 uppercase text-[10px] sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Movement</th>
                    <th className="py-2 px-3">Staff</th>
                    <th className="py-2 px-3 text-right">Prev Net</th>
                    <th className="py-2 px-3 text-right">Curr Net</th>
                    <th className="py-2 px-3 text-right">Delta</th>
                    <th className="py-2 px-3">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {reconciliation.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 px-3 font-bold text-[10px]">{item.movement}</td>
                      <td className="py-2 px-3">
                        <span className="font-mono text-gray-500 mr-1.5">{item.employeeCode}</span>
                        <span className="font-semibold">{item.employeeName}</span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono">{formatEtb(item.prevNet)}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold">{formatEtb(item.currNet)}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold">
                        {item.netDelta >= 0 ? "+" : ""}
                        {formatEtb(item.netDelta)}
                      </td>
                      <td className="py-2 px-3 text-gray-500">{item.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Per Diem Voucher Modal */}
      <PerDiemVoucherModal
        isOpen={!!selectedVoucherClaim}
        data={selectedVoucherClaim}
        onClose={() => setSelectedVoucherClaim(null)}
      />
    </div>
  );
}
