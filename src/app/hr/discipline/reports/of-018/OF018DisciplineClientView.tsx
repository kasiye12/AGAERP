"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Gavel,
  ArrowLeft,
  FileSpreadsheet,
  Search,
  ShieldAlert,
  Scale,
  DollarSign,
  FileText,
  Eye,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  STATUTORY_OFFENSE_CATEGORIES,
  STATUTORY_SANCTION_TIERS,
} from "@/lib/statutoryDiscipline";
import {
  DisciplinaryRecordCertificateModal,
  DisciplinaryRecordCertificateData,
} from "@/components/common/DisciplinaryRecordCertificateModal";
import {
  buildOF018DisciplineExcelXml,
  downloadStyledExcelFile,
} from "@/lib/styledExcelExport";
import { SearchableSelect } from "@/components/common/SearchableSelect";

export interface SerializedOF018DisciplineRecord {
  id: string;
  recordNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  basicSalary: number;
  projectName?: string | null;
  location: string;
  incidentDate: string;
  incidentDateEth?: string | null;
  offenseCategory: string;
  statutoryArticle: string;
  offenseDetails: string;
  witnesses?: string | null;
  employeeStatement?: string | null;
  plea: string;
  sanctionType: string;
  fineAmount: number;
  suspensionDays: number;
  committeeChair: string;
  unionRepName?: string | null;
  status: string;
  hearingDate?: string | null;
  effectiveDate: string;
  appealDeadline?: string | null;
  createdAt: string;
}

interface OF018DisciplineClientViewProps {
  records: SerializedOF018DisciplineRecord[];
  generatedBy: string;
}

export function OF018DisciplineClientView({
  records,
  generatedBy,
}: OF018DisciplineClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "register" | "sanctions" | "appeals" | "governance"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sanctionFilter, setSanctionFilter] = useState("ALL");
  const [selectedCert, setSelectedCert] =
    useState<DisciplinaryRecordCertificateData | null>(null);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (sanctionFilter !== "ALL" && r.sanctionType !== sanctionFilter) return false;
      if (
        q &&
        !r.recordNo.toLowerCase().includes(q) &&
        !r.employeeName.toLowerCase().includes(q) &&
        !r.employeeCode.toLowerCase().includes(q) &&
        !r.department.toLowerCase().includes(q) &&
        !r.location.toLowerCase().includes(q) &&
        !r.statutoryArticle.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [records, searchTerm, statusFilter, sanctionFilter]);

  const kpis = useMemo(() => {
    let activeSanctions = 0;
    let summaryDismissals = 0;
    let totalFinesEtb = 0;
    let totalSuspensionDays = 0;
    let pendingHearings = 0;

    for (const r of filteredRecords) {
      if (r.status === "ACTIVE" || r.status === "SANCTION_APPROVED") activeSanctions++;
      if (r.status === "PENDING_HEARING" || r.status === "APPEALED") pendingHearings++;
      if (r.sanctionType === "SUMMARY_DISMISSAL") summaryDismissals++;
      totalFinesEtb += r.fineAmount;
      totalSuspensionDays += r.suspensionDays;
    }

    return {
      totalCases: filteredRecords.length,
      activeSanctions,
      summaryDismissals,
      totalFinesEtb,
      totalSuspensionDays,
      pendingHearings,
    };
  }, [filteredRecords]);

  const appealsAndDueProcess = useMemo(() => {
    return filteredRecords.filter(
      (r) =>
        r.status === "PENDING_HEARING" ||
        r.status === "APPEALED" ||
        r.sanctionType === "SUMMARY_DISMISSAL" ||
        r.fineAmount > 0
    );
  }, [filteredRecords]);

  const sanctionTierSummary = useMemo(() => {
    return Object.entries(STATUTORY_SANCTION_TIERS).map(([key, tier]) => {
      const matching = filteredRecords.filter((r) => r.sanctionType === key);
      const fines = matching.reduce((s, m) => s + m.fineAmount, 0);
      return { key, tier, count: matching.length, fines };
    });
  }, [filteredRecords]);

  const openCertificate = (r: SerializedOF018DisciplineRecord) => {
    setSelectedCert({
      id: r.id,
      recordNo: r.recordNo,
      employeeId: r.employeeId,
      employeeCode: r.employeeCode,
      employeeName: r.employeeName,
      employeeNameAmharic: r.employeeNameAmharic,
      department: r.department,
      departmentAmharic: r.departmentAmharic,
      position: r.position,
      positionAmharic: r.positionAmharic,
      basicSalary: r.basicSalary,
      projectName: r.projectName || undefined,
      location: r.location,
      incidentDate: r.incidentDate,
      incidentDateEth: r.incidentDateEth,
      offenseCategory: r.offenseCategory,
      statutoryArticle: r.statutoryArticle,
      offenseDetails: r.offenseDetails,
      witnesses: r.witnesses,
      employeeStatement: r.employeeStatement,
      plea: r.plea,
      sanctionType: r.sanctionType,
      fineAmount: r.fineAmount,
      suspensionDays: r.suspensionDays,
      committeeChair: r.committeeChair,
      unionRepName: r.unionRepName,
      status: r.status,
      hearingDate: r.hearingDate,
      effectiveDate: r.effectiveDate,
      appealDeadline: r.appealDeadline,
      createdAt: r.createdAt,
    });
  };

  const handleExportExcel = () => {
    const xml = buildOF018DisciplineExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy,
        totalCases: kpis.totalCases,
        activeSanctions: kpis.activeSanctions,
        summaryDismissals: kpis.summaryDismissals,
        totalFinesEtb: kpis.totalFinesEtb,
        items: filteredRecords.map((r) => ({
          recordNo: r.recordNo,
          employeeCode: r.employeeCode,
          employeeName: r.employeeName,
          department: r.department,
          location: r.location,
          incidentDate: formatDeterministicDate(r.incidentDate),
          offenseCategory: r.offenseCategory,
          statutoryArticle: r.statutoryArticle,
          plea: r.plea,
          sanctionType: r.sanctionType,
          fineAmountEtb: r.fineAmount,
          suspensionDays: r.suspensionDays,
          committeeChair: r.committeeChair,
          status: r.status,
          effectiveDate: formatDeterministicDate(r.effectiveDate),
        })),
      },
      {
        companyNameAm: settings.companyNameAm,
        companyNameEn: settings.companyNameEn,
      }
    );

    const dateTag = new Date().toISOString().split("T")[0].replace(/-/g, "");
    downloadStyledExcelFile(xml, `OF_AGA_HR_018_Disciplinary_Dossier_${dateTag}.xls`);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 pb-16">
      {/* Executive Dark Crimson Header */}
      <div className="bg-gradient-to-br from-slate-950 via-rose-950 to-slate-900 text-white rounded-2xl border border-slate-800 p-6 shadow-lg print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <CompanyLogo size={52} showRing className="shrink-0 bg-white/10" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href="/hr/discipline"
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Discipline Hub
                </Link>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-400/30 font-mono">
                  FORM OF/AGA/HR/018 &bull; MODEL DC-01
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-2">
                Statutory Disciplinary Proceedings &amp; Conduct Dossier
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                የዲሲፕሊን ኮሚቴ ውሳኔ እና የሥነ ምግባር መዝገብ &bull; Ethiopian Labour Proclamation No. 1156/2019 (Articles 27, 28 &amp; 30)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Styled Excel (OF-018)
            </button>
            <PrintButton label="Print Official Dossier" />
          </div>
        </div>
      </div>

      {/* Print-Only Formal Letterhead */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black uppercase text-slate-900">
              {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"} |{" "}
              {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
            </h2>
            <p className="text-xs font-bold text-slate-700">
              STATUTORY DISCIPLINARY PROCEEDINGS &amp; CONDUCT DOSSIER (OF/AGA/HR/018 &bull; MODEL DC-01)
            </p>
          </div>
          <div className="text-right text-xs font-mono text-slate-700">
            <div>Generated: {formatDeterministicDate(new Date())}</div>
            <div>By: {generatedBy}</div>
          </div>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-slate-700 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Committee Cases</span>
            <FileText className="w-4 h-4 text-slate-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {kpis.totalCases}{" "}
            <span className="text-xs font-medium text-slate-500">Dossiers</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Pending / Appeal: <strong>{kpis.pendingHearings}</strong></span>
            <span className="font-mono">MODEL DC-01</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Active Sanctions</span>
            <ShieldAlert className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
            {kpis.activeSanctions}{" "}
            <span className="text-xs font-medium text-slate-500">Enforced</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Suspension Days: <strong>{kpis.totalSuspensionDays}</strong></span>
            <span>Art. 30 Graduated</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-rose-600 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Art. 27 Dismissals</span>
            <Gavel className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600 dark:text-rose-400">
            {kpis.summaryDismissals}{" "}
            <span className="text-xs font-medium text-slate-500">Terminations</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>30-Day Statutory Window</span>
            <span className="font-mono">Art. 27(1)</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-600 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Salary Fine Deductions</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700 dark:text-emerald-400">
            {kpis.totalFinesEtb.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            <span className="text-xs font-medium text-slate-500">ETB</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Payroll Deductible</span>
            <span>Daily Wage = Base/26</span>
          </div>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "register", label: "Disciplinary Case Register", count: filteredRecords.length },
              { id: "sanctions", label: "Art. 30 Sanction Tiers", count: sanctionTierSummary.length },
              { id: "appeals", label: "Appeals & Due Process Audit", count: appealsAndDueProcess.length },
              { id: "governance", label: "Proclamation 1156 & Committee" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-slate-900 dark:bg-rose-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      activeTab === tab.id
                        ? "bg-white/20 text-white"
                        : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search case #, staff, article..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white w-56"
              />
            </div>

            <div className="min-w-[190px]">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search sanction tier..."
                value={sanctionFilter}
                onChange={setSanctionFilter}
                options={[
                  { value: "ALL", label: "All Sanction Tiers" },
                  ...Object.entries(STATUTORY_SANCTION_TIERS).map(([k, t]) => ({
                    value: k,
                    label: t.nameEn,
                  })),
                ]}
              />
            </div>

            <div className="min-w-[175px]">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search status..."
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "ACTIVE", label: "Active" },
                  { value: "SANCTION_APPROVED", label: "Sanction Approved" },
                  { value: "PENDING_HEARING", label: "Pending Hearing" },
                  { value: "APPEALED", label: "Appealed" },
                  { value: "CLEARED_EXONERATED", label: "Cleared / Exonerated" },
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {/* DESK 1: Case Register */}
      {activeTab === "register" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white">
                Official Disciplinary Register (OF/AGA/HR/018 &bull; MODEL DC-01)
              </h2>
              <p className="text-xs text-slate-500">
                Complete committee charge sheets, Article 27/30 classifications, penalties, and printable formal orders
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-500">
              {filteredRecords.length} Cases
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-bold uppercase text-[11px]">
                  <th className="py-3 px-3">Case No</th>
                  <th className="py-3 px-3">Employee &amp; Dept</th>
                  <th className="py-3 px-3">Site / Incident Date</th>
                  <th className="py-3 px-3">Offense &amp; Article</th>
                  <th className="py-3 px-3">Sanction Tier</th>
                  <th className="py-3 px-3 text-right">Fine (ETB)</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-center print:hidden">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      No disciplinary dossiers match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((r) => {
                    const tierInfo = STATUTORY_SANCTION_TIERS[r.sanctionType];
                    return (
                      <tr
                        key={r.id}
                        className="hover:bg-rose-50/30 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 font-mono font-bold text-rose-700 dark:text-rose-400 whitespace-nowrap">
                          {r.recordNo}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {r.employeeName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {r.employeeCode} &bull; {r.department}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-700 dark:text-slate-300">
                            {r.projectName || r.location}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {formatDeterministicDate(r.incidentDate)}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {r.offenseCategory}
                          </div>
                          <div className="text-[11px] font-mono text-rose-700 dark:text-rose-400">
                            {r.statutoryArticle} &bull; Plea: {r.plea}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              tierInfo?.badgeClass ||
                              "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                          >
                            {tierInfo?.nameEn || r.sanctionType}
                          </span>
                          {r.suspensionDays > 0 && (
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {r.suspensionDays} days suspension
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {r.fineAmount > 0 ? r.fineAmount.toLocaleString("en-US", { minimumFractionDigits: 2 }) : "—"}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center print:hidden">
                          <button
                            onClick={() => openCertificate(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-100 dark:bg-slate-800 dark:hover:bg-rose-950/60 text-slate-700 dark:text-slate-200 font-bold text-[11px] transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Order DC-01
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DESK 2: Art. 30 Graduated Sanction Tiers */}
      {activeTab === "sanctions" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sanctionTierSummary.map(({ key, tier, count, fines }) => (
            <div
              key={key}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${tier.badgeClass}`}>
                  Degree {tier.degree} &bull; {tier.code}
                </span>
                <span className="text-lg font-black font-mono text-slate-900 dark:text-white">
                  {count} Cases
                </span>
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {tier.nameEn}
                </h3>
                <p className="text-xs text-rose-700 dark:text-rose-400 font-medium">
                  {tier.nameAm}
                </p>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {tier.descriptionEn}
              </p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                <span>{tier.statutoryBasis}</span>
                {fines > 0 && (
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    ETB {fines.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DESK 3: Appeals & Due Process Audit */}
      {activeTab === "appeals" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                30-Day Due Process Window, Hearings &amp; Appeal Audit (Art. 27(3)–(4))
              </h2>
              <p className="text-xs text-slate-500">
                Monitors open hearings, contested appeals, Art. 27 summary dismissals, and fine deduction synchronization
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              {appealsAndDueProcess.length} Review Items
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {appealsAndDueProcess.length === 0 ? (
              <div className="p-10 text-center text-emerald-600 dark:text-emerald-400 font-bold text-sm flex flex-col items-center gap-2">
                <CheckCircle2 className="w-8 h-8" />
                All disciplinary files are resolved with no pending due-process flags.
              </div>
            ) : (
              appealsAndDueProcess.map((r) => (
                <div
                  key={r.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-xs text-rose-700 dark:text-rose-400">
                        {r.recordNo}
                      </span>
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        {r.employeeName}
                      </span>
                      <span className="text-xs text-slate-500">
                        ({r.department} &bull; Chair: {r.committeeChair})
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {r.statutoryArticle} &bull; Sanction: <strong>{r.sanctionType}</strong> &bull; Appeal Deadline:{" "}
                      <span className="font-mono">
                        {r.appealDeadline ? formatDeterministicDate(r.appealDeadline) : "Not set"}
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={() => openCertificate(r)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:bg-rose-600 transition shrink-0 cursor-pointer"
                  >
                    Review Order DC-01 &rarr;
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* DESK 4: Proclamation 1156/2019 & 5-Tier Committee Governance */}
      {activeTab === "governance" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Scale className="w-4 h-4 text-rose-600" />
              Statutory Offense Grounds (Proclamation No. 1156/2019 Art. 27)
            </h3>
            <div className="space-y-2 text-xs max-h-96 overflow-y-auto pr-1">
              {Object.values(STATUTORY_OFFENSE_CATEGORIES).map((off) => (
                <div
                  key={off.code}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {off.nameEn}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-rose-700 dark:text-rose-400">
                      {off.statutoryArticle}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{off.nameAm}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              5-Tier Committee &amp; Executive Sign-Off Matrix (OF/AGA/HR/018)
            </h3>
            <div className="space-y-2.5 text-xs">
              {[
                {
                  tier: "1. Prepared By (Disciplinary Committee Chair)",
                  am: "ያዘጋጀው የዲሲፕሊን ኮሚቴ ሰብሳቢ",
                  desc: "Conducts witness statements, logs employee plea, and documents factual findings.",
                },
                {
                  tier: "2. Witnessed By (Staff / Union Representative)",
                  am: "የሠራተኛ ማኅበር ተወካይ",
                  desc: "Verifies employee procedural fairness and representation during hearing.",
                },
                {
                  tier: "3. Reviewed By (HR & Personnel Director)",
                  am: "ያጣራው የሰው ኃይል ዳይሬክተር",
                  desc: "Confirms compliance with Art. 27 30-day rule and graduated Art. 30 precedent.",
                },
                {
                  tier: "4. Legal & Payroll Audit Sign-Off",
                  am: "የሕግ እና የደመወዝ ማጣሪያ",
                  desc: "Audits fine calculation (Base Salary / 26 days) and payroll deduction timing.",
                },
                {
                  tier: "5. Authorized By (General Manager / CEO)",
                  am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                  desc: "Final executive sign-off required for suspensions and Article 27 terminations.",
                },
              ].map((s) => (
                <div
                  key={s.tier}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800"
                >
                  <div className="font-bold text-slate-900 dark:text-white">{s.tier}</div>
                  <div className="text-[11px] text-rose-700 dark:text-rose-400 font-semibold">
                    {s.am}
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 mt-1">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Official Printable Disciplinary Order Certificate Modal (MODEL DC-01) */}
      <DisciplinaryRecordCertificateModal
        data={selectedCert}
        isOpen={!!selectedCert}
        onClose={() => setSelectedCert(null)}
      />
    </div>
  );
}
