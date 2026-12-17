"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  HardHat,
  Clock,
  DollarSign,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Eye,
  Printer,
  X,
  Layers,
  Sun,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF020ManpowerExcelXml,
  downloadStyledExcelFile,
  OF020ManpowerItem,
} from "@/lib/styledExcelExport";
import { SearchableSelect } from "@/components/common/SearchableSelect";

export interface SerializedManpowerDossier {
  id: string;
  reportNumber: string;
  reportDate: string;
  reportDateEth: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  projectLocation: string | null;
  shiftType: string;
  weatherCondition: string;
  siteCondition: string;
  hoursLost: number;
  temperatureCelsius: number;
  workingHours: number;
  permanentCount: number;
  contractCount: number;
  dailyCasualCount: number;
  totalManpower: number;
  skilledCasualCount: number;
  unskilledCasualCount: number;
  totalDailyWages: number;
  totalOvertimeHours: number;
  totalOvertimePay: number;
  dailyLaborRoster: any[];
  gangDistribution: any[];
  workActivities: string;
  chainageLocation: string;
  safetyIncidents: string;
  adequateManpower: boolean;
  remarks: string;
  preparedBy: string;
  preparedByTitle: string;
  verifiedBy: string | null;
  verifiedByTitle: string;
  approvedBy: string | null;
  approvedByTitle: string;
  status: string;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

interface OF020ManpowerClientViewProps {
  reports: SerializedManpowerDossier[];
  projects: ProjectOption[];
}

export function OF020ManpowerClientView({
  reports,
  projects,
}: OF020ManpowerClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "register" | "breakdown" | "wages" | "governance"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedShift, setSelectedShift] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  const [inspectReport, setInspectReport] =
    useState<SerializedManpowerDossier | null>(null);
  const [printReport, setPrintReport] =
    useState<SerializedManpowerDossier | null>(null);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchProj =
        selectedProjectId === "ALL" || r.projectId === selectedProjectId;
      const matchShift =
        selectedShift === "ALL" || r.shiftType === selectedShift;
      const matchStat =
        selectedStatus === "ALL" || r.status === selectedStatus;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        r.reportNumber.toLowerCase().includes(q) ||
        r.projectName.toLowerCase().includes(q) ||
        r.workActivities.toLowerCase().includes(q) ||
        r.chainageLocation.toLowerCase().includes(q) ||
        r.preparedBy.toLowerCase().includes(q);
      return matchProj && matchShift && matchStat && matchSearch;
    });
  }, [reports, selectedProjectId, selectedShift, selectedStatus, searchTerm]);

  const kpis = useMemo(() => {
    const totalManDays = filteredReports.reduce(
      (sum, r) => sum + r.totalManpower,
      0
    );
    const totalWages = filteredReports.reduce(
      (sum, r) => sum + r.totalDailyWages,
      0
    );
    const totalOvertimeHours = filteredReports.reduce(
      (sum, r) => sum + r.totalOvertimeHours,
      0
    );
    const totalHoursLost = filteredReports.reduce(
      (sum, r) => sum + r.hoursLost,
      0
    );
    const approvedCount = filteredReports.filter(
      (r) => r.status === "APPROVED"
    ).length;

    return {
      totalReports: filteredReports.length,
      totalManDays,
      totalWages,
      totalOvertimeHours,
      totalHoursLost,
      approvedCount,
    };
  }, [filteredReports]);

  const handleExportExcel = () => {
    const items: OF020ManpowerItem[] = filteredReports.map((r) => ({
      reportNumber: r.reportNumber,
      projectCode: r.projectCode,
      projectName: r.projectName,
      reportDate: formatDeterministicDate(r.reportDate),
      reportDateEth: r.reportDateEth,
      shiftType: r.shiftType,
      weatherCondition: r.weatherCondition,
      workingHours: r.workingHours,
      hoursLost: r.hoursLost,
      permanentCount: r.permanentCount,
      contractCount: r.contractCount,
      skilledCasualCount: r.skilledCasualCount,
      unskilledCasualCount: r.unskilledCasualCount,
      totalManpower: r.totalManpower,
      totalOvertimeHours: r.totalOvertimeHours,
      totalOvertimePay: r.totalOvertimePay,
      totalDailyWages: r.totalDailyWages,
      preparedBy: r.preparedBy,
      approvedBy: r.approvedBy || "Pending",
      status: r.status,
    }));

    const selectedProjName =
      selectedProjectId === "ALL"
        ? "All Site Projects"
        : projects.find((p) => p.id === selectedProjectId)?.name ||
          "Selected Project";

    const xml = buildOF020ManpowerExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Site HR Timekeeping & Operations Control",
        filterProject: selectedProjName,
        totalReports: kpis.totalReports,
        totalManDays: kpis.totalManDays,
        totalWages: kpis.totalWages,
        totalOvertimeHours: kpis.totalOvertimeHours,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm,
        companyNameEn: settings?.companyNameEn,
      }
    );

    downloadStyledExcelFile(
      xml,
      `OF-020_Daily_Manpower_Dossier_${new Date().toISOString().split("T")[0]}.xls`
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            <CheckCircle2 className="w-3 h-3" /> Approved
          </span>
        );
      case "VERIFIED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            <ShieldCheck className="w-3 h-3" /> Verified
          </span>
        );
      case "SUBMITTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <Clock className="w-3 h-3" /> Submitted
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Draft
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 border-b border-amber-800/40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  href="/hr/manpower"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Manpower Hub
                </Link>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  FORM OF/TNT/HR/020 &bull; OF/TNT/HR/019
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                <HardHat className="w-7 h-7 text-amber-400 shrink-0" />
                Enterprise Daily Manpower, Casual Muster &amp; Wage Dossier
              </h1>
              <p className="text-xs sm:text-sm text-amber-200/90 font-medium">
                የዕለታዊ የሰው ኃይል፣ የቀን ሠራተኞች እና የደመወዝ ወጪ ማጠቃለያ መዝገብ &bull; Labour Proc. No. 1156/2019 &bull; ISO 9001:2015
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-900/30 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel (.xls)
              </button>
              <PrintButton />
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-amber-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Daily Muster Reports
                </span>
                <FileText className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalReports}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {kpis.approvedCount} Approved &bull; የዕለታዊ ሪፖርቶች ብዛት
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-blue-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Cumulative Site Man-Days
                </span>
                <Users className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalManDays.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Perm + Contract + Casual Labor
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-emerald-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Daily Labor Wage Accrual
                </span>
                <DollarSign className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {kpis.totalWages.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                ETB &bull; ጠቅላላ የቀን ሠራተኛ ክፍያ
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-rose-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Overtime / Site Hrs Lost
                </span>
                <Clock className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalOvertimeHours.toFixed(1)}h /{" "}
                {kpis.totalHoursLost.toFixed(1)}h
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                OT Accrued vs Weather/Stoppage Loss
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6 print:hidden">
        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search DMR #, project, chainage, activities, or timekeeper..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 min-w-[220px]">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="flex-1">
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  allowCustom={false}
                  searchPlaceholder="Search project..."
                  value={selectedProjectId}
                  onChange={setSelectedProjectId}
                  options={[
                    { value: "ALL", label: `All Projects (${projects.length})` },
                    ...projects.map((p) => ({
                      value: p.id,
                      label: `[${p.code}] ${p.name}`,
                    })),
                  ]}
                />
              </div>
            </div>

            <div className="min-w-[165px]">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search shift..."
                value={selectedShift}
                onChange={setSelectedShift}
                options={[
                  { value: "ALL", label: "All Shifts" },
                  { value: "DAY_SHIFT", label: "Day Shift" },
                  { value: "NIGHT_SHIFT", label: "Night Shift" },
                  { value: "EXTENDED_OVERTIME", label: "Extended Overtime" },
                ]}
              />
            </div>

            <div className="min-w-[155px]">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search status..."
                value={selectedStatus}
                onChange={setSelectedStatus}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "DRAFT", label: "Draft" },
                  { value: "SUBMITTED", label: "Submitted" },
                  { value: "VERIFIED", label: "Verified" },
                  { value: "APPROVED", label: "Approved" },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Master Manpower Register
          </button>
          <button
            onClick={() => setActiveTab("breakdown")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "breakdown"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Layers className="w-4 h-4" />
            2. Crew Composition &amp; Casual Skill Mix
          </button>
          <button
            onClick={() => setActiveTab("wages")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "wages"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Sun className="w-4 h-4" />
            3. Wages, Overtime &amp; Weather Loss
          </button>
          <button
            onClick={() => setActiveTab("governance")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "governance"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            4. 5-Tier Site &amp; HR Governance
          </button>
        </div>

        {/* TAB 1: MASTER REGISTER */}
        {activeTab === "register" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3.5 px-4">DMR # &amp; Date</th>
                    <th className="py-3.5 px-4">Project &amp; Shift</th>
                    <th className="py-3.5 px-4 text-center">Perm / Cont</th>
                    <th className="py-3.5 px-4 text-center">Daily Casual</th>
                    <th className="py-3.5 px-4 text-center">Total Crew</th>
                    <th className="py-3.5 px-4 text-right">
                      Daily Wages (ETB)
                    </th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredReports.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-12 text-center text-slate-500"
                      >
                        No Daily Manpower Reports match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map((r) => (
                      <tr
                        key={r.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold">
                            {r.reportNumber}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {formatDeterministicDate(r.reportDate)}{" "}
                            {r.reportDateEth ? `• ${r.reportDateEth}` : ""}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold">
                            [{r.projectCode}] {r.projectName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {r.shiftType.replace(/_/g, " ")} &bull;{" "}
                            {r.chainageLocation || r.projectLocation || "Site"}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono">
                          {r.permanentCount} / {r.contractCount}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono">
                          {r.dailyCasualCount}
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-amber-600 dark:text-amber-400">
                          {r.totalManpower}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold">
                          {r.totalDailyWages.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4">
                          {getStatusBadge(r.status)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectReport(r)}
                              title="Inspect Rosters"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPrintReport(r)}
                              title="Print Form OF/TNT/HR/020"
                              className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: CREW COMPOSITION */}
        {activeTab === "breakdown" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-sans">
                    <th className="py-3 px-4">DMR # &amp; Project</th>
                    <th className="py-3 px-4 text-center">Permanent</th>
                    <th className="py-3 px-4 text-center">Contract</th>
                    <th className="py-3 px-4 text-center">Skilled Casual</th>
                    <th className="py-3 px-4 text-center">Unskilled Casual</th>
                    <th className="py-3 px-4 text-center">Total Crew</th>
                    <th className="py-3 px-4">Adequate?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredReports.map((r) => (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-sans">
                        <div className="font-mono font-bold">
                          {r.reportNumber}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {r.projectName}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {r.permanentCount}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {r.contractCount}
                      </td>
                      <td className="py-3 px-4 text-center text-blue-600">
                        {r.skilledCasualCount}
                      </td>
                      <td className="py-3 px-4 text-center text-amber-600">
                        {r.unskilledCasualCount}
                      </td>
                      <td className="py-3 px-4 text-center font-bold">
                        {r.totalManpower}
                      </td>
                      <td className="py-3 px-4 font-sans font-bold">
                        {r.adequateManpower ? (
                          <span className="text-emerald-600">✓ ADEQUATE</span>
                        ) : (
                          <span className="text-rose-600">✗ SHORTAGE</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: WAGES, OVERTIME & WEATHER */}
        {activeTab === "wages" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-sans">
                    <th className="py-3 px-4">DMR #</th>
                    <th className="py-3 px-4">Weather &amp; Site</th>
                    <th className="py-3 px-4 text-center">Work / Lost Hrs</th>
                    <th className="py-3 px-4 text-center">OT Hrs</th>
                    <th className="py-3 px-4 text-right">OT Pay (ETB)</th>
                    <th className="py-3 px-4 text-right">
                      Total Daily Wages (ETB)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredReports.map((r) => (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-4 font-bold">{r.reportNumber}</td>
                      <td className="py-3 px-4 font-sans">
                        {r.weatherCondition.replace(/_/g, " ")} &bull;{" "}
                        {r.siteCondition}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {r.workingHours.toFixed(1)}h /{" "}
                        <span className="text-rose-600">
                          {r.hoursLost.toFixed(1)}h
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {r.totalOvertimeHours.toFixed(1)}h
                      </td>
                      <td className="py-3 px-4 text-right">
                        {r.totalOvertimePay.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-600">
                        {r.totalDailyWages.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: GOVERNANCE */}
        {activeTab === "governance" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">
                  Ethiopian Labour Proc. No. 1156/2019 — Daily Muster &amp; Wage Audit Governance
                </h3>
                <p className="text-xs text-slate-500">
                  የዕለታዊ የሰው ኃይል መቆጣጠሪያ እና የደመወዝ ክፍያ 5-ደረጃ ሥልጣን መዋቅር
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                {
                  tier: "1. Site Timekeeper / HR Clerk",
                  am: "ያዘጋጀው የሰዓት ተቆጣጣሪ",
                  desc: "Records headcount muster roll, gang trades, weather hours lost, and overtime sheets.",
                },
                {
                  tier: "2. Resident Engineer / Coordinator",
                  am: "ያረጋገጠው የሳይት መሐንዲስ",
                  desc: "Verifies labor productivity against executed BOQ chainage activities.",
                },
                {
                  tier: "3. Project Manager",
                  am: "የፕሮጀክት ሥራ አስኪያጅ",
                  desc: "Approves site shift allocations, casual wage ceilings, and OT necessity.",
                },
                {
                  tier: "4. Head Office HR & Payroll",
                  am: "የሰው ኃይልና ደመወዝ ክፍል",
                  desc: "Audits muster sheets against payroll disbursements and Labour Proc. OT multipliers.",
                },
                {
                  tier: "5. Operations / Managing Director",
                  am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                  desc: "Monitors enterprise manpower adequacy and project labor cost ratios.",
                },
              ].map((t, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                >
                  <div className="font-bold">{t.tier}</div>
                  <div className="text-[11px] text-amber-700 dark:text-amber-400">
                    {t.am}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {t.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {inspectReport && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div>
                <span className="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400">
                  OF/TNT/HR/020 &bull; {inspectReport.shiftType}
                </span>
                <h3 className="text-lg font-black">
                  {inspectReport.reportNumber} — {inspectReport.projectName}
                </h3>
              </div>
              <button
                onClick={() => setInspectReport(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 font-mono">
                <div>
                  <div className="text-slate-500 font-sans">Permanent</div>
                  <div className="font-bold">
                    {inspectReport.permanentCount}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">Contract</div>
                  <div className="font-bold">{inspectReport.contractCount}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">Daily Casual</div>
                  <div className="font-bold">
                    {inspectReport.dailyCasualCount}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-sans">Total Wages</div>
                  <div className="font-bold text-emerald-600">
                    {inspectReport.totalDailyWages.toLocaleString()} ETB
                  </div>
                </div>
              </div>

              {inspectReport.workActivities && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="font-bold text-slate-500 uppercase mb-1">
                    Executed Work Activities
                  </div>
                  <p>{inspectReport.workActivities}</p>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setPrintReport(inspectReport);
                    setInspectReport(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Official Muster Return
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL DUAL-LANGUAGE PRINT MODAL */}
      {printReport && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-8 shadow-2xl print:shadow-none print:rounded-none print:max-w-none print:p-4">
            <div className="flex justify-end gap-2 mb-4 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Dossier
              </button>
              <button
                onClick={() => setPrintReport(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="border-2 border-slate-900 p-4 space-y-4">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo size="md" />
                  <div>
                    <div className="text-base font-black">
                      {settings?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                    </div>
                    <div className="text-sm font-bold text-slate-700 uppercase">
                      {settings?.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                    </div>
                  </div>
                </div>
                <div className="text-right text-[11px] font-mono">
                  <div className="font-bold">Form: OF/TNT/HR/020</div>
                  <div>Ref: OF/TNT/HR/019</div>
                  <div>No: {printReport.reportNumber}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-300">
                <h2 className="text-sm font-black uppercase">
                  DAILY MANPOWER REPORT &amp; CASUAL LABOR WAGE RETURN
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  የዕለታዊ የሰው ኃይል እና የደመወዝ ወጪ ማጠቃለያ መዝገብ
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border-b border-slate-300 pb-3">
                <div>
                  <b>Project:</b> [{printReport.projectCode}]{" "}
                  {printReport.projectName}
                </div>
                <div>
                  <b>Date:</b> {formatDeterministicDate(printReport.reportDate)}{" "}
                  {printReport.reportDateEth
                    ? `(${printReport.reportDateEth})`
                    : ""}
                </div>
                <div>
                  <b>Shift &amp; Weather:</b> {printReport.shiftType} /{" "}
                  {printReport.weatherCondition}
                </div>
                <div>
                  <b>Working / Lost Hours:</b> {printReport.workingHours}h /{" "}
                  {printReport.hoursLost}h lost
                </div>
              </div>

              <table className="w-full text-xs border-collapse font-mono">
                <thead>
                  <tr className="bg-slate-800 text-white font-sans">
                    <th className="border border-slate-900 p-2 text-left">
                      Labor Category / የሠራተኛ ምድብ
                    </th>
                    <th className="border border-slate-900 p-2 text-right">
                      Headcount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Permanent Staff / ቋሚ ሠራተኞች
                    </td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      {printReport.permanentCount}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Contract Staff / የኮንትራት ሠራተኞች
                    </td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      {printReport.contractCount}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Skilled Daily Casual / ባለሙያ የቀን ሠራተኛ
                    </td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      {printReport.skilledCasualCount}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5 font-sans">
                      Unskilled Daily Casual / ረዳት የቀን ሠራተኛ
                    </td>
                    <td className="border border-slate-300 p-1.5 text-right">
                      {printReport.unskilledCasualCount}
                    </td>
                  </tr>
                  <tr className="bg-amber-50 font-bold">
                    <td className="border border-slate-400 p-2 font-sans">
                      TOTAL SITE MANPOWER &amp; DAILY WAGES
                    </td>
                    <td className="border border-slate-400 p-2 text-right">
                      {printReport.totalManpower} Crew &bull;{" "}
                      {printReport.totalDailyWages.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}{" "}
                      ETB
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="grid grid-cols-5 gap-2 text-[10px]">
                {[
                  {
                    role: "1. Site Timekeeper",
                    am: "ያዘጋጀው",
                    name: printReport.preparedBy,
                  },
                  {
                    role: "2. Resident Eng.",
                    am: "ያረጋገጠው",
                    name: printReport.verifiedBy || "Site Engineer",
                  },
                  {
                    role: "3. Project Manager",
                    am: "የፕሮጀክት ሥራ አስኪያጅ",
                    name: printReport.approvedBy || "Project Manager",
                  },
                  {
                    role: "4. HR & Payroll",
                    am: "የሰው ኃይል",
                    name: "Head Office HR",
                  },
                  {
                    role: "5. Managing Dir.",
                    am: "ዋና ሥራ አስኪያጅ",
                    name: "Final Review",
                  },
                ].map((sig, i) => (
                  <div key={i} className="border border-slate-400 p-2">
                    <div className="font-bold">{sig.role}</div>
                    <div className="text-slate-500">{sig.am}</div>
                    <div className="mt-1 font-semibold truncate">{sig.name}</div>
                    <div className="mt-5 border-t border-slate-400 pt-1 text-slate-500">
                      Sign / Date
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
