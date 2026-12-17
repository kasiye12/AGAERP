"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Gavel,
  ShieldAlert,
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
  ShieldCheck,
  TrendingDown,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  STATUTORY_OFFENSE_CATEGORIES,
  STATUTORY_SANCTION_TIERS,
} from "@/lib/statutoryDiscipline";
import {
  DisciplinaryRecordCertificateModal,
  DisciplinaryRecordCertificateData,
} from "@/components/common/DisciplinaryRecordCertificateModal";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  RecordHearingModal,
  StatusActionModal,
  DeleteDisciplinaryButton,
  ViewDisciplinaryRecordModal,
  EditDisciplinaryRecordModal,
} from "./DisciplineModals";

interface DisciplinaryRecordItem {
  id: string;
  recordNo: string;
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
  incidentDate: Date | string;
  incidentDateEth?: string | null;
  location: string;
  offenseCategory: string;
  statutoryArticle: string;
  offenseDetails: string;
  witnesses?: string | null;
  employeeStatement?: string | null;
  plea: string;
  sanctionType: string;
  fineAmount?: any | null;
  suspensionDays?: number | null;
  committeeChair: string;
  unionRepName?: string | null;
  status: string;
  hearingDate?: Date | string | null;
  effectiveDate: Date | string;
  appealDeadline?: Date | string | null;
  createdAt: Date | string;
}

interface DisciplineClientViewProps {
  records: DisciplinaryRecordItem[];
  employees: Array<{
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    department: string;
    position: string;
    basicSalary: number;
  }>;
  projects: Array<{
    id: string;
    code: string;
    name: string;
    location?: string | null;
  }>;
}

export function DisciplineClientView({
  records,
  employees,
  projects,
}: DisciplineClientViewProps) {
  const [activeTab, setActiveTab] = useState<"register" | "tiers" | "distribution" | "legal">("register");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [selectedRecord, setSelectedRecord] = useState<DisciplinaryRecordCertificateData | null>(null);

  // Compute 4 Executive KPIs
  const totalCases = records.length;
  const activeSanctions = records.filter(
    (r) => r.status === "ACTIVE" || r.status === "SANCTION_APPROVED"
  ).length;
  const totalFines = records.reduce((sum, r) => sum + (r.fineAmount ? Number(r.fineAmount) : 0), 0);
  const summaryDismissals = records.filter(
    (r) => r.sanctionType === "SUMMARY_DISMISSAL"
  ).length;

  // Filtered records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchesSearch =
        searchQuery === "" ||
        r.recordNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.employee.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.employee.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.employee.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.offenseDetails.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === "ALL" || r.status === statusFilter;
      const matchesCategory = categoryFilter === "ALL" || r.offenseCategory === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [records, searchQuery, statusFilter, categoryFilter]);

  const openCertificateModal = (record: DisciplinaryRecordItem) => {
    setSelectedRecord({
      id: record.id,
      recordNo: record.recordNo,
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
      location: record.location,
      incidentDate: String(record.incidentDate),
      incidentDateEth: record.incidentDateEth,
      offenseCategory: record.offenseCategory,
      statutoryArticle: record.statutoryArticle,
      offenseDetails: record.offenseDetails,
      witnesses: record.witnesses,
      employeeStatement: record.employeeStatement,
      plea: record.plea,
      sanctionType: record.sanctionType,
      fineAmount: record.fineAmount ? Number(record.fineAmount) : null,
      suspensionDays: record.suspensionDays,
      committeeChair: record.committeeChair,
      unionRepName: record.unionRepName,
      status: record.status,
      hearingDate: record.hearingDate ? String(record.hearingDate) : null,
      effectiveDate: String(record.effectiveDate),
      appealDeadline: record.appealDeadline ? String(record.appealDeadline) : null,
      createdAt: String(record.createdAt),
    });
  };

  return (
    <div className="space-y-6">
      
      {/* HERO SECTION */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-400 rounded-lg">
              <Gavel className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Statutory Disciplinary Committee &amp; Code of Conduct Hub
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 dark:bg-red-900/60 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800 font-mono">
              Model DC-01 / ሞዴል ዲሲ 01
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl font-serif">
            Due process investigation, committee charge sheets, and penalty enforcement under Ethiopian Labour Proclamation No. 1156/2019 Articles 27, 28 &amp; 30.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/hr/discipline/reports/of-018"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-rose-300 border border-slate-700 shadow-xs transition"
          >
            <FileText className="w-4 h-4" />
            <span>Official Dossier (OF-018)</span>
          </Link>
          <RecordHearingModal employees={employees} projects={projects} />
        </div>
      </div>

      {/* 4 EXECUTIVE DISCIPLINARY KPIS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Hearings</span>
            <FileText className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{totalCases}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-serif">የተመዘገቡ የዲሲፕሊን ፋይሎች</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-amber-600 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Sanctions</span>
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-amber-600">{activeSanctions}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-serif">በተግባር ላይ ያሉ ቅጣቶች</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-red-600 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider">Wage Fines Levied</span>
            <DollarSign className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-red-600 font-mono">
            {totalFines.toLocaleString()} <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-serif">የደመወዝ ተቀናሽ ቅጣቶች</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-rose-700 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider">Summary Dismissals</span>
            <Gavel className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-rose-700">{summaryDismissals}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-serif">አንቀጽ 27 ከሥራ ማሰናበት</div>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-6 text-xs font-semibold">
          <button
            onClick={() => setActiveTab("register")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "register"
                ? "border-red-700 text-red-700 dark:text-red-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Cases Master Register ({filteredRecords.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("tiers")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "tiers"
                ? "border-red-700 text-red-700 dark:text-red-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>4-Tier Graduated Sanctions Matrix</span>
          </button>

          <button
            onClick={() => setActiveTab("distribution")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "distribution"
                ? "border-red-700 text-red-700 dark:text-red-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Offense Categories &amp; Site Distribution</span>
          </button>

          <button
            onClick={() => setActiveTab("legal")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "legal"
                ? "border-red-700 text-red-700 dark:text-red-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <Gavel className="w-4 h-4" />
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
                placeholder="Search case no, employee, badge..."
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
                  value={categoryFilter}
                  onChange={(val) => setCategoryFilter(val || "ALL")}
                  placeholder="All Offense Categories"
                  searchPlaceholder="Search offense category..."
                  options={[
                    { value: "ALL", label: "All Offense Categories" },
                    ...Object.entries(STATUTORY_OFFENSE_CATEGORIES).map(([, def]) => ({
                      value: def.category,
                      label: def.nameEn,
                    })),
                  ]}
                />
              </div>

              <div className="w-44">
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
                    { value: "ACTIVE", label: "Active (In Force)" },
                    { value: "SANCTION_APPROVED", label: "Sanction Approved" },
                    { value: "APPEALED", label: "Appealed" },
                    { value: "CLEARED_EXONERATED", label: "Exonerated" },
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
                    <th className="px-4 py-3">Case Order No.</th>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Incident / Site</th>
                    <th className="px-4 py-3">Statutory Offense</th>
                    <th className="px-4 py-3">Sanction &amp; Penalty</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-500">
                        No disciplinary cases match the selected search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => {
                      const sanction = STATUTORY_SANCTION_TIERS[rec.sanctionType];
                      const fine = rec.fineAmount ? Number(rec.fineAmount) : 0;
                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">
                            {rec.recordNo}
                            <span className="block text-[10px] text-slate-400 font-normal">
                              {formatDeterministicDate(rec.effectiveDate)}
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
                            <span className="text-slate-800 dark:text-slate-200 block truncate max-w-xs font-medium">
                              {rec.location}
                            </span>
                            <span className="text-[10px] text-slate-500 block">
                              {formatDeterministicDate(rec.incidentDate)} {rec.incidentDateEth && `(${rec.incidentDateEth})`}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-semibold text-slate-900 dark:text-white block">
                              {rec.offenseCategory}
                            </span>
                            <span className="text-[10px] text-red-700 dark:text-red-400 font-mono block">
                              {rec.statutoryArticle}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${sanction?.badgeClass || "bg-slate-100"}`}>
                              {sanction?.nameEn || rec.sanctionType}
                            </span>
                            {fine > 0 && (
                              <span className="text-red-700 dark:text-red-400 font-mono font-bold text-[10px] block mt-0.5">
                                Fine: {fine.toLocaleString()} ETB
                              </span>
                            )}
                            {rec.suspensionDays ? (
                              <span className="text-purple-700 dark:text-purple-400 font-medium text-[10px] block">
                                {rec.suspensionDays} Days Suspension
                              </span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                rec.status === "ACTIVE"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                  : rec.status === "SANCTION_APPROVED"
                                  ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                                  : rec.status === "CLEARED_EXONERATED"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                  : "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
                              }`}
                            >
                              {rec.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <ViewDisciplinaryRecordModal record={rec} />

                              <EditDisciplinaryRecordModal record={rec} />

                              <button
                                onClick={() => openCertificateModal(rec)}
                                className="px-2.5 py-1 text-xs font-semibold bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/80 text-red-700 dark:text-red-300 rounded border border-red-200 dark:border-red-800 flex items-center gap-1 cursor-pointer"
                                title="Open Model DC-01 Certificate"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Model DC-01</span>
                              </button>

                              <StatusActionModal
                                recordId={rec.id}
                                currentStatus={rec.status}
                                recordNo={rec.recordNo}
                              />

                              <DeleteDisciplinaryButton
                                recordId={rec.id}
                                recordNo={rec.recordNo}
                                employeeName={`${rec.employee.firstName} ${rec.employee.lastName}`}
                                offenseCategory={rec.offenseCategory}
                                sanctionType={rec.sanctionType}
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

      {/* TAB 2: 4-TIER GRADUATED SANCTIONS MATRIX */}
      {activeTab === "tiers" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(STATUTORY_SANCTION_TIERS).map(([key, tier]) => (
              <div
                key={key}
                className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                      Degree {tier.degree}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${tier.badgeClass}`}>
                      {tier.code}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">{tier.nameEn}</h3>
                  <h4 className="text-xs font-bold text-red-900 dark:text-red-400 font-serif mb-2">
                    {tier.nameAm}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {tier.descriptionEn}
                  </p>
                  <p className="text-[11px] text-slate-500 font-serif mt-1">
                    {tier.descriptionAm}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 flex items-center justify-between">
                  <span>Validity: {tier.validityMonths > 100 ? "Permanent" : `${tier.validityMonths} Months`}</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{tier.statutoryBasis}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: OFFENSE DISTRIBUTION */}
      {activeTab === "distribution" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(STATUTORY_OFFENSE_CATEGORIES).map(([key, off]) => {
              const count = records.filter((r) => r.offenseCategory === off.category).length;
              return (
                <div
                  key={key}
                  className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-red-700 dark:text-red-400">
                      {off.statutoryArticle}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800">
                      {count} Recorded Cases
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">{off.nameEn}</h3>
                  <h4 className="text-xs font-semibold text-red-900 dark:text-red-400 font-serif">
                    {off.nameAm}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{off.descriptionEn}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: LEGAL CODE */}
      {activeTab === "legal" && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 text-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <Gavel className="w-5 h-5 text-red-700" />
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                Ethiopian Labour Proclamation No. 1156/2019 – Disciplinary Code &amp; Dismissals
              </h2>
              <p className="text-slate-500 font-serif text-[11px]">
                የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ የሠራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011
              </p>
            </div>
          </div>

          <div className="space-y-4 leading-relaxed text-slate-700 dark:text-slate-300">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                Article 27: Termination of Contract of Employment without Notice (ያለ ማስጠንቀቂያ የሥራ ውል ማቋረጥ)
              </h3>
              <p>
                Under Section (1), an employment contract may be terminated without prior notice only on the following lawful grounds:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>(a) Repeated and unjustified tardiness or absenteeism despite prior warnings;</li>
                <li>(b) Absence from work for more than 5 consecutive working days without notification or valid justification;</li>
                <li>(c) Deceitful or fraudulent conduct in carrying out duties or financial misrepresentations;</li>
                <li>(d) Misappropriation or theft of enterprise property, funds, fuel, or construction assets;</li>
                <li>(e) Intentionally substandard output despite verified capability;</li>
                <li>(f) Responsibility for brawls, fighting, or physical violence at the worksite;</li>
                <li>(g) Conviction of an offense involving moral turpitude;</li>
                <li>(h) Intentional or gross negligent destruction of heavy machinery, equipment, or site structures;</li>
                <li>(i) Commission of safety breaches endangering human life or valuable property;</li>
                <li>(j) Reporting to duty intoxicated or consuming alcohol/narcotics during work hours;</li>
                <li>(k) Other serious acts prohibited by collective agreement or registered work rules.</li>
              </ul>
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded font-semibold text-amber-950 dark:text-amber-200 mt-2">
                Statutory Limitation (Art. 27(3)): The employer MUST take disciplinary measures within 30 working days from the date the employer knew of the existence of the ground for termination.
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
              <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                Article 30: Hierarchy of Disciplinary Sanctions (የዲሲፕሊን ቅጣት እርምጃዎች ቅደም ተከተል)
              </h3>
              <p>
                Except for immediate Article 27 offenses, progressive discipline must follow the statutory sequence:
              </p>
              <ol className="list-decimal pl-5 space-y-1">
                <li><strong>1st Degree – Verbal Warning:</strong> Valid for 6 months. Informal advisory notice.</li>
                <li><strong>2nd Degree – First Written Warning:</strong> Valid for 12 months. Official charge sheet.</li>
                <li><strong>3rd Degree – Final Warning / Wage Deduction:</strong> Valid for 18 months with fine based on daily wage ($Basic / 26$).</li>
                <li><strong>4th Degree – Summary Dismissal:</strong> Contract termination without notice or severance pay.</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* MODAL MOUNT */}
      <DisciplinaryRecordCertificateModal
        data={selectedRecord}
        isOpen={!!selectedRecord}
        onClose={() => setSelectedRecord(null)}
      />

    </div>
  );
}
