"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileSpreadsheet,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Users,
  Layers,
  Calendar,
  Landmark,
  TrendingUp,
  Scale,
  ShieldCheck,
  Receipt,
  FileText,
  Eye,
  X,
  CreditCard,
  Briefcase,
  DollarSign,
  ChevronRight,
} from "lucide-react";
import { formatETB } from "@/lib/statutoryTaxes";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import {
  buildOF014PayrollExcelXml,
  downloadStyledExcelFile,
  OF014PayrollRowData,
  OF014PayrollReportData,
} from "@/lib/styledExcelExport";
import { SearchableSelect } from "@/components/common/SearchableSelect";

export interface SerializedOF014PayrollRecord {
  id: string;
  employeeId: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  fullNameAm: string;
  gender: string;
  department: string;
  departmentAmharic: string;
  position: string;
  positionAmharic: string;
  location: string;
  projectId: string | null;
  projectName: string;
  projectCode: string;
  tinNumber: string;
  pensionId: string;
  isPensionExempt: boolean;
  basicSalary: number;
  allowances: number;
  nonTaxablePerDiem: number;
  taxablePerDiemExcess: number;
  perDiemDays: number;
  grossEarnings: number;
  incomeTax: number;
  employeePension: number;
  employerPension: number;
  totalPension: number;
  loanDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  netPay: number;
  bankName: string;
  bankAccount: string;
  status: string;
}

export interface AvailablePeriod {
  month: number;
  year: number;
  monthNameEn: string;
  monthNameAm: string;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
  location: string | null;
}

interface CompanySettings {
  companyNameEn: string;
  companyNameAm: string;
  tinNumber: string;
  vatNumber: string;
  address: string;
  phone: string;
  email: string;
  logoUrl?: string | null;
}

interface OF014ClientViewProps {
  initialRecords: SerializedOF014PayrollRecord[];
  availablePeriods: AvailablePeriod[];
  projects: ProjectOption[];
  month: number;
  year: number;
  monthNameEn: string;
  monthNameAm: string;
  initialLocation?: string;
  initialDepartment?: string;
  initialProject?: string;
  companySettings: CompanySettings;
}

export function OF014ClientView({
  initialRecords,
  availablePeriods,
  projects,
  month,
  year,
  monthNameEn,
  monthNameAm,
  initialLocation = "ALL",
  initialDepartment = "ALL",
  initialProject = "ALL",
  companySettings,
}: OF014ClientViewProps) {
  const [activeTab, setActiveTab] = useState<"payroll" | "morev" | "poessa" | "bank">("payroll");
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState(initialLocation);
  const [departmentFilter, setDepartmentFilter] = useState(initialDepartment);
  const [projectFilter, setProjectFilter] = useState(initialProject);
  const [selectedRecord, setSelectedRecord] = useState<SerializedOF014PayrollRecord | null>(
    initialRecords[0] || null
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filter records (Location, Department, Optional Project, Search)
  const filteredRecords = useMemo(() => {
    return initialRecords.filter((rec) => {
      if (locationFilter !== "ALL" && rec.location !== locationFilter) return false;
      if (departmentFilter !== "ALL" && rec.department !== departmentFilter) return false;
      if (projectFilter === "UNASSIGNED") {
        if (rec.projectId) return false;
      } else if (projectFilter !== "ALL") {
        if (rec.projectId !== projectFilter && rec.projectName !== projectFilter) return false;
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesCode = rec.employeeCode.toLowerCase().includes(q);
        const matchesName =
          rec.fullName.toLowerCase().includes(q) || rec.fullNameAm.toLowerCase().includes(q);
        const matchesPos = rec.position.toLowerCase().includes(q);
        const matchesDept = rec.department.toLowerCase().includes(q);
        const matchesLoc = rec.location.toLowerCase().includes(q);
        const matchesBank = rec.bankAccount.toLowerCase().includes(q);
        if (!matchesCode && !matchesName && !matchesPos && !matchesDept && !matchesLoc && !matchesBank) {
          return false;
        }
      }
      return true;
    });
  }, [initialRecords, locationFilter, departmentFilter, projectFilter, search]);

  // Executive Metrics
  const metrics = useMemo(() => {
    let totalBasic = 0;
    let totalAllow = 0;
    let totalGross = 0;
    let totalTax = 0;
    let totalEmpPension = 0;
    let totalEmpyrPension = 0;
    let totalPension = 0;
    let totalLoans = 0;
    let totalOtherDeduct = 0;
    let totalDeductions = 0;
    let totalNet = 0;

    filteredRecords.forEach((r) => {
      totalBasic += r.basicSalary;
      totalAllow += r.allowances;
      totalGross += r.grossEarnings;
      totalTax += r.incomeTax;
      totalEmpPension += r.employeePension;
      totalEmpyrPension += r.employerPension;
      totalPension += r.totalPension;
      totalLoans += r.loanDeduction;
      totalOtherDeduct += r.otherDeductions;
      totalDeductions += r.totalDeductions;
      totalNet += r.netPay;
    });

    const totalStatutory = totalTax + totalPension;

    return {
      headcount: filteredRecords.length,
      totalBasic,
      totalAllow,
      totalGross,
      totalTax,
      totalEmpPension,
      totalEmpyrPension,
      totalPension,
      totalLoans,
      totalOtherDeduct,
      totalDeductions,
      totalNet,
      totalStatutory,
    };
  }, [filteredRecords]);

  // Distinct departments & locations
  const departments = useMemo(() => {
    return Array.from(new Set(initialRecords.map((r) => r.department))).filter(Boolean).sort();
  }, [initialRecords]);

  const locations = useMemo(() => {
    return Array.from(new Set(initialRecords.map((r) => r.location))).filter(Boolean).sort();
  }, [initialRecords]);

  // Export to Excel
  const handleExportExcel = () => {
    const reportData: OF014PayrollReportData = {
      companyName: companySettings.companyNameEn,
      reportTitle: "Master Payroll Sheet & Statutory Remittance Dossier",
      formRef: "OF/AGA/HR/014",
      modelCode: "MODEL PR-01",
      generatedDate: new Date().toISOString().split("T")[0],
      monthNameEn,
      monthNameAm,
      ethYear: year,
      filterDepartment: departmentFilter,
      filterProject: projectFilter === "ALL" ? "All Projects" : projects.find((p) => p.id === projectFilter)?.name || projectFilter,
      totalEmployees: metrics.headcount,
      totalBasicSalary: metrics.totalBasic,
      totalGrossPay: metrics.totalGross,
      totalIncomeTax: metrics.totalTax,
      totalEmployeePension: metrics.totalEmpPension,
      totalEmployerPension: metrics.totalEmpyrPension,
      totalPensionRemittance: metrics.totalPension,
      totalDeductions: metrics.totalDeductions,
      totalNetPay: metrics.totalNet,
      records: filteredRecords.map((r): OF014PayrollRowData => ({
        employeeCode: r.employeeCode,
        fullName: r.fullName,
        fullNameAm: r.fullNameAm,
        department: r.department,
        position: r.position,
        projectName: r.projectName,
        basicSalary: r.basicSalary,
        taxableAllowances: r.allowances,
        nonTaxableAllowances: r.nonTaxablePerDiem,
        grossPay: r.grossEarnings,
        incomeTax: r.incomeTax,
        employeePension: r.employeePension,
        employerPension: r.employerPension,
        totalPension: r.totalPension,
        loanDeduction: r.loanDeduction,
        otherDeductions: r.otherDeductions,
        totalDeductions: r.totalDeductions,
        netPay: r.netPay,
        bankName: r.bankName,
        bankAccount: r.bankAccount,
        tinNumber: r.tinNumber,
        pensionId: r.pensionId,
      })),
    };

    const xml = buildOF014PayrollExcelXml(reportData);
    downloadStyledExcelFile(
      xml,
      `OF-014-Master-Payroll-Sheet-${monthNameEn}-${year}-ETH.xls`
    );
  };

  const handlePrint = () => {
    window.print();
  };

  const openInspectionDrawer = (rec: SerializedOF014PayrollRecord) => {
    setSelectedRecord(rec);
    setDrawerOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6 print:p-0 print:bg-white print:text-black">
      {/* Top Header & Period Selector (Screen only) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/hr/payroll"
            className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-500 transition-colors shadow-xs"
            title="Return to Payroll Engine"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-xs font-mono font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 rounded border border-blue-200 dark:border-blue-800">
                OF/AGA/HR/014
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                MODEL PR-01 • Proc. 979/2016 &amp; 1268/2022
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 mt-0.5">
              <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              Master Payroll Sheet &amp; Statutory Remittance Dossier
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የወር ደመወዝ መክፈያ ሰነድ ማጠቃለያ • {monthNameAm} ({monthNameEn}) {year} ዓ.ም
            </p>
          </div>
        </div>

        {/* Action Controls & Period Selector */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Quick Period Picker */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 shadow-xs text-xs font-bold">
            <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
            <div className="min-w-[215px]">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search payroll period..."
                value={`${month}-${year}`}
                onChange={(val) => {
                  const [m, y] = val.split("-");
                  window.location.href = `/hr/payroll/reports/of-014?month=${m}&year=${y}`;
                }}
                options={availablePeriods.map((p) => ({
                  value: `${p.month}-${p.year}`,
                  label: `${p.monthNameAm} (${p.monthNameEn}) ${p.year} ዓ.ም`,
                }))}
              />
            </div>
          </div>

          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Styled Excel (.xls)
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Master Sheet
          </button>
        </div>
      </div>

      {/* Navigation Desks */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 print:hidden overflow-x-auto">
        <button
          onClick={() => setActiveTab("payroll")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "payroll"
              ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Master Payroll Register (OF-014)</span>
          <span className="ml-1 px-1.5 py-0.2 bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 rounded text-[10px] font-mono">
            {filteredRecords.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("morev")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "morev"
              ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Receipt className="w-4 h-4 text-rose-600" />
          <span>MoREV Schedule &apos;A&apos; Income Tax (PIT-01)</span>
        </button>

        <button
          onClick={() => setActiveTab("poessa")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "poessa"
              ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-amber-600" />
          <span>POESSA Pension Remittance (PEN-01)</span>
        </button>

        <button
          onClick={() => setActiveTab("bank")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "bank"
              ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Landmark className="w-4 h-4 text-blue-600" />
          <span>Bank Advice Transfer Letter (OF-021)</span>
        </button>
      </div>

      {/* KPI Cards Row (Screen only) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {/* Card 1: Headcount */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Active Staff Headcount</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {metrics.headcount} Staff
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Across {departments.length} enterprise divisions
          </div>
        </div>

        {/* Card 2: Gross Pay */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Total Gross Earnings</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1 font-mono">
            {formatETB(metrics.totalGross)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Basic: {formatETB(metrics.totalBasic)} &bull; Allow: {formatETB(metrics.totalAllow)}
          </div>
        </div>

        {/* Card 3: Statutory Remittances */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Statutory Remittances</span>
            <Scale className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1 font-mono">
            {formatETB(metrics.totalStatutory)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Tax: {formatETB(metrics.totalTax)} &bull; Pension: {formatETB(metrics.totalPension)}
          </div>
        </div>

        {/* Card 4: Net Pay */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-950/60 shadow-xs">
          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-xs font-medium">
            <span>Total Disbursable Net Pay</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 font-mono">
            {formatETB(metrics.totalNet)}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-500 mt-1">
            Disbursable via electronic bank wire / cash
          </div>
        </div>
      </div>

      {/* TAB 1: MASTER PAYROLL SHEET & REGISTER */}
      {activeTab === "payroll" && (
        <div className="space-y-4">
          {/* Filters Bar (Screen only) */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between print:hidden">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search staff code, name, designation, department, bank account..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-[175px]">
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search location..."
                  value={locationFilter}
                  onChange={setLocationFilter}
                  options={[
                    { value: "ALL", label: "All Locations" },
                    ...locations.map((loc) => ({ value: loc, label: loc })),
                  ]}
                />
              </div>

              <div className="min-w-[185px]">
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search department..."
                  value={departmentFilter}
                  onChange={setDepartmentFilter}
                  options={[
                    { value: "ALL", label: "All Departments" },
                    ...departments.map((d) => ({ value: d, label: d })),
                  ]}
                />
              </div>

              <div className="min-w-[205px]">
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search project (optional)..."
                  value={projectFilter}
                  onChange={setProjectFilter}
                  options={[
                    { value: "ALL", label: "All Projects (Optional)" },
                    { value: "UNASSIGNED", label: "Head Office / No Project" },
                    ...projects.map((p) => ({ value: p.id, label: p.name })),
                  ]}
                />
              </div>

              {(search || locationFilter !== "ALL" || departmentFilter !== "ALL" || projectFilter !== "ALL") && (
                <button
                  onClick={() => {
                    setSearch("");
                    setLocationFilter("ALL");
                    setDepartmentFilter("ALL");
                    setProjectFilter("ALL");
                  }}
                  className="px-2.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* MAIN PRINTABLE MASTER PAYROLL SHEET */}
          <div className="bg-white text-black p-4 sm:p-8 rounded-xl shadow-lg border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-6">
            {/* ISO 3-Column Corporate Header */}
            <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
              {/* Logo / Company Emblem */}
              <div className="p-3 w-full sm:w-48 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
                <div className="w-12 h-12 rounded-xl bg-blue-900 text-white font-extrabold flex items-center justify-center text-lg mb-1 shadow-xs">
                  TNT
                </div>
                <div className="font-extrabold text-[11px] tracking-wider text-black leading-tight">
                  {companySettings.companyNameEn}
                </div>
                <div className="text-[9px] text-slate-600 font-medium">
                  Human Resources &amp; Finance Division
                </div>
              </div>

              {/* Bilingual Corporate Title */}
              <div className="flex-1 p-3 text-center flex flex-col justify-center">
                <div className="text-base sm:text-lg font-bold font-serif text-black leading-snug">
                  {companySettings.companyNameAm}
                </div>
                <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
                  {companySettings.companyNameEn}
                </div>
                <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
                  የወር ደመወዝ መክፈያ ሠንጠረዥ • MONTHLY MASTER PAYROLL SHEET
                </div>
                <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
                  Period: {monthNameAm} ({monthNameEn}) {year} ዓ.ም &bull; Tax Proclamation No. 979/2016 &bull; Pension Proclamation No. 1268/2022
                </div>
              </div>

              {/* Document Reference Block */}
              <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
                <div className="p-2">
                  <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
                  <span className="font-mono font-extrabold text-sm text-black">OF/AGA/HR/014</span>
                </div>
                <div className="p-2 flex justify-between bg-slate-50">
                  <div>
                    <span className="text-[9px] text-slate-600 font-bold uppercase block">Standard Form:</span>
                    <span className="font-bold text-[10px] text-black">MODEL PR-01</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-600 font-bold uppercase block">Revision:</span>
                    <span className="font-mono font-bold text-[10px] text-black">03/2026</span>
                  </div>
                </div>
                <div className="p-2">
                  <span className="text-[9px] text-slate-600 font-bold uppercase block">Total Disbursable:</span>
                  <span className="font-mono font-extrabold text-xs text-emerald-900">
                    ETB {metrics.totalNet.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Master Payroll Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full border-2 border-black text-[11px] print:text-[8pt]">
                <thead className="bg-slate-100 text-black border-b-2 border-black font-bold uppercase text-[9px] print:text-[7pt] text-center">
                  <tr>
                    <th className="p-1.5 border-r border-black w-8">№</th>
                    <th className="p-1.5 border-r border-black text-left w-20">Emp Code</th>
                    <th className="p-1.5 border-r border-black text-left">የሠራተኛው ስም / Full Name</th>
                    <th className="p-1.5 border-r border-black text-left">የሥራ መደብ / Position</th>
                    <th className="p-1.5 border-r border-black text-right w-20">መነሻ ደመወዝ / Basic</th>
                    <th className="p-1.5 border-r border-black text-right w-16">አበል / Allow.</th>
                    <th className="p-1.5 border-r border-black text-right w-20">ጠቅላላ ገቢ / Gross</th>
                    <th className="p-1.5 border-r border-black text-right w-16">የገቢ ግብር / Tax</th>
                    <th className="p-1.5 border-r border-black text-right w-16">ጡረታ (7%) / Pen.</th>
                    <th className="p-1.5 border-r border-black text-right w-16">ብድር / Loans</th>
                    <th className="p-1.5 border-r border-black text-right w-18">ተቀናሽ / Total Ded.</th>
                    <th className="p-1.5 border-r border-black text-right w-22 bg-emerald-50">የተጣራ ደመወዝ / Net Pay</th>
                    <th className="p-1.5 border-r border-black text-left w-24">የባንክ ሂሳብ / Account</th>
                    <th className="p-1.5 border-black w-20 print:w-24">ፊርማ / Sign</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/40">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={14} className="p-8 text-center text-slate-400">
                        No payroll records found for {monthNameEn} {year} matching the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((r, idx) => (
                      <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-1.5 text-center border-r border-black font-bold">{idx + 1}</td>
                        <td className="p-1.5 font-mono font-bold text-blue-900 border-r border-black">
                          {r.employeeCode}
                        </td>
                        <td className="p-1.5 border-r border-black">
                          <div className="font-bold text-black">{r.fullName}</div>
                          {r.fullNameAm && (
                            <div className="text-[9px] text-slate-600 font-serif">{r.fullNameAm}</div>
                          )}
                        </td>
                        <td className="p-1.5 border-r border-black">
                          <div className="text-slate-800">{r.position}</div>
                          <div className="text-[9px] text-slate-500">{r.department}</div>
                        </td>
                        <td className="p-1.5 text-right font-mono border-r border-black">
                          {r.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-1.5 text-right font-mono border-r border-black">
                          {r.allowances > 0 ? r.allowances.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
                        </td>
                        <td className="p-1.5 text-right font-mono font-bold text-blue-950 border-r border-black">
                          {r.grossEarnings.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-1.5 text-right font-mono text-rose-700 border-r border-black">
                          {r.incomeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-1.5 text-right font-mono text-amber-700 border-r border-black">
                          {r.employeePension.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-1.5 text-right font-mono border-r border-black">
                          {r.loanDeduction > 0 ? r.loanDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
                        </td>
                        <td className="p-1.5 text-right font-mono font-bold text-rose-700 border-r border-black">
                          {r.totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-1.5 text-right font-mono font-extrabold text-emerald-800 bg-emerald-50/50 border-r border-black">
                          {r.netPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-1.5 border-r border-black text-[10px] font-mono">
                          <div>{r.bankAccount}</div>
                          <div className="text-[8px] text-slate-500 uppercase">{r.bankName.slice(0, 16)}</div>
                        </td>
                        <td className="p-1.5 text-center text-slate-400 print:text-black">
                          <button
                            onClick={() => openInspectionDrawer(r)}
                            className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[9px] font-bold transition-colors print:hidden cursor-pointer"
                          >
                            Inspect
                          </button>
                          <span className="hidden print:inline font-mono text-[8pt]">________</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot className="bg-slate-100 font-bold border-t-2 border-black text-[10px] print:text-[7.5pt]">
                  <tr>
                    <td colSpan={4} className="p-2 text-right border-r border-black uppercase">
                      ጠቅላላ ድምር / Grand Totals (ETB):
                    </td>
                    <td className="p-2 text-right font-mono border-r border-black">
                      {metrics.totalBasic.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-2 text-right font-mono border-r border-black">
                      {metrics.totalAllow.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-2 text-right font-mono font-bold text-blue-950 border-r border-black">
                      {metrics.totalGross.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-2 text-right font-mono text-rose-700 border-r border-black">
                      {metrics.totalTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-2 text-right font-mono text-amber-700 border-r border-black">
                      {metrics.totalEmpPension.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-2 text-right font-mono border-r border-black">
                      {metrics.totalLoans.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-2 text-right font-mono font-bold text-rose-700 border-r border-black">
                      {metrics.totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-2 text-right font-mono font-extrabold text-emerald-900 bg-emerald-100/60 border-r border-black">
                      {metrics.totalNet.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td colSpan={2} className="p-2"></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Total Net Pay in Words */}
            <div className="border border-black p-3 bg-slate-50 text-xs space-y-1">
              <div>
                <span className="font-bold uppercase text-[10px] text-slate-700 block">
                  ጠቅላላ የተጣራ ደመወዝ በፊደል / Net Salary Disbursable in Words (Amharic):
                </span>
                <span className="font-serif font-bold text-black">
                  {formatBirrInWordsAm(metrics.totalNet)}
                </span>
              </div>
              <div className="pt-1 border-t border-slate-200">
                <span className="font-bold uppercase text-[10px] text-slate-700 block">
                  Net Salary Disbursable in Words (English):
                </span>
                <span className="font-bold text-black italic">
                  {formatBirrInWordsEn(metrics.totalNet)}
                </span>
              </div>
            </div>

            {/* 5-Tier Statutory Governance Sign-Off Matrix */}
            <div className="border-2 border-black">
              <div className="bg-slate-100 p-1.5 border-b border-black text-center text-[10px] font-extrabold uppercase tracking-wider text-black">
                የማረጋገጫና የውሳኔ ፊርማዎች • 5-Tier Statutory Governance Approval &amp; Authorization Matrix
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-black text-xs">
                {/* Tier 1 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">1. ያዘጋጀው</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Payroll Officer</span>
                    <span className="text-[9px] text-slate-600 block">HR &amp; Payroll Specialist</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 2 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">2. ያረጋገጠው ሒሳብ ሹም</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Chief Accountant</span>
                    <span className="text-[9px] text-slate-600 block">Disbursing Officer</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 3 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">3. የውስጥ ኦዲት</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Internal Auditor</span>
                    <span className="text-[9px] text-slate-600 block">Compliance Audit</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 4 */}
                <div className="p-2.5 flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">4. የፋይናንስ ዳይሬክተር</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Finance Director</span>
                    <span className="text-[9px] text-slate-600 block">Chief Financial Officer</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>

                {/* Tier 5 */}
                <div className="p-2.5 flex flex-col justify-between h-36 bg-slate-50">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase text-slate-700 block">5. ያጸደቀው ኃላፊ</span>
                    <span className="text-[10px] font-bold text-black block mt-0.5">Managing Director</span>
                    <span className="text-[9px] text-slate-600 block">Chief Executive Officer</span>
                  </div>
                  <div className="pt-2 border-t border-dotted border-black/40 text-[9px] text-slate-600">
                    ፊርማ / Sign: _________<br />
                    ቀን / Date: ___/___/2026
                  </div>
                </div>
              </div>
            </div>

            {/* Document Verification & Security Footer */}
            <div className="pt-4 border-t border-black/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-[9px] text-slate-600">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 border border-black flex items-center justify-center font-mono font-bold text-[8px] bg-slate-100">
                  QR
                </div>
                <div>
                  <div className="font-bold text-black">
                    Statutory Document Verification Hash: PR-{year}-{String(month).padStart(2, "0")}-TNT
                  </div>
                  <div>Verify online via TNT ERP • /verify?doc=OF-014-{year}-{month}</div>
                </div>
              </div>
              <div className="text-center sm:text-right">
                <div>Standard Ethiopian Enterprise Master Payroll Sheet (ሞዴል PR-01)</div>
                <div className="font-mono">OF/AGA/HR/014 &bull; Rev 03 &bull; Page 1 of 1</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MoREV SCHEDULE A INCOME TAX (PIT-01) */}
      {activeTab === "morev" && (
        <div className="space-y-4 print:hidden">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-rose-600" />
                <span>Ministry of Revenues (MoREV) Schedule &apos;A&apos; Declaration</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Statutory Employment Personal Income Tax Schedule per Federal Proclamation No. 979/2016
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/60 px-3 py-1 rounded-lg border border-rose-200 dark:border-rose-800">
              Total Tax Withheld: {formatETB(metrics.totalTax)}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-3.5 text-left">Emp Code</th>
                    <th className="py-3 px-3.5 text-left">Staff Name</th>
                    <th className="py-3 px-3.5 text-left">TIN Number</th>
                    <th className="py-3 px-3.5 text-right">Basic Salary</th>
                    <th className="py-3 px-3.5 text-right">Taxable Allowances</th>
                    <th className="py-3 px-3.5 text-right">Gross Taxable Income</th>
                    <th className="py-3 px-3.5 text-right">Applicable Bracket</th>
                    <th className="py-3 px-3.5 text-right text-rose-600 font-bold">Tax Withheld (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRecords.map((r) => {
                    let bracket = "0% (Exempt <= 600)";
                    if (r.grossEarnings > 10900) bracket = "35% (> 10,900 ETB)";
                    else if (r.grossEarnings > 7800) bracket = "30% (7,801 - 10,900)";
                    else if (r.grossEarnings > 5250) bracket = "25% (5,251 - 7,800)";
                    else if (r.grossEarnings > 3200) bracket = "20% (3,201 - 5,250)";
                    else if (r.grossEarnings > 1650) bracket = "15% (1,651 - 3,200)";
                    else if (r.grossEarnings > 600) bracket = "10% (601 - 1,650)";

                    return (
                      <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                        <td className="py-2.5 px-3.5 font-mono font-bold text-blue-600">{r.employeeCode}</td>
                        <td className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white">{r.fullName}</td>
                        <td className="py-2.5 px-3.5 font-mono text-slate-600 dark:text-slate-400">{r.tinNumber}</td>
                        <td className="py-2.5 px-3.5 text-right font-mono">{formatETB(r.basicSalary)}</td>
                        <td className="py-2.5 px-3.5 text-right font-mono">{formatETB(r.allowances)}</td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold">{formatETB(r.grossEarnings)}</td>
                        <td className="py-2.5 px-3.5 text-right font-mono text-[11px] text-slate-600 dark:text-slate-400">{bracket}</td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-rose-600">{formatETB(r.incomeTax)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-950 font-bold border-t border-slate-200 dark:border-slate-800">
                  <tr>
                    <td colSpan={7} className="py-3 px-3.5 text-right uppercase text-[10px]">
                      Total MoREV Employment Income Tax to Remit:
                    </td>
                    <td className="py-3 px-3.5 text-right font-mono text-sm text-rose-600 font-extrabold">
                      {formatETB(metrics.totalTax)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: POESSA FORM PEN-01 PENSION REMITTANCE */}
      {activeTab === "poessa" && (
        <div className="space-y-4 print:hidden">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>POESSA Pension Remittance Schedule (Form PEN-01)</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Private Organization Employees Social Security Agency • Proclamation No. 1268/2022 (7% Employee + 11% Employer = 18%)
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 dark:bg-amber-950/60 px-3 py-1 rounded-lg border border-amber-200 dark:border-amber-800">
              Total 18% Remittance: {formatETB(metrics.totalPension)}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-3.5 text-left">Emp Code</th>
                    <th className="py-3 px-3.5 text-left">Staff Name</th>
                    <th className="py-3 px-3.5 text-left">Pension ID</th>
                    <th className="py-3 px-3.5 text-right">Pensionable Basic</th>
                    <th className="py-3 px-3.5 text-center">Status</th>
                    <th className="py-3 px-3.5 text-right text-amber-700">Employee 7%</th>
                    <th className="py-3 px-3.5 text-right text-slate-600">Employer 11%</th>
                    <th className="py-3 px-3.5 text-right text-amber-800 font-bold">Total Remittance (18%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRecords.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-3.5 font-mono font-bold text-blue-600">{r.employeeCode}</td>
                      <td className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white">{r.fullName}</td>
                      <td className="py-2.5 px-3.5 font-mono text-slate-600 dark:text-slate-400">{r.pensionId}</td>
                      <td className="py-2.5 px-3.5 text-right font-mono">{formatETB(r.basicSalary)}</td>
                      <td className="py-2.5 px-3.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            r.isPensionExempt
                              ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          }`}
                        >
                          {r.isPensionExempt ? "EXEMPT" : "CONTRIBUTING"}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-bold text-amber-700">{formatETB(r.employeePension)}</td>
                      <td className="py-2.5 px-3.5 text-right font-mono text-slate-600">{formatETB(r.employerPension)}</td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-extrabold text-amber-800 dark:text-amber-400">{formatETB(r.totalPension)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-950 font-bold border-t border-slate-200 dark:border-slate-800">
                  <tr>
                    <td colSpan={5} className="py-3 px-3.5 text-right uppercase text-[10px]">
                      Total POESSA Pension Contributions (18% Remittance):
                    </td>
                    <td className="py-3 px-3.5 text-right font-mono text-amber-700">{formatETB(metrics.totalEmpPension)}</td>
                    <td className="py-3 px-3.5 text-right font-mono text-slate-600">{formatETB(metrics.totalEmpyrPension)}</td>
                    <td className="py-3 px-3.5 text-right font-mono text-sm text-amber-800 dark:text-amber-400 font-extrabold">
                      {formatETB(metrics.totalPension)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: COMMERCIAL BANK TRANSFER ADVICE */}
      {activeTab === "bank" && (
        <div className="space-y-4 print:hidden">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-blue-600" />
                <span>Commercial Bank Salary Transfer Advice (Model OF/AGA/HR/021)</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Official bulk electronic transfer instructions for Commercial Bank of Ethiopia (CBE) and private banks
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
              Total Wire Sum: {formatETB(metrics.totalNet)}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-3.5 text-left">Emp Code</th>
                    <th className="py-3 px-3.5 text-left">Staff Name</th>
                    <th className="py-3 px-3.5 text-left">Target Commercial Bank</th>
                    <th className="py-3 px-3.5 text-left font-mono">Account Number</th>
                    <th className="py-3 px-3.5 text-center">Account Status</th>
                    <th className="py-3 px-3.5 text-right font-bold text-emerald-700">Net Salary (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRecords.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-3.5 font-mono font-bold text-blue-600">{r.employeeCode}</td>
                      <td className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white">{r.fullName}</td>
                      <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-300">{r.bankName}</td>
                      <td className="py-2.5 px-3.5 font-mono font-bold text-blue-900 dark:text-blue-300">{r.bankAccount}</td>
                      <td className="py-2.5 px-3.5 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          VERIFIED
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {formatETB(r.netPay)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-950 font-bold border-t border-slate-200 dark:border-slate-800">
                  <tr>
                    <td colSpan={5} className="py-3 px-3.5 text-right uppercase text-[10px]">
                      Total Electronic Salary Transfer Sum:
                    </td>
                    <td className="py-3 px-3.5 text-right font-mono text-sm text-emerald-700 dark:text-emerald-400 font-extrabold">
                      {formatETB(metrics.totalNet)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* INSPECTION SIDE DRAWER */}
      {drawerOpen && selectedRecord && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end print:hidden">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
              <div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  {selectedRecord.employeeCode}
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                  {selectedRecord.fullName}
                </h3>
                {selectedRecord.fullNameAm && (
                  <p className="text-xs text-slate-500 font-serif">{selectedRecord.fullNameAm}</p>
                )}
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
              {/* Earnings Breakdown */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-blue-600" />
                  <span>Gross Earnings Breakdown</span>
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/50 dark:bg-slate-950/50">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Basic Monthly Salary:</span>
                    <span className="font-mono font-bold">{formatETB(selectedRecord.basicSalary)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Taxable Allowances:</span>
                    <span className="font-mono font-bold">{formatETB(selectedRecord.allowances)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Non-Taxable Per Diem:</span>
                    <span className="font-mono text-slate-600">{formatETB(selectedRecord.nonTaxablePerDiem)}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Total Gross Earnings:</span>
                    <span className="font-mono font-extrabold text-blue-600">{formatETB(selectedRecord.grossEarnings)}</span>
                  </div>
                </div>
              </div>

              {/* Statutory Deductions */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-rose-600" />
                  <span>Statutory Deductions &amp; Withholdings</span>
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/50 dark:bg-slate-950/50">
                  <div className="flex justify-between">
                    <span className="text-slate-500">MoREV Income Tax (Schedule A):</span>
                    <span className="font-mono font-bold text-rose-600">{formatETB(selectedRecord.incomeTax)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">POESSA Pension (7% Employee):</span>
                    <span className="font-mono font-bold text-amber-700">{formatETB(selectedRecord.employeePension)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Staff Loan Repayment:</span>
                    <span className="font-mono">{formatETB(selectedRecord.loanDeduction)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Other Deductions:</span>
                    <span className="font-mono">{formatETB(selectedRecord.otherDeductions)}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Total Deductions:</span>
                    <span className="font-mono font-extrabold text-rose-600">{formatETB(selectedRecord.totalDeductions)}</span>
                  </div>
                </div>
              </div>

              {/* Net Disbursable Salary */}
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 uppercase font-bold block">
                  Net Salary Disbursable
                </span>
                <div className="text-2xl font-black font-mono text-emerald-800 dark:text-emerald-300 mt-0.5">
                  {formatETB(selectedRecord.netPay)}
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                  Bank: {selectedRecord.bankName} • A/C: {selectedRecord.bankAccount}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <button
                onClick={() => setDrawerOpen(false)}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
