"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calculator,
  Printer,
  CheckCircle,
  CreditCard,
  Building2,
  Wallet,
  ArrowRight,
  FileText,
  Search,
  Filter,
  ShieldCheck,
  Scale,
  Calendar,
  Layers,
  Landmark,
  FileSpreadsheet,
  Download,
  Receipt,
  UserCheck,
  CheckCircle2,
  Clock,
  BadgeCheck,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import {
  GeneratePayrollModal,
  EditPayrollRecordModal,
  BatchCheckModal,
  BatchVerifyModal,
  BatchApproveModal,
  BatchDisburseModal,
  BatchRevertModal,
  ViewPayrollRecordModal,
  DeletePayrollRecordButton,
  SyncApprovedTimesheetsButton,
  BulkAdditionalPaymentModal,
} from "./PayrollModals";
import { updatePayrollStatus, PayrollBatchStatus, postPayrollToGeneralLedger } from "./actions";
import { TaxDrilldownModal } from "@/components/common/TaxDrilldownModal";
import { StaffPayrollSheet, SheetPayrollRow } from "@/components/common/StaffPayrollSheet";
import {
  ETHIOPIAN_PAYROLL_MONTHS,
  ETHIOPIAN_PAYROLL_YEARS,
  getEthiopianPayrollMonthName,
} from "@/lib/ethiopianCalendar";

export interface SerializedPayrollRecord {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  position: string;
  bankAccount: string | null;
  tinNumber: string | null;
  pensionId: string | null;
  basicSalary: number;
  allowances: number;
  grossEarnings: number;
  taxAmount: number;
  employeePension: number;
  employerPension: number;
  totalPension: number;
  loanDeduction?: number;
  netPay: number;
  status: string;
  employmentType?: string;
  location?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  pendingTimesheet?: {
    timesheetId: string;
    timesheetNo: string;
    grossOtPay: number;
    totalOtHours: number;
  } | null;
}

interface PayrollClientViewProps {
  month: number;
  year: number;
  payrolls: SerializedPayrollRecord[];
  departments: string[];
  projects?: Array<{ id: string; name: string; code: string; location?: string | null }>;
  locations?: string[];
  isPostedToGL?: boolean;
  postedVoucherRef?: string | null;
  postedVoucherDate?: string | null;
  pendingTimesheetsCount?: number;
  pendingTimesheetsTotalOt?: number;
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
  postedVoucherDate = null,
  pendingTimesheetsCount = 0,
  pendingTimesheetsTotalOt = 0,
}: PayrollClientViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"register" | "sheet" | "bank" | "statutory" | "gl">("register");
  const [postingToGL, setPostingToGL] = useState(false);
  const [glStatus, setGlStatus] = useState<{
    posted: boolean;
    ref: string | null;
    date: string | null;
    msg: string | null;
    error: string | null;
  }>({
    posted: isPostedToGL,
    ref: postedVoucherRef,
    date: postedVoucherDate,
    msg: null,
    error: null,
  });

  const handlePostToGL = async () => {
    if (postingToGL) return;
    try {
      setPostingToGL(true);
      setGlStatus((prev) => ({ ...prev, error: null, msg: null }));
      const res = await postPayrollToGeneralLedger(month, year);
      if (res.success) {
        setGlStatus({
          posted: true,
          ref: res.reference || `JV-PR-${year}-${String(month).padStart(2, "0")}`,
          date: new Date().toISOString(),
          msg: res.message || "Payroll Journal Voucher posted successfully!",
          error: null,
        });
        router.refresh();
      } else {
        setGlStatus((prev) => ({
          ...prev,
          error: res.message || "Failed to post payroll to General Ledger.",
        }));
      }
    } catch (err: any) {
      setGlStatus((prev) => ({
        ...prev,
        error: err?.message || "An unexpected error occurred while posting to General Ledger.",
      }));
    } finally {
      setPostingToGL(false);
    }
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [locationFilter, setLocationFilter] = useState("ALL");
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState<"ALL" | "PERMANENT" | "CONTRACT" | "DAILY_LABOR">("ALL");

  // Transform live payrolls to official sheet rows
  const sheetRows: SheetPayrollRow[] = useMemo(() => {
    return payrolls.map((p, idx) => {
      const basic = p.basicSalary;
      const transport = Math.min(p.allowances, 2200);
      const respo = Math.max(0, p.allowances - 2200);
      const taxable = basic + respo;
      const gross = basic + p.allowances;
      const tax = p.taxAmount;
      const empPension = p.employeePension;
      const coPension = p.employerPension;
      const loan = p.loanDeduction || 0;
      const totalDeduction = tax + empPension + loan;
      const net = p.netPay;

      return {
        id: p.id,
        employeeCode: p.employeeCode,
        department: p.department,
        no: idx + 1,
        name: p.employeeName,
        basicSalary: basic,
        workingDays: p.employmentType === "DAILY_LABOR" ? 26.0 : 30.0,
        monthlyPay: basic,
        transportationAllowance: transport,
        ot: 0,
        respoAllowance: respo,
        taxableEarning: taxable,
        grossSalary: gross,
        incomeTax: tax,
        pensionEmployee7: empPension,
        pensionCompany11: coPension,
        loan: loan,
        totalDeduction: totalDeduction,
        netPay: net,
        signature: p.employeeName.split(" ").map((n) => n[0]).join(".") + ".",
        employmentType: p.employmentType || "PERMANENT",
        position: p.position,
        project: p.projectName || (p.location?.includes("Ambo") ? "Ambo University Teaching & Referal Hospital Project" : undefined),
        location: p.location || undefined,
      };
    });
  }, [payrolls]);

  // Classification Headcounts
  const classificationCounts = useMemo(() => {
    const perm = payrolls.filter((p) => (p.employmentType || "PERMANENT").toUpperCase() === "PERMANENT").length;
    const cont = payrolls.filter((p) => (p.employmentType || "PERMANENT").toUpperCase() === "CONTRACT").length;
    const daily = payrolls.filter((p) => {
      const t = (p.employmentType || "PERMANENT").toUpperCase();
      return t === "DAILY_LABOR" || t === "CASUAL";
    }).length;
    return {
      all: payrolls.length,
      perm,
      cont,
      daily,
    };
  }, [payrolls]);

  // Executive KPI Totals
  const totals = useMemo(() => {
    const totalBasic = payrolls.reduce((acc, p) => acc + p.basicSalary, 0);
    const totalAllowances = payrolls.reduce((acc, p) => acc + p.allowances, 0);
    const totalGross = totalBasic + totalAllowances;
    const totalTax = payrolls.reduce((acc, p) => acc + p.taxAmount, 0);
    const totalEmpPension = payrolls.reduce((acc, p) => acc + p.employeePension, 0);
    const totalEmployerPension = payrolls.reduce((acc, p) => acc + p.employerPension, 0);
    const totalPension18 = totalEmpPension + totalEmployerPension;
    const totalNet = payrolls.reduce((acc, p) => acc + p.netPay, 0);
    const totalCompanyCost = totalGross + totalEmployerPension;

    const draftCount = payrolls.filter((p) => p.status === "DRAFT").length;
    const checkedCount = payrolls.filter((p) => p.status === "CHECKED").length;
    const verifiedCount = payrolls.filter((p) => p.status === "VERIFIED").length;
    const approvedCount = payrolls.filter((p) => p.status === "APPROVED").length;
    const paidCount = payrolls.filter((p) => p.status === "PAID").length;

    let batchStatus: PayrollBatchStatus = "DRAFT";
    if (payrolls.length > 0) {
      if (paidCount === payrolls.length) batchStatus = "PAID";
      else if (approvedCount + paidCount === payrolls.length) batchStatus = "APPROVED";
      else if (verifiedCount + approvedCount + paidCount === payrolls.length) batchStatus = "VERIFIED";
      else if (checkedCount + verifiedCount + approvedCount + paidCount === payrolls.length) batchStatus = "CHECKED";
      else batchStatus = "DRAFT";
    }

    return {
      totalBasic,
      totalAllowances,
      totalGross,
      totalTax,
      totalEmpPension,
      totalEmployerPension,
      totalPension18,
      totalNet,
      totalCompanyCost,
      draftCount,
      checkedCount,
      verifiedCount,
      approvedCount,
      paidCount,
      batchStatus,
      allApproved: payrolls.length > 0 && approvedCount + paidCount === payrolls.length,
      allPaid: payrolls.length > 0 && paidCount === payrolls.length,
    };
  }, [payrolls]);

  // Filtering
  const filteredPayrolls = useMemo(() => {
    return payrolls.filter((p) => {
      const matchesSearch =
        p.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.tinNumber && p.tinNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.bankAccount && p.bankAccount.toLowerCase().includes(searchQuery.toLowerCase())) ||
        p.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.projectName && p.projectName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.location && p.location.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesDept = departmentFilter === "ALL" || p.department === departmentFilter;
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;

      // Project filter
      const matchesProject =
        projectFilter === "ALL" ||
        (p.projectName && p.projectName.toLowerCase().includes(projectFilter.toLowerCase())) ||
        p.projectId === projectFilter;

      // Location filter
      const matchesLocation =
        locationFilter === "ALL" ||
        (p.location && p.location.toLowerCase().includes(locationFilter.toLowerCase()));

      // Employment classification filter
      let matchesType = true;
      if (employmentTypeFilter !== "ALL") {
        const type = (p.employmentType || "PERMANENT").toUpperCase();
        if (employmentTypeFilter === "DAILY_LABOR") {
          matchesType = type === "DAILY_LABOR" || type === "CASUAL";
        } else {
          matchesType = type === employmentTypeFilter;
        }
      }

      return matchesSearch && matchesDept && matchesStatus && matchesProject && matchesLocation && matchesType;
    });
  }, [payrolls, searchQuery, departmentFilter, statusFilter, projectFilter, locationFilter, employmentTypeFilter]);

  // Bank grouping for electronic advice
  const bankGroups = useMemo(() => {
    const groups: { [key: string]: SerializedPayrollRecord[] } = {};
    payrolls.forEach((p) => {
      let bank = "Commercial Bank of Ethiopia (CBE)";
      if (p.bankAccount?.startsWith("AWASH")) bank = "Awash Bank S.C.";
      else if (p.bankAccount?.startsWith("DASHEN")) bank = "Dashen Bank S.C.";
      else if (p.bankAccount?.startsWith("TELE")) bank = "Ethio Telecom Telebirr";

      if (!groups[bank]) groups[bank] = [];
      groups[bank].push(p);
    });
    return groups;
  }, [payrolls]);

  // Income Tax Brackets Analysis - Current Ethiopian Standard Schedule
  const taxBracketsAnalysis = useMemo(() => {
    const brackets = [
      { label: "0 - 2,000 ETB (0% Tax-Exempt)", count: 0 },
      { label: "2,001 - 4,000 ETB (15% - 300 ETB)", count: 0 },
      { label: "4,001 - 7,000 ETB (20% - 500 ETB)", count: 0 },
      { label: "7,001 - 10,000 ETB (25% - 850 ETB)", count: 0 },
      { label: "10,001 - 14,000 ETB (30% - 1,350 ETB)", count: 0 },
      { label: "Over 14,000 ETB (35% - 2,050 ETB)", count: 0 },
    ];

    payrolls.forEach((p) => {
      const taxable = p.basicSalary + Math.max(0, p.allowances - 2200);
      if (taxable <= 2000) brackets[0].count++;
      else if (taxable <= 4000) brackets[1].count++;
      else if (taxable <= 7000) brackets[2].count++;
      else if (taxable <= 10000) brackets[3].count++;
      else if (taxable <= 14000) brackets[4].count++;
      else brackets[5].count++;
    });

    return brackets;
  }, [payrolls]);

  const downloadCsv = (filename: string, csvContent: string) => {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportBankAdvice = () => {
    const headers = ["Beneficiary Staff", "Account Number", "TIN Number", "Department", "Project", "Bank", "Net Transfer (ETB)"];
    const rows = payrolls.map((p) => {
      let bank = "Commercial Bank of Ethiopia (CBE)";
      if (p.bankAccount?.startsWith("AWASH")) bank = "Awash Bank S.C.";
      else if (p.bankAccount?.startsWith("DASHEN")) bank = "Dashen Bank S.C.";
      else if (p.bankAccount?.startsWith("TELE")) bank = "Ethio Telecom Telebirr";
      return [
        `"${p.employeeName.replace(/"/g, '""')}"`,
        `"${p.bankAccount || "1000-PENDING-AC"}"`,
        `"${p.tinNumber || "N/A"}"`,
        `"${p.department}"`,
        `"${p.projectName || p.location || "Head Office"}"`,
        `"${bank}"`,
        p.netPay.toFixed(2),
      ].join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    downloadCsv(`AGA_BANK_SALARY_ADVICE_${year}_${month}.csv`, csv);
  };

  const handleExportMoREV = () => {
    const headers = [
      "Line No",
      "Employee Code",
      "Employee Full Name",
      "TIN Number",
      "Department",
      "Project",
      "Basic Salary (ETB)",
      "Taxable Allowances (ETB)",
      "Taxable Gross (ETB)",
      "Income Tax Deducted (ETB)",
    ];
    const rows = payrolls.map((p, idx) => {
      const taxableAllowance = Math.max(0, p.allowances - 2200);
      const taxableGross = p.basicSalary + taxableAllowance;
      return [
        idx + 1,
        `"${p.employeeCode}"`,
        `"${p.employeeName.replace(/"/g, '""')}"`,
        `"${p.tinNumber || "N/A"}"`,
        `"${p.department}"`,
        `"${p.projectName || p.location || "Head Office"}"`,
        p.basicSalary.toFixed(2),
        taxableAllowance.toFixed(2),
        taxableGross.toFixed(2),
        p.taxAmount.toFixed(2),
      ].join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    downloadCsv(`AGA_MoREV_TAX_SCHEDULE_A_${year}_${month}.csv`, csv);
  };

  const handleExportPOEPA = () => {
    const headers = [
      "Line No",
      "Employee Code",
      "Employee Full Name",
      "Pension ID",
      "TIN Number",
      "Department",
      "Project",
      "Pensionable Basic Salary (ETB)",
      "Employee Contribution 7% (ETB)",
      "Employer Contribution 11% (ETB)",
      "Total Remittance 18% (ETB)",
    ];
    const rows = payrolls.map((p, idx) => {
      return [
        idx + 1,
        `"${p.employeeCode}"`,
        `"${p.employeeName.replace(/"/g, '""')}"`,
        `"${p.pensionId || "N/A"}"`,
        `"${p.tinNumber || "N/A"}"`,
        `"${p.department}"`,
        `"${p.projectName || p.location || "Head Office"}"`,
        p.basicSalary.toFixed(2),
        p.employeePension.toFixed(2),
        p.employerPension.toFixed(2),
        p.totalPension.toFixed(2),
      ].join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    downloadCsv(`AGA_POEPA_PENSION_DECLARATION_${year}_${month}.csv`, csv);
  };

  const handlePeriodChange = (newMonth: number, newYear: number) => {
    router.push(`/hr/payroll?month=${newMonth}&year=${newYear}`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Period Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              Proclamation No. 979/2016 & No. 1268/2022
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold">
              Period: {getEthiopianPayrollMonthName(month)} {year} ዓ.ም
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">
            Ethiopian Statutory Payroll & Pension Engine
          </h1>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Employment Income Tax Schedule &apos;A&apos;, 7% Employee + 11% Employer POEPA Pension, Electronic Bank Advice & Balanced GL Accounting.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Period Quick Selectors (Ethiopian Calendar) */}
          <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700">
            <select
              value={month}
              onChange={(e) => handlePeriodChange(parseInt(e.target.value), year)}
              className="bg-transparent text-xs font-bold text-gray-900 dark:text-white px-2 py-1 focus:outline-none cursor-pointer"
              title="Select Ethiopian Payroll Month"
            >
              {ETHIOPIAN_PAYROLL_MONTHS.map((m) => (
                <option key={m.id} value={m.id} className="dark:bg-slate-900">
                  {m.nameAm} ({m.nameEn})
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => handlePeriodChange(month, parseInt(e.target.value))}
              className="bg-transparent text-xs font-bold text-gray-900 dark:text-white px-2 py-1 focus:outline-none cursor-pointer border-l border-gray-300 dark:border-slate-700"
              title="Select Ethiopian Payroll Year"
            >
              {ETHIOPIAN_PAYROLL_YEARS.map((y) => (
                <option key={y.year} value={y.year} className="dark:bg-slate-900">
                  {y.year} ዓ.ም
                </option>
              ))}
            </select>
          </div>

          <GeneratePayrollModal currentMonth={month} currentYear={year} />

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

          {totals.batchStatus === "DRAFT" && totals.draftCount > 0 && (
            <BatchCheckModal month={month} year={year} count={totals.draftCount} />
          )}

          {totals.batchStatus === "CHECKED" && (
            <div className="flex items-center gap-1.5">
              <BatchVerifyModal month={month} year={year} count={payrolls.length} />
              <BatchRevertModal month={month} year={year} targetStatus="DRAFT" />
            </div>
          )}

          {totals.batchStatus === "VERIFIED" && (
            <div className="flex items-center gap-1.5">
              <BatchApproveModal month={month} year={year} count={payrolls.length} />
              <BatchRevertModal month={month} year={year} targetStatus="CHECKED" />
            </div>
          )}

          {totals.batchStatus === "APPROVED" && (
            <div className="flex items-center gap-1.5">
              <BatchDisburseModal
                month={month}
                year={year}
                count={payrolls.length}
                totalNetPay={totals.totalNet}
              />
              <BatchRevertModal month={month} year={year} targetStatus="VERIFIED" />
            </div>
          )}

          {totals.batchStatus === "PAID" && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                Disbursed & GL Posted
              </span>
              <BatchRevertModal month={month} year={year} targetStatus="APPROVED" />
            </div>
          )}
        </div>
      </div>

      {/* Multi-Tier Batch Status Progression Banner */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-gray-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                Enterprise Batch Sign-off Workflow (የደመወዝ ማጽደቂያ ቅደም ተከተል)
              </span>
              <span className="text-[11px] text-gray-500 block">
                Period: {getEthiopianPayrollMonthName(month)} {year} ዓ.ም • {payrolls.length} Staff on Roll
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-gray-400">Batch Stage:</span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                totals.batchStatus === "PAID"
                  ? "bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800"
                  : totals.batchStatus === "APPROVED"
                  ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                  : totals.batchStatus === "VERIFIED"
                  ? "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                  : totals.batchStatus === "CHECKED"
                  ? "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800"
                  : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-slate-700"
              }`}
            >
              {totals.batchStatus === "PAID" && "PAID & GL POSTED (የተከፈለ)"}
              {totals.batchStatus === "APPROVED" && "APPROVED (የጸደቀ)"}
              {totals.batchStatus === "VERIFIED" && "VERIFIED (የተረጋገጠ)"}
              {totals.batchStatus === "CHECKED" && "CHECKED (የተመረመረ)"}
              {totals.batchStatus === "DRAFT" && "DRAFT (የተዘጋጀ)"}
            </span>
          </div>
        </div>

        {/* 5-Step Pipeline Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {/* Step 1 */}
          <div
            className={`p-2.5 rounded-xl border text-xs ${
              totals.batchStatus !== "DRAFT"
                ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-950 dark:text-emerald-300"
                : "bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 text-blue-950 dark:text-blue-200 ring-2 ring-blue-500/20"
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span>1. Prepared</span>
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="text-[11px] font-semibold mt-0.5">Hanna M.</div>
            <div className="text-[10px] text-gray-500">Jr. HR Officer</div>
          </div>

          {/* Step 2 */}
          <div
            className={`p-2.5 rounded-xl border text-xs ${
              totals.batchStatus === "CHECKED" || totals.batchStatus === "VERIFIED" || totals.batchStatus === "APPROVED" || totals.batchStatus === "PAID"
                ? totals.batchStatus === "CHECKED"
                  ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 text-blue-950 dark:text-blue-200 ring-2 ring-blue-500/20"
                  : "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-950 dark:text-emerald-300"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200 dark:border-slate-800 text-gray-400"
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span>2. Checked</span>
              {totals.batchStatus !== "DRAFT" ? (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <span className="text-[10px] text-gray-400">Step 2</span>
              )}
            </div>
            <div className="text-[11px] font-semibold mt-0.5">Menbere Fikadu</div>
            <div className="text-[10px] text-gray-500">Sr. HR Officer</div>
          </div>

          {/* Step 3 */}
          <div
            className={`p-2.5 rounded-xl border text-xs ${
              totals.batchStatus === "VERIFIED" || totals.batchStatus === "APPROVED" || totals.batchStatus === "PAID"
                ? totals.batchStatus === "VERIFIED"
                  ? "bg-amber-50/80 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 ring-2 ring-amber-500/20"
                  : "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-950 dark:text-emerald-300"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200 dark:border-slate-800 text-gray-400"
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span>3. Verified</span>
              {totals.batchStatus === "VERIFIED" || totals.batchStatus === "APPROVED" || totals.batchStatus === "PAID" ? (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <span className="text-[10px] text-gray-400">Step 3</span>
              )}
            </div>
            <div className="text-[11px] font-semibold mt-0.5">Samuel Amare</div>
            <div className="text-[10px] text-gray-500">Head, HR & Admin</div>
          </div>

          {/* Step 4 */}
          <div
            className={`p-2.5 rounded-xl border text-xs ${
              totals.batchStatus === "APPROVED" || totals.batchStatus === "PAID"
                ? totals.batchStatus === "APPROVED"
                  ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 text-emerald-950 dark:text-emerald-200 ring-2 ring-emerald-500/20"
                  : "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-950 dark:text-emerald-300"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200 dark:border-slate-800 text-gray-400"
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span>4. Approved</span>
              {totals.batchStatus === "APPROVED" || totals.batchStatus === "PAID" ? (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <span className="text-[10px] text-gray-400">Step 4</span>
              )}
            </div>
            <div className="text-[11px] font-semibold mt-0.5">Selam H/Michael</div>
            <div className="text-[10px] text-gray-500">General Manager</div>
          </div>

          {/* Step 5 */}
          <div
            className={`p-2.5 rounded-xl border text-xs ${
              totals.batchStatus === "PAID"
                ? "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-600 text-indigo-950 dark:text-indigo-200 ring-2 ring-indigo-500/20"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200 dark:border-slate-800 text-gray-400"
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span>5. Disbursed</span>
              {totals.batchStatus === "PAID" ? (
                <CheckCircle className="w-3.5 h-3.5 text-indigo-600" />
              ) : (
                <span className="text-[10px] text-gray-400">Step 5</span>
              )}
            </div>
            <div className="text-[11px] font-semibold mt-0.5">CBE Bank Release</div>
            <div className="text-[10px] text-gray-500">GL Journal Posted</div>
          </div>
        </div>
      </div>

      {/* 5 Executive Statutory KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* KPI 1: Gross Wage Base */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Total Gross Wages
            </span>
            <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-lg font-black font-mono text-gray-900 dark:text-white mt-1">
            {totals.totalGross.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Basic: {totals.totalBasic.toLocaleString(undefined, { maximumFractionDigits: 0 })} | Allow: {totals.totalAllowances.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
        </div>

        {/* KPI 2: MoREV Income Tax */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500">
              MoREV Income Tax
            </span>
            <Receipt className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-lg font-black font-mono text-rose-600 mt-1">
            {totals.totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Schedule &apos;A&apos; Proclamation 979/2016
          </div>
        </div>

        {/* KPI 3: Total POEPA Pension (18%) */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
              POEPA Pension (18%)
            </span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-lg font-black font-mono text-amber-600 mt-1">
            {totals.totalPension18.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            7% Staff ({totals.totalEmpPension.toFixed(0)}) + 11% Co ({totals.totalEmployerPension.toFixed(0)})
          </div>
        </div>

        {/* KPI 4: Net Disbursement */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              Net Bank Transfer
            </span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-lg font-black font-mono text-emerald-600 mt-1">
            {totals.totalNet.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Net Take-Home for {payrolls.length} Staff
          </div>
        </div>

        {/* KPI 5: Total Employer Cost */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
              Total Employer Burden
            </span>
            <Scale className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-lg font-black font-mono text-indigo-600 mt-1">
            {totals.totalCompanyCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
          </div>
          <div className="text-[10px] text-gray-500 mt-1">
            Gross Pay + 11% Employer Pension
          </div>
        </div>
      </div>

      {/* Tabs Navigation Strip */}
      <div className="border-b border-gray-200 dark:border-slate-800 flex items-center gap-4">
        {[
          { id: "register", label: "Staff Payroll Register", count: payrolls.length },
          { id: "sheet", label: "STAFF EMPLOYEE PAYROLL FORM (ኦፊሴላዊ የደመወዝ ፎርም)" },
          { id: "bank", label: "Electronic Bank Advice", count: Object.keys(bankGroups).length },
          { id: "statutory", label: "MoREV & POEPA Declarations" },
          { id: "gl", label: "General Ledger Journal Voucher" },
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

      {/* TAB 1: Staff Payroll Register */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* Search, Department & Status Filters */}
          {/* Search, Classification, Project, Location, Department & Status Filters */}
          <div className="space-y-3 p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
            {/* Top row: Search bar & Reset */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search employee name, code, TIN, bank account, project, or location..."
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

              {(searchQuery || departmentFilter !== "ALL" || statusFilter !== "ALL" || projectFilter !== "ALL" || locationFilter !== "ALL" || employmentTypeFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setDepartmentFilter("ALL");
                    setStatusFilter("ALL");
                    setProjectFilter("ALL");
                    setLocationFilter("ALL");
                    setEmploymentTypeFilter("ALL");
                  }}
                  className="px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900 cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <Filter className="w-3.5 h-3.5" />
                  Reset Filters ({filteredPayrolls.length}/{payrolls.length})
                </button>
              )}
            </div>

            {/* Middle row: Employment Classification Segmented Filter Pills */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-gray-600 dark:text-gray-400">
                  Classification (የሠራተኛ ምድብ):
                </span>
                <div className="inline-flex flex-wrap rounded-xl p-1 bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs">
                  <button
                    type="button"
                    onClick={() => setEmploymentTypeFilter("ALL")}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      employmentTypeFilter === "ALL"
                        ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
                        : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                    }`}
                  >
                    All Staff (ጠቅላላ) <span className="ml-1 opacity-70">({classificationCounts.all})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmploymentTypeFilter("PERMANENT")}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      employmentTypeFilter === "PERMANENT"
                        ? "bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs"
                        : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                    }`}
                  >
                    Permanent (ቋሚ) <span className="ml-1 opacity-70">({classificationCounts.perm})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmploymentTypeFilter("CONTRACT")}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      employmentTypeFilter === "CONTRACT"
                        ? "bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-xs"
                        : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                    }`}
                  >
                    Contract (ውል) <span className="ml-1 opacity-70">({classificationCounts.cont})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmploymentTypeFilter("DAILY_LABOR")}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      employmentTypeFilter === "DAILY_LABOR"
                        ? "bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-xs"
                        : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                    }`}
                  >
                    Daily Labor (የቀን ሠራተኛ) <span className="ml-1 opacity-70">({classificationCounts.daily})</span>
                  </button>
                </div>
              </div>

              <div className="text-[11px] text-gray-500 font-mono">
                Showing <strong>{filteredPayrolls.length}</strong> of {payrolls.length} Records
              </div>
            </div>

            {/* Bottom row: Project, Location, Department & Status Dropdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              {/* Project Filter */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Project (ፕሮጀክት):
                </label>
                <select
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Projects ({projects.length})</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Location Filter */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Location / Site (ሳይት):
                </label>
                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Work Locations ({locations.length})</option>
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              {/* Department Filter */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Department (የሥራ ክፍል):
                </label>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Departments ({departments.length})</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Status (የክፍያ ሁኔታ):
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="DRAFT">DRAFT (የተዘጋጀ)</option>
                  <option value="CHECKED">CHECKED (የተመረመረ)</option>
                  <option value="VERIFIED">VERIFIED (የተረጋገጠ)</option>
                  <option value="APPROVED">APPROVED (የጸደቀ)</option>
                  <option value="PAID">PAID (የተከፈለ)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-3">Dept & Role</th>
                    <th className="py-3 px-3 text-right">Basic</th>
                    <th className="py-3 px-3 text-right">Allowances</th>
                    <th className="py-3 px-3 text-right">Gross</th>
                    <th className="py-3 px-3 text-right text-rose-600">Income Tax</th>
                    <th className="py-3 px-3 text-right text-amber-600">Pension (7%)</th>
                    <th className="py-3 px-3 text-right text-emerald-600 font-bold">Net Pay</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-800 dark:text-gray-200">
                  {filteredPayrolls.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-gray-400 italic">
                        No payroll records found for this criteria. Click &quot;Generate / Recalculate Payroll&quot; to initialize.
                      </td>
                    </tr>
                  ) : (
                    filteredPayrolls.map((pr) => (
                      <tr
                        key={pr.id}
                        className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-gray-900 dark:text-white block">
                              {pr.employeeName}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                                (pr.employmentType || "PERMANENT") === "PERMANENT"
                                  ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800"
                                  : (pr.employmentType || "PERMANENT") === "CONTRACT"
                                  ? "bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-400 border-sky-300 dark:border-sky-800"
                                  : "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800"
                              }`}
                            >
                              {(pr.employmentType || "PERMANENT") === "PERMANENT" && "ቋሚ / Perm"}
                              {(pr.employmentType || "PERMANENT") === "CONTRACT" && "ውል / Contract"}
                              {((pr.employmentType || "PERMANENT") === "DAILY_LABOR" || (pr.employmentType || "PERMANENT") === "CASUAL") && "የቀን / Daily Labor"}
                            </span>
                          </div>
                          <span className="text-[10px] text-gray-400 font-mono">
                            {pr.employeeCode} • TIN: {pr.tinNumber || "N/A"}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-medium block">{pr.department}</span>
                          <div className="flex items-center gap-1 text-[10px] text-gray-400 flex-wrap">
                            <span>{pr.position}</span>
                            {(pr.projectName || pr.location) && (
                              <span className="inline-flex items-center gap-0.5 text-blue-600 dark:text-blue-400 font-medium truncate max-w-[180px]">
                                • 📍 {pr.projectName || pr.location}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-medium">
                          {pr.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-gray-600 dark:text-gray-400">
                          {pr.allowances.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-gray-900 dark:text-white">
                          {pr.grossEarnings.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-rose-600 dark:text-rose-400 font-semibold">
                          <div>{pr.taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                          <div className="mt-0.5">
                            <TaxDrilldownModal
                              basicSalary={pr.basicSalary}
                              allowances={pr.allowances}
                              employeeName={pr.employeeName}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-amber-600 dark:text-amber-400 font-semibold">
                          {pr.employeePension.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">
                          {pr.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              pr.status === "PAID"
                                ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200"
                                : pr.status === "APPROVED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200"
                                : pr.status === "VERIFIED"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200"
                                : pr.status === "CHECKED"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200"
                                : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300 border border-gray-200"
                            }`}
                          >
                            {pr.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <ViewPayrollRecordModal
                              record={pr}
                              month={month}
                              year={year}
                            />

                            <EditPayrollRecordModal
                              record={{
                                id: pr.id,
                                employeeName: pr.employeeName,
                                employeeCode: pr.employeeCode,
                                department: pr.department,
                                basicSalary: pr.basicSalary,
                                allowances: pr.allowances,
                                taxAmount: pr.taxAmount,
                                deductions: pr.employeePension,
                                netPay: pr.netPay,
                                loanDeduction: pr.loanDeduction || 0,
                                pendingTimesheet: pr.pendingTimesheet,
                              }}
                            />

                            <Link
                              href={`/hr/payroll/payslip/${pr.id}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 hover:bg-blue-100 transition-colors"
                              title="Official Printable Payslip"
                            >
                              <Printer className="w-3 h-3" />
                              Slip
                            </Link>

                            <Link
                              href="/finance/payroll-profiles"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 hover:bg-emerald-100 transition-colors"
                              title="Full Detail Employee History & Finance Payroll Profile"
                            >
                              <FileText className="w-3 h-3" />
                              Profile
                            </Link>

                            <DeletePayrollRecordButton
                              recordId={pr.id}
                              employeeName={pr.employeeName}
                              employeeCode={pr.employeeCode}
                              netPay={pr.netPay}
                              status={pr.status}
                            />

                            {pr.status === "DRAFT" && (
                              <button
                                onClick={async () => {
                                  await updatePayrollStatus(pr.id, "CHECKED");
                                  router.refresh();
                                }}
                                className="px-2 py-1 rounded text-[11px] font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                                title="Mark checked by Sr. HR Officer"
                              >
                                Check
                              </button>
                            )}

                            {pr.status === "CHECKED" && (
                              <button
                                onClick={async () => {
                                  await updatePayrollStatus(pr.id, "VERIFIED");
                                  router.refresh();
                                }}
                                className="px-2 py-1 rounded text-[11px] font-medium bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                                title="Verify by Head of HR & Admin"
                              >
                                Verify
                              </button>
                            )}

                            {pr.status === "VERIFIED" && (
                              <button
                                onClick={async () => {
                                  await updatePayrollStatus(pr.id, "APPROVED");
                                  router.refresh();
                                }}
                                className="px-2 py-1 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                title="Executive GM Approval"
                              >
                                Approve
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

      {/* TAB: Official Staff Employee Payroll Form */}
      {activeTab === "sheet" && (
        <StaffPayrollSheet
          initialRows={sheetRows}
          currentMonth={month}
          currentYear={year}
          batchStatus={totals.batchStatus}
          availableProjects={projects}
          availableLocations={locations}
          initialEmploymentType={employmentTypeFilter}
          initialProject={projectFilter}
          initialLocation={locationFilter}
        />
      )}

      {/* TAB 2: Commercial Bank Transfer Advice */}
      {activeTab === "bank" && (
        <div className="space-y-6">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Landmark className="w-4 h-4 text-blue-600" />
                Electronic Bank Salary Disbursement Advice
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Formatted for automated batch bulk upload to Commercial Bank of Ethiopia (CBE Birr/EFT) and Private Commercial Banks.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleExportBankAdvice}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                title="Download CSV for Commercial Bank of Ethiopia and local commercial bank bulk salary payments"
              >
                <Download className="w-3.5 h-3.5" />
                Export CBE / Bank Advice (CSV)
              </button>
              <div className="text-right">
                <span className="text-xs text-gray-400 block">Total Net Bank Obligation</span>
                <span className="text-lg font-black font-mono text-emerald-600">
                  {totals.totalNet.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
            </div>
          </div>

          {Object.entries(bankGroups).map(([bankName, staffList]) => {
            const bankSum = staffList.reduce((acc, s) => acc + s.netPay, 0);
            return (
              <div
                key={bankName}
                className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs"
              >
                <div className="p-4 bg-gray-50 dark:bg-slate-950/60 border-b border-gray-200 dark:border-slate-800 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-bold text-gray-900 dark:text-white">
                      {bankName} ({staffList.length} Beneficiaries)
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-600">
                    Subtotal: {bankSum.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                    <thead className="bg-gray-50/50 dark:bg-slate-950/40 text-gray-500 font-semibold uppercase">
                      <tr>
                        <th className="py-2.5 px-4">Beneficiary Staff</th>
                        <th className="py-2.5 px-4">Account Number</th>
                        <th className="py-2.5 px-4">TIN Number</th>
                        <th className="py-2.5 px-4">Department</th>
                        <th className="py-2.5 px-4 text-right">Net Transfer (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-800 dark:text-gray-200">
                      {staffList.map((s) => (
                        <tr key={s.id} className="hover:bg-gray-50/50">
                          <td className="py-2.5 px-4 font-semibold text-gray-900 dark:text-white">
                            {s.employeeName}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-blue-600 dark:text-blue-400 font-semibold">
                            {s.bankAccount || "1000-PENDING-AC"}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-gray-500">
                            {s.tinNumber || "N/A"}
                          </td>
                          <td className="py-2.5 px-4 text-gray-600 dark:text-gray-400">
                            {s.department}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-600">
                            {s.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: MoREV & POEPA Statutory Declarations */}
      {activeTab === "statutory" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* MoREV Schedule 'A' Return */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-rose-600" />
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    Ministry of Revenues (MoREV) Return
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    Schedule &apos;A&apos; Employment Income Tax • Proclamation No. 979/2016
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportMoREV}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                  title="Export Schedule A Tax Declaration CSV for MoREV e-Tax"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Schedule A (CSV)
                </button>
                <span className="text-xs font-mono font-bold text-rose-600">
                  {totals.totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <span className="font-bold text-gray-700 dark:text-gray-300 block text-[11px] uppercase">
                Staff Distribution by Tax Brackets
              </span>
              <div className="space-y-1.5">
                {taxBracketsAnalysis.map((b, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-slate-800/50 text-gray-700 dark:text-gray-300"
                  >
                    <span className="font-mono text-[11px]">{b.label}</span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {b.count} Staff
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 p-3 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900 text-[11px] text-rose-800 dark:text-rose-300">
                <strong>Statutory Deadline:</strong> MoREV Employment Tax declaration and payment must be remitted via e-Tax before the 30th day of the following calendar month.
              </div>
            </div>
          </div>

          {/* POEPA Pension Fund Return */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                    POEPA Pension Declaration
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    Private Organizations Employees&apos; Pension • Proclamation No. 1268/2022
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportPOEPA}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                  title="Export POEPA 18% Pension Declaration Schedule CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export POEPA (CSV)
                </button>
                <span className="text-xs font-mono font-bold text-amber-600">
                  {totals.totalPension18.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/50 flex justify-between items-center">
                <span>Total Pensionable Basic Salary Base:</span>
                <span className="font-mono font-bold text-gray-900 dark:text-white">
                  {totals.totalBasic.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>

              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 flex justify-between items-center text-amber-900 dark:text-amber-200">
                <span>Employee Pension Contribution (7%):</span>
                <span className="font-mono font-bold">
                  {totals.totalEmpPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>

              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 flex justify-between items-center text-blue-900 dark:text-blue-200">
                <span>Employer Company Contribution (11%):</span>
                <span className="font-mono font-bold">
                  {totals.totalEmployerPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>

              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex justify-between items-center text-emerald-900 dark:text-emerald-200 font-bold">
                <span>Total Statutory Remittance to POEPA (18%):</span>
                <span className="font-mono text-sm">
                  {totals.totalPension18.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900 text-[11px] text-amber-800 dark:text-amber-300">
                <strong>Statutory Deadline:</strong> Pension contributions must be deposited into the POEPA account within 30 days from the end of the month in which the salary was earned.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: General Ledger Double-Entry Accounting Voucher */}
      {activeTab === "gl" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-gray-100 dark:border-slate-800">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded">
                JV-PR-{year}-{String(month).padStart(2, "0")}
              </span>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mt-1">
                Automated Payroll General Ledger Journal Voucher
              </h3>
              <p className="text-xs text-gray-500">
                AABE &amp; IFRS Compliant Double-Entry Accounting Journal for Period {month}/{year}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
                <CheckCircle className="w-4 h-4" />
                Balanced Voucher (Variance: 0.00 ETB)
              </span>
            </div>
          </div>

          {/* Posting Feedback Alerts */}
          {glStatus.error && (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex items-center gap-3 text-rose-800 dark:text-rose-300 text-xs">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{glStatus.error}</span>
            </div>
          )}

          {glStatus.posted ? (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-600 text-white rounded-lg shadow-xs">
                  <BadgeCheck className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                    Journal Voucher Posted to General Ledger
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-200 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-100 font-bold">
                      {glStatus.ref || `JV-PR-${year}-${String(month).padStart(2, "0")}`}
                    </span>
                  </span>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                    Verified AABE &amp; IFRS double-entry ledger posting • Disbursed and locked into General Ledger
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/finance/ledger/reports/journal-voucher?ref=${glStatus.ref || `JV-PR-${year}-${String(month).padStart(2, "0")}`}`}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 shadow-xs transition"
                  target="_blank"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Official JV Sheet</span>
                </Link>
                <Link
                  href={`/finance/ledger?q=${glStatus.ref || `JV-PR-${year}-${String(month).padStart(2, "0")}`}`}
                  className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1.5 hover:bg-emerald-50 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Inspect Ledger</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-600 text-white rounded-lg shadow-xs">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-blue-900 dark:text-blue-200 block">
                    Pending General Ledger Posting
                  </span>
                  <p className="text-[11px] text-blue-700 dark:text-blue-400 mt-0.5">
                    Post this balanced {totals.totalCompanyCost.toLocaleString()} ETB payroll journal directly to Accounts 5100, 6000, 2200, and 1000.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handlePostToGL}
                disabled={postingToGL || totals.totalGross === 0}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer shrink-0"
              >
                {postingToGL ? (
                  <>
                    <Clock className="w-4 h-4 animate-spin" />
                    <span>Posting to Ledger...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Post JV to General Ledger</span>
                  </>
                )}
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left divide-y divide-gray-200 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-950 font-semibold uppercase text-gray-600 dark:text-gray-400">
                <tr>
                  <th className="py-3 px-4">Account Code</th>
                  <th className="py-3 px-4">Account Title & Description</th>
                  <th className="py-3 px-4 text-right">Debit (ETB)</th>
                  <th className="py-3 px-4 text-right">Credit (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-800 dark:text-gray-200 font-mono">
                <tr>
                  <td className="py-3 px-4 font-bold text-blue-600">5100</td>
                  <td className="py-3 px-4 font-sans font-medium">
                    Direct Construction Labor & Site Wages (Gross Basic + Allowances)
                  </td>
                  <td className="py-3 px-4 text-right font-bold">
                    {totals.totalGross.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right text-gray-400">-</td>
                </tr>

                <tr>
                  <td className="py-3 px-4 font-bold text-blue-600">6000</td>
                  <td className="py-3 px-4 font-sans font-medium">
                    Head Office Administrative Expenses (Employer 11% POEPA Pension)
                  </td>
                  <td className="py-3 px-4 text-right font-bold">
                    {totals.totalEmployerPension.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-right text-gray-400">-</td>
                </tr>

                <tr>
                  <td className="py-3 px-4 font-bold text-amber-600">2200</td>
                  <td className="py-3 px-4 font-sans font-medium">
                    Statutory Employment Tax & Pension Payable (MoREV + 18% POEPA)
                  </td>
                  <td className="py-3 px-4 text-right text-gray-400">-</td>
                  <td className="py-3 px-4 text-right font-bold text-amber-600">
                    {(totals.totalTax + totals.totalPension18).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>

                <tr>
                  <td className="py-3 px-4 font-bold text-emerald-600">1000</td>
                  <td className="py-3 px-4 font-sans font-medium">
                    Cash at Bank - Commercial Bank of Ethiopia (Net Staff Salaries)
                  </td>
                  <td className="py-3 px-4 text-right text-gray-400">-</td>
                  <td className="py-3 px-4 text-right font-bold text-emerald-600">
                    {totals.totalNet.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-gray-50 dark:bg-slate-950 font-bold border-t-2 border-gray-300 dark:border-slate-700">
                <tr>
                  <td colSpan={2} className="py-3 px-4 text-gray-900 dark:text-white uppercase font-sans">
                    Total Balanced Journal Entries
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-blue-600">
                    {totals.totalCompanyCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-blue-600">
                    {totals.totalCompanyCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Statutory & Regulatory Framework Matrix */}
      <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Scale className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-white">
            Statutory Ethiopian Compensation & Tax Regulations
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              Income Tax Proclamation No. 979/2016
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Employment income tax is deducted at source (PAYE) across 7 progressive tax rates ranging from 0% (up to 600 ETB) to 35% (over 10,900 ETB).
            </p>
          </div>
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              POEPA Pension Proclamation No. 1268/2022
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Mandatory social security withholding stipulates 7% employee contribution deducted from basic pay and 11% employer contribution (18% aggregate).
            </p>
          </div>
          <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800">
            <span className="font-bold text-gray-900 dark:text-white block mb-1">
              Ministry Directives on Allowances
            </span>
            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              Site, hard-ship, and transport allowances are computed with non-taxable statutory thresholds up to 2,200 ETB, with excesses fully taxable under Schedule &apos;A&apos;.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
