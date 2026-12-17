"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Calendar,
  Download,
  FileSpreadsheet,
  FolderKanban,
  MapPin,
  Printer,
  RotateCcw,
  Users,
} from "lucide-react";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { CompanyLetterhead } from "@/components/common/CompanyLetterhead";
import {
  ETHIOPIAN_PAYROLL_MONTHS,
  ETHIOPIAN_PAYROLL_YEARS,
  formatBilingualPayrollPeriod,
  getEthiopianPayrollMonthName,
} from "@/lib/ethiopianCalendar";
import { formatBirrInWordsEn } from "@/lib/amountInWords";
import {
  PayrollCompanyInfo,
  PayrollProjectOption,
  SerializedPayrollRecord,
  formatEtb,
  getPayrollLineBreakdown,
} from "../types";

interface EthiopianPayrollReportPanelProps {
  month: number;
  year: number;
  onPeriodChange: (m: number, y: number) => void;
  records: SerializedPayrollRecord[];
  locations: string[];
  departments: string[];
  projects: PayrollProjectOption[];
  locationFilter: string;
  departmentFilter: string;
  projectFilter: string;
  employmentTypeFilter: string;
  onLocationChange: (v: string) => void;
  onDepartmentChange: (v: string) => void;
  onProjectChange: (v: string) => void;
  onEmploymentTypeChange: (v: string) => void;
  onResetFilters: () => void;
  companyInfo?: PayrollCompanyInfo;
}

type GroupDimension = "department" | "location" | "project";

export function EthiopianPayrollReportPanel({
  month,
  year,
  onPeriodChange,
  records,
  locations,
  departments,
  projects,
  locationFilter,
  departmentFilter,
  projectFilter,
  employmentTypeFilter,
  onLocationChange,
  onDepartmentChange,
  onProjectChange,
  onEmploymentTypeChange,
  onResetFilters,
  companyInfo,
}: EthiopianPayrollReportPanelProps) {
  const [groupBy, setGroupBy] = useState<GroupDimension>("department");

  const periodInfo = useMemo(
    () => formatBilingualPayrollPeriod(month, year),
    [month, year]
  );

  // Compute summary totals for the active filtered dataset
  const totals = useMemo(() => {
    return records.reduce(
      (acc, rec) => {
        const b = getPayrollLineBreakdown(rec);
        acc.basic += b.basic;
        acc.allowances += b.allowances;
        acc.nonTaxablePerDiem += b.nonTaxablePerDiem;
        acc.taxableIncome += b.taxableIncome;
        acc.gross += b.grossEarnings;
        acc.tax += b.incomeTax;
        acc.empPension += b.empPension;
        acc.empyrPension += b.empyrPension;
        acc.loan += b.loanDeduction;
        acc.totalDeductions += b.totalDeductions;
        acc.net += b.netPay;
        return acc;
      },
      {
        basic: 0,
        allowances: 0,
        nonTaxablePerDiem: 0,
        taxableIncome: 0,
        gross: 0,
        tax: 0,
        empPension: 0,
        empyrPension: 0,
        loan: 0,
        totalDeductions: 0,
        net: 0,
      }
    );
  }, [records]);

  // Aggregate summary rows by chosen dimension (Department, Location, or Optional Project)
  const groupedSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        label: string;
        count: number;
        basic: number;
        gross: number;
        tax: number;
        pension18: number;
        net: number;
      }
    >();

    for (const rec of records) {
      const b = getPayrollLineBreakdown(rec);
      const key =
        groupBy === "location"
          ? rec.location || "Head Office"
          : groupBy === "project"
          ? rec.projectName || "No Project / Head Office"
          : rec.department || "Unassigned";

      const cur = map.get(key) || {
        label: key,
        count: 0,
        basic: 0,
        gross: 0,
        tax: 0,
        pension18: 0,
        net: 0,
      };
      cur.count += 1;
      cur.basic += b.basic;
      cur.gross += b.grossEarnings;
      cur.tax += b.incomeTax;
      cur.pension18 += b.empPension + b.empyrPension;
      cur.net += b.netPay;
      map.set(key, cur);
    }

    return Array.from(map.values()).sort((a, b) => b.net - a.net);
  }, [records, groupBy]);

  const handleExportReportCsv = () => {
    const headers = [
      "No.",
      "Employee Code",
      "Full Name",
      "TIN",
      "Department",
      "Location",
      "Project",
      "Basic Salary (ETB)",
      "Allowances (ETB)",
      "Field Per Diem Exempt (ETB)",
      "Gross Earnings (ETB)",
      "Taxable Income (ETB)",
      "Income Tax PAYE (ETB)",
      "Employee Pension 7% (ETB)",
      "Loan / Advances (ETB)",
      "Total Deductions (ETB)",
      "Net Salary Payable (ETB)",
      "Employer Pension 11% (ETB)",
      "Status",
    ];

    const rows = records.map((rec, idx) => {
      const b = getPayrollLineBreakdown(rec);
      return [
        idx + 1,
        `"${rec.employeeCode}"`,
        `"${rec.employeeName.replace(/"/g, '""')}"`,
        `"${rec.tinNumber || ""}"`,
        `"${rec.department}"`,
        `"${rec.location || ""}"`,
        `"${rec.projectName || "No Project / Head Office"}"`,
        b.basic.toFixed(2),
        b.allowances.toFixed(2),
        b.nonTaxablePerDiem.toFixed(2),
        b.grossEarnings.toFixed(2),
        b.taxableIncome.toFixed(2),
        b.incomeTax.toFixed(2),
        b.empPension.toFixed(2),
        b.loanDeduction.toFixed(2),
        b.totalDeductions.toFixed(2),
        b.netPay.toFixed(2),
        b.empyrPension.toFixed(2),
        `"${rec.status}"`,
      ].join(",");
    });

    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ETH_PAYROLL_REPORT_${year}_${String(month).padStart(2, "0")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const of014Href = useMemo(() => {
    const qs = new URLSearchParams({
      month: String(month),
      year: String(year),
    });
    if (locationFilter !== "ALL") qs.set("location", locationFilter);
    if (departmentFilter !== "ALL") qs.set("department", departmentFilter);
    if (projectFilter !== "ALL") qs.set("project", projectFilter);
    return `/hr/payroll/reports/of-014?${qs.toString()}`;
  }, [month, year, locationFilter, departmentFilter, projectFilter]);

  const hasFilters =
    locationFilter !== "ALL" ||
    departmentFilter !== "ALL" ||
    projectFilter !== "ALL" ||
    employmentTypeFilter !== "ALL";

  const activeScopeSummary = [
    locationFilter !== "ALL" ? `Location: ${locationFilter}` : "All Locations",
    departmentFilter !== "ALL" ? `Department: ${departmentFilter}` : "All Departments",
    projectFilter === "UNASSIGNED"
      ? "Project: None / Head Office"
      : projectFilter !== "ALL"
      ? `Project: ${projectFilter}`
      : "Project: Optional (All)",
  ].join(" • ");

  return (
    <div className="space-y-5">
      {/* Report Configuration & Multi-Criteria Filter Bar */}
      <div className="print:hidden p-5 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Ethiopian Statutory Payroll Sheet (የወር ደመወዝ ክፍያ መዝገብ)
            </span>
            <h2 className="text-base font-black text-gray-900 dark:text-white mt-1">
              Payroll Reporting Studio — {getEthiopianPayrollMonthName(month)} {year} ዓ.ም
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Filter and generate reports by Location, Department, Project (Optional), and Payroll Period.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl hover:bg-rose-100 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={handleExportReportCsv}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <Link
              href={of014Href}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              OF-014 Styled Excel
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report
            </button>
          </div>
        </div>

        {/* 5 Clean Searchable Filters: Month, Year, Location, Department, Optional Project */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-gray-100 dark:border-slate-800">
          <div>
            <label className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
              <Calendar className="w-3 h-3 text-blue-600" />
              Month (ወር)
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              allowCustom={false}
              searchPlaceholder="Search month..."
              value={String(month)}
              onChange={(val) => onPeriodChange(parseInt(val, 10), year)}
              options={ETHIOPIAN_PAYROLL_MONTHS.map((m) => ({
                value: String(m.id),
                label: `${m.nameAm} (${m.nameEn})`,
              }))}
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
              <Calendar className="w-3 h-3 text-blue-600" />
              Year (ዓ.ም)
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              allowCustom={false}
              searchPlaceholder="Search year..."
              value={String(year)}
              onChange={(val) => onPeriodChange(month, parseInt(val, 10))}
              options={ETHIOPIAN_PAYROLL_YEARS.map((y) => ({
                value: String(y.year),
                label: `${y.year} ዓ.ም`,
              }))}
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
              <MapPin className="w-3 h-3 text-emerald-600" />
              Location (ሳይት)
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              allowCustom={false}
              searchPlaceholder="Search location..."
              value={locationFilter}
              onChange={(val) => onLocationChange(val || "ALL")}
              options={[
                { value: "ALL", label: `All Locations (${locations.length})` },
                ...locations.map((loc) => ({ value: loc, label: loc })),
              ]}
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
              <Building2 className="w-3 h-3 text-indigo-600" />
              Department (ክፍል)
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              allowCustom={false}
              searchPlaceholder="Search department..."
              value={departmentFilter}
              onChange={(val) => onDepartmentChange(val || "ALL")}
              options={[
                { value: "ALL", label: `All Departments (${departments.length})` },
                ...departments.map((d) => ({ value: d, label: d })),
              ]}
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
              <FolderKanban className="w-3 h-3 text-amber-600" />
              Project (Optional)
            </label>
            <SearchableSelect
              size="sm"
              clearable={false}
              allowCustom={false}
              searchPlaceholder="Search project (optional)..."
              value={projectFilter}
              onChange={(val) => onProjectChange(val || "ALL")}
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
        </div>

        {/* Classification & Grouping Switchers */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-gray-500 mr-1">Staff Category:</span>
            {[
              { id: "ALL", label: "All" },
              { id: "PERMANENT", label: "Permanent (ቋሚ)" },
              { id: "CONTRACT", label: "Contract (ውል)" },
              { id: "DAILY_LABOR", label: "Daily Labor (ቀን ሠራተኛ)" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onEmploymentTypeChange(item.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                  employmentTypeFilter === item.id
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-gray-500">Summary Group:</span>
            {(["department", "location", "project"] as GroupDimension[]).map((dim) => (
              <button
                key={dim}
                type="button"
                onClick={() => setGroupBy(dim)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize cursor-pointer transition ${
                  groupBy === dim
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                    : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300"
                }`}
              >
                {dim}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grouped Distribution Summary Table (Screen) */}
      {groupedSummary.length > 0 && (
        <div className="print:hidden bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="px-4 py-2.5 bg-gray-50 dark:bg-slate-950 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-600" />
              Cost Summary by {groupBy.charAt(0).toUpperCase() + groupBy.slice(1)} ({groupedSummary.length})
            </span>
            <span className="text-[11px] text-gray-500 font-mono">
              {records.length} Matching Staff Records
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
              <thead className="bg-gray-50/70 dark:bg-slate-950/60 text-gray-500 uppercase text-[10px]">
                <tr>
                  <th className="py-2 px-4">{groupBy}</th>
                  <th className="py-2 px-3 text-center">Staff</th>
                  <th className="py-2 px-3 text-right">Basic Total</th>
                  <th className="py-2 px-3 text-right">Gross Earnings</th>
                  <th className="py-2 px-3 text-right text-rose-600">Income Tax</th>
                  <th className="py-2 px-3 text-right text-amber-600">POEPA 18%</th>
                  <th className="py-2 px-4 text-right text-emerald-600">Net Payable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 font-mono">
                {groupedSummary.map((g) => (
                  <tr key={g.label} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-4 font-sans font-semibold text-gray-900 dark:text-white">
                      {g.label}
                    </td>
                    <td className="py-2 px-3 text-center">{g.count}</td>
                    <td className="py-2 px-3 text-right">{formatEtb(g.basic)}</td>
                    <td className="py-2 px-3 text-right">{formatEtb(g.gross)}</td>
                    <td className="py-2 px-3 text-right text-rose-600">{formatEtb(g.tax)}</td>
                    <td className="py-2 px-3 text-right text-amber-600">{formatEtb(g.pension18)}</td>
                    <td className="py-2 px-4 text-right font-bold text-emerald-600">
                      {formatEtb(g.net)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Official Ethiopian Payroll Sheet */}
      <div className="bg-white text-black p-5 sm:p-7 rounded-2xl border border-slate-200 shadow-sm print:border-none print:shadow-none print:p-0 space-y-5">
        <CompanyLetterhead
          referenceNo={`PR-${year}-${String(month).padStart(2, "0")}`}
          dateEt={periodInfo.fullBilingual || `${getEthiopianPayrollMonthName(month)} ${year} ዓ.ም`}
          settings={
            companyInfo
              ? {
                  companyNameEn: companyInfo.nameEn,
                  companyNameAm: companyInfo.nameAm,
                  tinNumber: companyInfo.tinNumber,
                  address: companyInfo.address,
                  phone: companyInfo.phone,
                  logoUrl: companyInfo.logoUrl,
                }
              : undefined
          }
          className="print:shadow-none print:border-none p-0! border-none! shadow-none!"
        >
          <div className="space-y-4 text-xs">
            <div className="text-center border-y border-slate-300 py-2">
              <h3 className="text-sm font-black uppercase tracking-wide text-slate-900">
                ETHIOPIAN MONTHLY STAFF PAYROLL REPORT (የወር ደመወዝ መክፈያ ዝርዝር)
              </h3>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Period: <strong>{periodInfo.fullBilingual || `${getEthiopianPayrollMonthName(month)} ${year} ዓ.ም`}</strong> &bull; Scope: <strong>{activeScopeSummary}</strong>
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse border border-slate-300">
                <thead className="bg-slate-100 text-slate-800 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="border border-slate-300 py-2 px-1.5 text-center">#</th>
                    <th className="border border-slate-300 py-2 px-2 text-left">Staff &amp; TIN</th>
                    <th className="border border-slate-300 py-2 px-2 text-left">Location / Dept / Project</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Basic Salary</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Allowances</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Per Diem (Exempt)</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Gross Pay</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Taxable Income</th>
                    <th className="border border-slate-300 py-2 px-2 text-right text-rose-700">Income Tax</th>
                    <th className="border border-slate-300 py-2 px-2 text-right text-amber-700">Pension 7%</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Loan / Ded.</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Total Ded.</th>
                    <th className="border border-slate-300 py-2 px-2 text-right text-emerald-800">Net Salary</th>
                    <th className="border border-slate-300 py-2 px-2 text-right">Empr. 11%</th>
                    <th className="border border-slate-300 py-2 px-2 text-center">Sign</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={15} className="border border-slate-300 py-10 text-center text-slate-500 italic">
                        No payroll records match the selected Location, Department, Project, and Period filters.
                      </td>
                    </tr>
                  ) : (
                    records.map((rec, idx) => {
                      const b = getPayrollLineBreakdown(rec);
                      return (
                        <tr key={rec.id} className="hover:bg-slate-50">
                          <td className="border border-slate-300 py-1.5 px-1.5 text-center font-mono">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2">
                            <div className="font-bold text-slate-900">{rec.employeeName}</div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {rec.employeeCode}
                              {rec.tinNumber ? ` • TIN ${rec.tinNumber}` : ""}
                            </div>
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2">
                            <div className="font-medium text-slate-800">{rec.department}</div>
                            <div className="text-[10px] text-slate-500">
                              {rec.location || "Head Office"}
                              {rec.projectName ? ` • ${rec.projectName}` : ""}
                            </div>
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono">
                            {formatEtb(b.basic)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono">
                            {formatEtb(b.allowances)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono text-emerald-700">
                            {formatEtb(b.nonTaxablePerDiem)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono font-semibold">
                            {formatEtb(b.grossEarnings)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono">
                            {formatEtb(b.taxableIncome)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono text-rose-700">
                            {formatEtb(b.incomeTax)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono text-amber-700">
                            {rec.isPensionExempt ? "0.00 (Ex)" : formatEtb(b.empPension)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono">
                            {formatEtb(b.loanDeduction)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono font-semibold">
                            {formatEtb(b.totalDeductions)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono font-black text-emerald-800 bg-emerald-50/40">
                            {formatEtb(b.netPay)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-right font-mono text-slate-600">
                            {formatEtb(b.empyrPension)}
                          </td>
                          <td className="border border-slate-300 py-1.5 px-2 text-center text-slate-400">
                            ________
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {records.length > 0 && (
                  <tfoot className="bg-slate-100 font-bold font-mono text-[11px]">
                    <tr>
                      <td colSpan={3} className="border border-slate-300 py-2 px-2 font-sans uppercase text-right">
                        Grand Totals ({records.length} Staff):
                      </td>
                      <td className="border border-slate-300 py-2 px-2 text-right">{formatEtb(totals.basic)}</td>
                      <td className="border border-slate-300 py-2 px-2 text-right">{formatEtb(totals.allowances)}</td>
                      <td className="border border-slate-300 py-2 px-2 text-right text-emerald-700">{formatEtb(totals.nonTaxablePerDiem)}</td>
                      <td className="border border-slate-300 py-2 px-2 text-right">{formatEtb(totals.gross)}</td>
                      <td className="border border-slate-300 py-2 px-2 text-right">{formatEtb(totals.taxableIncome)}</td>
                      <td className="border border-slate-300 py-2 px-2 text-right text-rose-700">{formatEtb(totals.tax)}</td>
                      <td className="border border-slate-300 py-2 px-2 text-right text-amber-700">{formatEtb(totals.empPension)}</td>
                      <td className="border border-slate-300 py-2 px-2 text-right">{formatEtb(totals.loan)}</td>
                      <td className="border border-slate-300 py-2 px-2 text-right">{formatEtb(totals.totalDeductions)}</td>
                      <td className="border border-slate-300 py-2 px-2 text-right text-emerald-800 bg-emerald-100/60">
                        {formatEtb(totals.net)}
                      </td>
                      <td className="border border-slate-300 py-2 px-2 text-right">{formatEtb(totals.empyrPension)}</td>
                      <td className="border border-slate-300 py-2 px-2" />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {records.length > 0 && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  <strong>Net Amount in Words:</strong> {formatBirrInWordsEn(totals.net)}
                </span>
                <span className="font-mono text-slate-600">
                  Total Employer Cost (Gross + 11% POEPA):{" "}
                  <strong>{formatEtb(totals.gross + totals.empyrPension)} ETB</strong>
                </span>
              </div>
            )}

            {/* 4-Tier Ethiopian Authorization Footer */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-300 text-[11px]">
              {[
                { title: "Prepared By (አዘጋጅ)", role: "HR Payroll Specialist" },
                { title: "Checked By (መርማሪ)", role: "Senior HR Officer" },
                { title: "Verified By (አረጋጋጭ)", role: "HR / Finance Manager" },
                { title: "Approved By (አጽዳቂ)", role: "General Manager" },
              ].map((sig) => (
                <div key={sig.title} className="space-y-4">
                  <div className="font-bold text-slate-800">{sig.title}</div>
                  <div className="border-b border-slate-400 pt-4" />
                  <div className="text-[10px] text-slate-500 flex justify-between">
                    <span>{sig.role}</span>
                    <span>Date: ________</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CompanyLetterhead>
      </div>
    </div>
  );
}
