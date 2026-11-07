"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  DollarSign,
  Scale,
  Calendar,
  CreditCard,
  Building2,
  Clock,
  Printer,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ArrowRightLeft,
  Award,
  ShieldCheck,
  TrendingUp,
  Search,
  Filter,
  Download,
  Eye,
  Banknote,
  Landmark,
  BadgeCheck,
  ChevronRight,
  UserCheck,
  Users,
  ExternalLink,
} from "lucide-react";
import {
  EmployeeFinanceDossierModal,
  EmployeeFinanceDossierData,
} from "@/components/finance/EmployeeFinanceDossierModal";

export type PayrollProfileListItem = EmployeeFinanceDossierData & {
  ytdGross: number;
  ytdTax: number;
  ytdPension: number;
  ytdNet: number;
  payrollCount: number;
  totalLoanBalance: number;
  activeLoansCount: number;
  monthlyInstallmentTotal: number;
  promotionsCount: number;
  transfersCount: number;
  annualLeaveBalance: number;
};

interface PayrollProfilesClientViewProps {
  employees: PayrollProfileListItem[];
  companySetting?: any;
  departments: Array<{ code: string; name: string; nameAmharic: string | null }>;
  divisions: Array<{ code: string; name: string; nameAmharic: string | null }>;
}

export function PayrollProfilesClientView({
  employees,
  companySetting,
  departments,
  divisions,
}: PayrollProfilesClientViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [selectedDiv, setSelectedDiv] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [loanFilter, setLoanFilter] = useState<"ALL" | "WITH_LOANS" | "DEBT_FREE">("ALL");

  // Selected Employee for Full Dossier Modal
  const [activeDossierEmployee, setActiveDossierEmployee] =
    useState<EmployeeFinanceDossierData | null>(null);

  // Filtered List
  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      if (selectedStatus !== "ALL" && e.status !== selectedStatus) return false;
      if (selectedDept !== "ALL" && e.department !== selectedDept) return false;
      if (selectedDiv !== "ALL" && e.division !== selectedDiv) return false;
      if (loanFilter === "WITH_LOANS" && e.totalLoanBalance <= 0) return false;
      if (loanFilter === "DEBT_FREE" && e.totalLoanBalance > 0) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const codeMatch = e.employeeCode.toLowerCase().includes(q);
        const nameMatch = `${e.firstName} ${e.lastName}`.toLowerCase().includes(q);
        const amharicMatch = (e.nameAmharic || "").toLowerCase().includes(q);
        const tinMatch = (e.tinNumber || "").toLowerCase().includes(q);
        const bankMatch = (e.bankAccount || "").toLowerCase().includes(q);
        const posMatch = e.position.toLowerCase().includes(q);
        const projMatch = (e.projectName || "").toLowerCase().includes(q);

        return (
          codeMatch ||
          nameMatch ||
          amharicMatch ||
          tinMatch ||
          bankMatch ||
          posMatch ||
          projMatch
        );
      }

      return true;
    });
  }, [employees, selectedStatus, selectedDept, selectedDiv, loanFilter, searchQuery]);

  // Executive Rollup Statistics
  const stats = useMemo(() => {
    let totalMonthlyBasic = 0;
    let totalOutstandingLoans = 0;
    let totalActiveLoans = 0;
    let totalMonthlyLoanDeductions = 0;
    let totalYtdGross = 0;
    let totalYtdTax = 0;
    let totalYtdPension = 0;

    employees.forEach((e) => {
      if (e.status === "ACTIVE") {
        totalMonthlyBasic += e.basicSalary;
      }
      totalOutstandingLoans += e.totalLoanBalance;
      totalActiveLoans += e.activeLoansCount;
      totalMonthlyLoanDeductions += e.monthlyInstallmentTotal;
      totalYtdGross += e.ytdGross;
      totalYtdTax += e.ytdTax;
      totalYtdPension += e.ytdPension;
    });

    const monthlyEmpPension = totalMonthlyBasic * 0.07;
    const monthlyOrgPension = totalMonthlyBasic * 0.11;
    const monthlyTotalPension = totalMonthlyBasic * 0.18;

    return {
      activeCount: employees.filter((e) => e.status === "ACTIVE").length,
      totalCount: employees.length,
      totalMonthlyBasic,
      monthlyEmpPension,
      monthlyOrgPension,
      monthlyTotalPension,
      totalOutstandingLoans,
      totalActiveLoans,
      totalMonthlyLoanDeductions,
      totalYtdGross,
      totalYtdTax,
      totalYtdPension,
    };
  }, [employees]);

  // CSV Export for Finance & Audit
  const handleExportRosterCSV = () => {
    const headers = [
      "Employee_Code",
      "Full_Name",
      "Amharic_Name",
      "Department",
      "Division",
      "Position",
      "Status",
      "Hire_Date",
      "Basic_Salary_ETB",
      "Bank_Account",
      "MoREV_TIN",
      "POEPA_Pension_ID",
      "YTD_Gross_ETB",
      "YTD_Income_Tax_ETB",
      "YTD_Pension_7_ETB",
      "YTD_Net_Disbursed_ETB",
      "Outstanding_Loans_ETB",
      "Monthly_Loan_Deduction_ETB",
    ];

    const rows = filteredEmployees.map((e) => [
      `"${e.employeeCode}"`,
      `"${e.firstName} ${e.lastName}"`,
      `"${e.nameAmharic || ""}"`,
      `"${e.department}"`,
      `"${e.division || ""}"`,
      `"${e.position}"`,
      `"${e.status}"`,
      `"${new Date(e.hireDate).toLocaleDateString()}"`,
      e.basicSalary,
      `"${e.bankAccount || ""}"`,
      `"${e.tinNumber || ""}"`,
      `"${e.pensionId || ""}"`,
      e.ytdGross,
      e.ytdTax,
      e.ytdPension,
      e.ytdNet,
      e.totalLoanBalance,
      e.monthlyInstallmentTotal,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `FINANCE_EMPLOYEE_PAYROLL_PROFILES_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1">
            <DollarSign className="w-3.5 h-3.5" />
            Finance &amp; Treasury • Statutory Compensation Control Hub
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            Staff History &amp; Payroll Profiles
            <span className="text-xs font-medium bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
              Form Model FIN-EMP-01
            </span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
            የሰራተኞች ሙሉ የክፍያና የስራ ታሪክ መዝገብ • Comprehensive staff remuneration records, statutory MoREV tax brackets, POEPA 18% pension, loan liabilities, career promotions, and bank transfer credentials.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleExportRosterCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            title="Export Finance Payroll Master Register"
          >
            <Download className="w-3.5 h-3.5 text-blue-500" />
            <span>Export Roster CSV</span>
          </button>

          <Link
            href="/hr/payroll"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg shadow-xs transition"
          >
            <Banknote className="w-4 h-4" />
            <span>Monthly Payroll Run</span>
          </Link>
        </div>
      </div>

      {/* 4 Executive Finance KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Monthly Wage Bill */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Monthly Basic Wage Bill
            </p>
            <h3 className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
              {stats.totalMonthlyBasic.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              <UserCheck className="w-3.5 h-3.5" />
              <span>{stats.activeCount} Active Employees</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Monthly POEPA Pension Reserve */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Monthly POEPA 18% Pension
            </p>
            <h3 className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">
              {stats.monthlyTotalPension.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-slate-500 font-mono">
              <span>Emp 7%: {stats.monthlyEmpPension.toFixed(0)} | Org 11%: {stats.monthlyOrgPension.toFixed(0)}</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Staff Loan Liabilities */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Outstanding Staff Loans
            </p>
            <h3 className="text-xl font-bold font-mono text-purple-600 dark:text-purple-400 mt-1">
              {stats.totalOutstandingLoans.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-purple-600 dark:text-purple-400 font-semibold">
              <Scale className="w-3.5 h-3.5" />
              <span>
                {stats.totalActiveLoans} Active Loans • {stats.totalMonthlyLoanDeductions.toLocaleString()} ETB/mo
              </span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Cumulative YTD Net Pay Disbursed */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              YTD Gross Disbursed to Staff
            </p>
            <h3 className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400 mt-1">
              {stats.totalYtdGross.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-blue-600 dark:text-blue-400 font-medium">
              <Building2 className="w-3.5 h-3.5" />
              <span>YTD MoREV Tax: {stats.totalYtdTax.toLocaleString()} ETB</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <Banknote className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex-1 min-w-[260px] relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, employee code, MoREV TIN, bank account, position..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Department Filter */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.code} value={d.name}>
                {d.code} - {d.name}
              </option>
            ))}
          </select>

          {/* Division Filter */}
          <select
            value={selectedDiv}
            onChange={(e) => setSelectedDiv(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          >
            <option value="ALL">All Divisions</option>
            {divisions.map((div) => (
              <option key={div.code} value={div.name}>
                {div.code} - {div.name}
              </option>
            ))}
          </select>

          {/* Loan Filter */}
          <select
            value={loanFilter}
            onChange={(e) => setLoanFilter(e.target.value as any)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          >
            <option value="ALL">All Loan Statuses</option>
            <option value="WITH_LOANS">With Active Loans</option>
            <option value="DEBT_FREE">Debt-Free Only</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Staff</option>
            <option value="TERMINATED">Terminated</option>
          </select>
        </div>
      </div>

      {/* Master Profiles Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" />
              <span>Finance Staff Compensation &amp; Payroll Register ({filteredEmployees.length})</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Click &quot;Open Dossier&quot; on any row to view complete remuneration, 7-bracket tax, career promotions, and loan repayment details.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-500">
            {filteredEmployees.length} of {employees.length} Staff
          </span>
        </div>

        {filteredEmployees.length === 0 ? (
          <div className="p-8 text-center text-slate-400 italic text-xs">
            No employee records match the active search filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left divide-y divide-slate-100 dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px] font-semibold">
                <tr>
                  <th className="py-3 px-4">Staff Code</th>
                  <th className="py-3 px-4">Employee Name</th>
                  <th className="py-3 px-4">Department &amp; Position</th>
                  <th className="py-3 px-4">Bank Account &amp; TIN</th>
                  <th className="py-3 px-4 text-right">Basic Monthly</th>
                  <th className="py-3 px-4 text-right">YTD Gross</th>
                  <th className="py-3 px-4 text-right text-purple-600">Loan Debt</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                {filteredEmployees.map((emp) => {
                  return (
                    <tr
                      key={emp.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-850/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        <Link
                          href={`/hr/employee/${emp.id}`}
                          className="hover:text-blue-600 dark:hover:text-blue-400 underline decoration-slate-300"
                        >
                          {emp.employeeCode}
                        </Link>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {emp.firstName} {emp.lastName}
                        </div>
                        {emp.nameAmharic && (
                          <div className="text-[11px] text-slate-500 font-serif">
                            {emp.nameAmharic}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[200px]">
                          {emp.position}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                          {emp.department}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px]">
                        <div className="text-slate-900 dark:text-white font-semibold">
                          {emp.bankAccount || "No Account"}
                        </div>
                        <div className="text-slate-400 text-[10px]">
                          TIN: {emp.tinNumber || "0048192841"}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {emp.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-medium text-slate-900 dark:text-white">
                        {emp.ytdGross.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </td>

                      <td className="py-3 px-4 text-right font-mono">
                        {emp.totalLoanBalance > 0 ? (
                          <div className="font-bold text-purple-600 dark:text-purple-400">
                            {emp.totalLoanBalance.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}{" "}
                            ETB
                          </div>
                        ) : (
                          <span className="text-slate-400 font-normal">-</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            emp.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                          }`}
                        >
                          {emp.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActiveDossierEmployee(emp)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors shadow-2xs"
                            title="Open Full Detail Finance Dossier"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Dossier</span>
                          </button>

                          <Link
                            href={`/hr/employee/${emp.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            title="Go to Employee File"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Full Detail Finance Dossier Modal */}
      {activeDossierEmployee && (
        <EmployeeFinanceDossierModal
          isOpen={!!activeDossierEmployee}
          onClose={() => setActiveDossierEmployee(null)}
          data={activeDossierEmployee}
          companySetting={companySetting}
        />
      )}
    </div>
  );
}
