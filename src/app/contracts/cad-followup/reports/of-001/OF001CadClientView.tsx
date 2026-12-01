"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Calendar,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Gavel,
  Mail,
  Eye,
  Printer,
  X,
  Layers,
  BarChart3,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF001CadExcelXml,
  downloadStyledExcelFile,
  OF001CadItem,
} from "@/lib/styledExcelExport";
import {
  CAUSE_GROUPS,
  CORRESPONDENCE_GROUPS,
  DAYS_OF_WEEK,
} from "../../CadFollowUpModals";
import { ClaimEventItem, DayFlags } from "../../actions";

export interface SerializedCadWeeklyReport {
  id: string;
  reportNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  pageTotal: number;
  projectId: string;
  projectCode: string;
  projectName: string;
  projectLocation: string;
  contractId: string | null;
  contractNo: string | null;
  contractTitle: string | null;
  clientName: string;
  consultantName: string;
  contractorName: string;
  weekStartDate: string;
  weekEndDate: string;
  weekNo: number;
  causesMatrix: Record<string, DayFlags>;
  claimEvents: ClaimEventItem[];
  claimEventsRemark: string | null;
  correspondenceMatrix: Record<string, DayFlags>;
  correspondenceRemark: string | null;
  status: string;
  preparedBy: string;
  preparedDate: string | null;
  checkedBy: string | null;
  checkedDate: string | null;
  approvedBy: string | null;
  approvedDate: string | null;
  claimId: string | null;
  linkedClaimNo: string | null;
  linkedClaimTitle: string | null;
  linkedClaimStatus: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ProjectOption {
  id: string;
  name: string;
  code: string;
}

interface OF001CadClientViewProps {
  reports: SerializedCadWeeklyReport[];
  projects: ProjectOption[];
}

function countMatrixDays(
  matrix: Record<string, DayFlags>,
  prefix?: string
): number {
  let count = 0;
  Object.entries(matrix || {}).forEach(([code, days]) => {
    if (prefix && !code.startsWith(prefix)) return;
    if (days && typeof days === "object") {
      Object.values(days).forEach((v) => {
        if (v === true) count++;
      });
    }
  });
  return count;
}

export function OF001CadClientView({
  reports,
  projects,
}: OF001CadClientViewProps) {
  const settings = useCompanySettings();

  const [activeTab, setActiveTab] = useState<
    "register" | "causes" | "events" | "correspondence"
  >("register");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");

  const [inspectReport, setInspectReport] =
    useState<SerializedCadWeeklyReport | null>(null);
  const [printReport, setPrintReport] =
    useState<SerializedCadWeeklyReport | null>(null);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchProj =
        selectedProjectId === "ALL" || r.projectId === selectedProjectId;
      const matchStatus =
        selectedStatus === "ALL" || r.status === selectedStatus;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        r.reportNo.toLowerCase().includes(q) ||
        r.projectName.toLowerCase().includes(q) ||
        r.clientName.toLowerCase().includes(q) ||
        r.consultantName.toLowerCase().includes(q) ||
        (r.linkedClaimNo && r.linkedClaimNo.toLowerCase().includes(q));
      return matchProj && matchStatus && matchSearch;
    });
  }, [reports, selectedProjectId, selectedStatus, searchTerm]);

  const kpis = useMemo(() => {
    let totalCauseDays = 0;
    let totalEvents = 0;
    let totalLettersDays = 0;
    let escalatedCount = 0;
    let approvedCount = 0;

    filteredReports.forEach((r) => {
      totalCauseDays += countMatrixDays(r.causesMatrix);
      totalLettersDays += countMatrixDays(r.correspondenceMatrix);
      totalEvents += r.claimEvents.length;
      if (r.claimId) escalatedCount++;
      if (r.status === "APPROVED") approvedCount++;
    });

    return {
      totalReports: filteredReports.length,
      totalCauseDays,
      totalEvents,
      totalLettersDays,
      escalatedCount,
      approvedCount,
    };
  }, [filteredReports]);

  // Cause-by-cause aggregation across filtered reports
  const causeStats = useMemo(() => {
    const map: Record<
      string,
      { days: number; reportsAffected: number; events: number }
    > = {};
    CAUSE_GROUPS.forEach((g) => {
      g.items.forEach((it) => {
        map[it.code] = { days: 0, reportsAffected: 0, events: 0 };
      });
    });

    filteredReports.forEach((r) => {
      Object.entries(r.causesMatrix || {}).forEach(([code, days]) => {
        if (!map[code]) return;
        let reportHad = false;
        Object.values(days || {}).forEach((val) => {
          if (val === true) {
            map[code].days++;
            reportHad = true;
          }
        });
        if (reportHad) map[code].reportsAffected++;
      });

      r.claimEvents.forEach((evt) => {
        if (evt.issueNo && map[evt.issueNo]) {
          map[evt.issueNo].events++;
        }
      });
    });

    return map;
  }, [filteredReports]);

  // Flatten all events across filtered reports
  const allEvents = useMemo(() => {
    const list: Array<
      ClaimEventItem & {
        reportNo: string;
        projectName: string;
        linkedClaimNo: string | null;
      }
    > = [];
    filteredReports.forEach((r) => {
      r.claimEvents.forEach((evt) => {
        list.push({
          ...evt,
          reportNo: r.reportNo,
          projectName: r.projectName,
          linkedClaimNo: r.linkedClaimNo,
        });
      });
    });
    return list;
  }, [filteredReports]);

  const handleExportExcel = () => {
    const items: OF001CadItem[] = filteredReports.map((r) => ({
      reportNo: r.reportNo,
      docRef: r.docRef,
      projectName: r.projectName,
      projectLocation: r.projectLocation,
      contractNo: r.contractNo || "PRIME-CON",
      clientName: r.clientName,
      consultantName: r.consultantName,
      weekNo: r.weekNo,
      weekWindow: `${formatDeterministicDate(r.weekStartDate)} – ${formatDeterministicDate(r.weekEndDate)}`,
      designDays: countMatrixDays(r.causesMatrix, "1."),
      workOrderDays: countMatrixDays(r.causesMatrix, "2."),
      suspensionDays: countMatrixDays(r.causesMatrix, "3."),
      correspondenceDays: countMatrixDays(r.correspondenceMatrix),
      eventsCount: r.claimEvents.length,
      linkedClaimNo: r.linkedClaimNo || "—",
      preparedBy: r.preparedBy,
      approvedBy: r.approvedBy || "Pending",
      status: r.status,
    }));

    const selectedProjName =
      selectedProjectId === "ALL"
        ? "All Projects"
        : projects.find((p) => p.id === selectedProjectId)?.name ||
          "Selected Project";

    const xml = buildOF001CadExcelXml(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: "Contract Administration Department (CAD)",
        filterProject: selectedProjName,
        totalReports: kpis.totalReports,
        totalCauseDays: kpis.totalCauseDays,
        totalEvents: kpis.totalEvents,
        escalatedCount: kpis.escalatedCount,
        approvedCount: kpis.approvedCount,
        items,
      },
      {
        companyNameAm: settings?.companyNameAm,
        companyNameEn: settings?.companyNameEn,
      }
    );

    downloadStyledExcelFile(
      xml,
      `OF-001_CAD_Weekly_FollowUp_${new Date().toISOString().split("T")[0]}.xls`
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
      case "CHECKED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            <ShieldCheck className="w-3 h-3" /> Checked
          </span>
        );
      case "SUBMITTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300">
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
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 border-b border-teal-800/40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <Link
                  href="/contracts/cad-followup"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to CAD Follow-Up Hub
                </Link>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  FORM OF/TNT/CAD/01 &bull; MODEL CAD-01
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                <ClipboardList className="w-7 h-7 text-teal-400 shrink-0" />
                Weekly Contractual Follow-Up &amp; Contemporary Records Dossier
              </h1>
              <p className="text-xs sm:text-sm text-teal-200/90 font-medium">
                ሳምንታዊ የኮንትራት ክትትል ሪፖርት እና የወቅታዊ መረጃ መዝገብ &bull; FIDIC 1999 Sub-Clauses 20.1 &amp; 8.4
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white shadow-lg shadow-teal-900/30 transition-all cursor-pointer"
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
              <div className="flex items-center justify-between text-teal-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Weekly Dossiers Filed
                </span>
                <ClipboardList className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalReports}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {kpis.approvedCount} Approved &bull; የጸደቁ ሪፖርቶች
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-amber-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Flagged Cause-Days
                </span>
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalCauseDays}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Design / Work Order / Suspension Days
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-rose-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Claim Events &amp; Cl. 20.1
                </span>
                <Gavel className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalEvents}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {kpis.escalatedCount} Escalated to Formal Claims
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="flex items-center justify-between text-sky-300 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Site Correspondence Days
                </span>
                <Mail className="w-4 h-4" />
              </div>
              <div className="text-2xl font-black text-white font-mono">
                {kpis.totalLettersDays}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Incoming &amp; Outgoing Letters Logged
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
              placeholder="Search report #, project, client, consultant, or linked claim..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2"
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="CHECKED">Checked</option>
              <option value="APPROVED">Approved</option>
            </select>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Weekly Dossier Register
          </button>
          <button
            onClick={() => setActiveTab("causes")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "causes"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            2. Page 1: Causes Matrix (1.1 – 3.5)
          </button>
          <button
            onClick={() => setActiveTab("events")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "events"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Gavel className="w-4 h-4" />
            3. Page 2: Claim Events &amp; Cl. 20.1 Log
          </button>
          <button
            onClick={() => setActiveTab("correspondence")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === "correspondence"
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100"
            }`}
          >
            <Mail className="w-4 h-4" />
            4. Page 3: Correspondence &amp; Governance
          </button>
        </div>

        {/* TAB 1: MASTER REGISTER */}
        {activeTab === "register" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3.5 px-4">Report No &amp; Ref</th>
                    <th className="py-3.5 px-4">Project &amp; Client</th>
                    <th className="py-3.5 px-4">Week Window</th>
                    <th className="py-3.5 px-4 text-center">Cause-Days</th>
                    <th className="py-3.5 px-4 text-center">Events</th>
                    <th className="py-3.5 px-4">Linked Claim</th>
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
                        No CAD Weekly Follow-up Reports match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map((r) => (
                      <tr
                        key={r.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-slate-900 dark:text-white">
                            {r.reportNo}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {r.docRef} &bull; Issue {r.issueNo}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold">
                            [{r.projectCode}] {r.projectName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {r.clientName} &bull; Eng: {r.consultantName}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-teal-700 dark:text-teal-400">
                            Week {r.weekNo}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {formatDeterministicDate(r.weekStartDate)} –{" "}
                            {formatDeterministicDate(r.weekEndDate)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold">
                          {countMatrixDays(r.causesMatrix)} d
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold">
                          {r.claimEvents.length}
                        </td>
                        <td className="py-3.5 px-4">
                          {r.linkedClaimNo ? (
                            <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 font-mono text-[11px] font-bold">
                              {r.linkedClaimNo}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {getStatusBadge(r.status)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setInspectReport(r)}
                              title="Inspect 3-Page Dossier"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPrintReport(r)}
                              title="Print Official 3-Page Form"
                              className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 dark:bg-teal-900/30 dark:hover:bg-teal-900/50 text-teal-700 dark:text-teal-300 cursor-pointer"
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

        {/* TAB 2: CAUSES MATRIX */}
        {activeTab === "causes" && (
          <div className="space-y-4">
            {CAUSE_GROUPS.map((group) => (
              <div
                key={group.category}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm"
              >
                <div className="px-5 py-3 bg-slate-100 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold">{group.category}</h3>
                    <p className="text-[11px] text-teal-700 dark:text-teal-400">
                      {group.categoryAm}
                    </p>
                  </div>
                </div>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 uppercase">
                      <th className="py-2.5 px-4 w-20">Code</th>
                      <th className="py-2.5 px-4">
                        Cause of Claim Description (EN / AM)
                      </th>
                      <th className="py-2.5 px-4 text-center">
                        Affected Reports
                      </th>
                      <th className="py-2.5 px-4 text-center">
                        Flagged Site Days
                      </th>
                      <th className="py-2.5 px-4 text-center">
                        Detailed Events
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {group.items.map((item) => {
                      const st = causeStats[item.code] || {
                        days: 0,
                        reportsAffected: 0,
                        events: 0,
                      };
                      return (
                        <tr
                          key={item.code}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/30"
                        >
                          <td className="py-3 px-4 font-mono font-bold text-teal-700 dark:text-teal-400">
                            {item.code}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold">{item.label}</div>
                            <div className="text-[11px] text-slate-500">
                              {item.labelAm}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center font-mono">
                            {st.reportsAffected}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold">
                            <span
                              className={`px-2 py-0.5 rounded-md ${
                                st.days > 0
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                                  : "text-slate-400"
                              }`}
                            >
                              {st.days} d
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold">
                            {st.events}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: CLAIM EVENTS LOG */}
        {activeTab === "events" && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <h2 className="text-sm font-bold">
                Page 2: Detailed Contemporary Claim Events Log (FIDIC Cl. 20.1)
              </h2>
              <p className="text-xs text-slate-500">
                Chronological register of site disruptions, causes, cost/time effects, and mitigation actions recorded across weekly reports.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-3 px-4">Date &amp; Report</th>
                    <th className="py-3 px-4">Issue Code</th>
                    <th className="py-3 px-4">Event Description</th>
                    <th className="py-3 px-4">Contractual Effect</th>
                    <th className="py-3 px-4">Action Taken</th>
                    <th className="py-3 px-4">Claim Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allEvents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center text-slate-500"
                      >
                        No detailed claim events logged in the filtered reports.
                      </td>
                    </tr>
                  ) : (
                    allEvents.map((evt, idx) => (
                      <tr
                        key={idx}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold">{evt.date}</div>
                          <div className="text-[11px] text-slate-500">
                            {evt.reportNo} &bull; {evt.projectName}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-teal-700 dark:text-teal-400">
                          {evt.issueNo}
                        </td>
                        <td className="py-3 px-4 max-w-xs">{evt.description}</td>
                        <td className="py-3 px-4 max-w-xs text-rose-700 dark:text-rose-400">
                          {evt.effect}
                        </td>
                        <td className="py-3 px-4 max-w-xs">{evt.actionTaken}</td>
                        <td className="py-3 px-4 font-mono">
                          {evt.linkedClaimNo || "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: CORRESPONDENCE & GOVERNANCE */}
        {activeTab === "correspondence" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    Page 3: Incoming &amp; Outgoing Correspondence Summary
                  </h3>
                  <p className="text-xs text-slate-500">
                    ገቢ እና ወጪ ደብዳቤዎች ክትትል (Client, Consultant, Others)
                  </p>
                </div>
              </div>
              <div className="space-y-3 text-xs">
                {CORRESPONDENCE_GROUPS.map((g) => (
                  <div
                    key={g.category}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="font-bold text-slate-900 dark:text-white">
                      {g.category} ({g.categoryAm})
                    </div>
                    {g.items.map((it) => {
                      const days = filteredReports.reduce(
                        (acc, r) =>
                          acc + countMatrixDays(r.correspondenceMatrix, it.code),
                        0
                      );
                      return (
                        <div
                          key={it.code}
                          className="flex items-center justify-between py-1 border-t border-slate-100 dark:border-slate-800"
                        >
                          <span>
                            <b>{it.displayCode}</b> {it.label}{" "}
                            <span className="text-slate-400">
                              ({it.labelAm})
                            </span>
                          </span>
                          <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                            {days} logged days
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    4-Tier Contemporary Record Verification Governance
                  </h3>
                  <p className="text-xs text-slate-500">
                    የወቅታዊ መረጃ ማረጋገጫ የፊርማ ሥልጣን መዋቅር
                  </p>
                </div>
              </div>
              <div className="space-y-2.5 text-xs">
                {[
                  {
                    tier: "Tier 1 — Site Contract Engineer / QS",
                    am: "ያዘጋጀው የሳይት ኮንትራት መሐንዲስ",
                    desc: "Daily logging of Design, WO, Suspension & Correspondence flags (Mon–Sun)",
                  },
                  {
                    tier: "Tier 2 — Project Manager",
                    am: "ያረጋገጠው የፕሮጀክት ሥራ አስኪያጅ",
                    desc: "Site verification of delay causes and claim event accuracy",
                  },
                  {
                    tier: "Tier 3 — Head Office CAD Manager",
                    am: "የኮንትራት አስተዳደር መምሪያ ኃላፊ",
                    desc: "28-Day FIDIC Cl. 20.1 Notice & EOT Escalation Assessment",
                  },
                  {
                    tier: "Tier 4 — Operations / Managing Director",
                    am: "ያጸደቀው ዋና ሥራ አስኪያጅ",
                    desc: "Final Archival Approval & Formal Claim Evidentiary Lock",
                  },
                ].map((t, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                  >
                    <div className="font-bold">{t.tier}</div>
                    <div className="text-[11px] text-teal-700 dark:text-teal-400">
                      {t.am}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {t.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {inspectReport && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div>
                <span className="text-[11px] font-mono font-bold text-teal-600 dark:text-teal-400">
                  {inspectReport.docRef} &bull; Week {inspectReport.weekNo}
                </span>
                <h3 className="text-lg font-black">{inspectReport.reportNo}</h3>
              </div>
              <button
                onClick={() => setInspectReport(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div>
                  <div className="text-slate-500">Project</div>
                  <div className="font-bold">{inspectReport.projectName}</div>
                </div>
                <div>
                  <div className="text-slate-500">Client</div>
                  <div className="font-bold">{inspectReport.clientName}</div>
                </div>
                <div>
                  <div className="text-slate-500">Consultant</div>
                  <div className="font-bold">
                    {inspectReport.consultantName}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Prepared / Approved</div>
                  <div className="font-bold">
                    {inspectReport.preparedBy} /{" "}
                    {inspectReport.approvedBy || "Pending"}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Claim Events ({inspectReport.claimEvents.length})
                </h4>
                {inspectReport.claimEvents.length === 0 ? (
                  <p className="text-slate-400 italic">
                    No detailed claim events recorded this week.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {inspectReport.claimEvents.map((ev, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800"
                      >
                        <div className="font-mono font-bold text-teal-600">
                          {ev.date} &bull; Issue {ev.issueNo}
                        </div>
                        <div className="font-semibold mt-1">
                          {ev.description}
                        </div>
                        <div className="text-slate-500 mt-1">
                          <b>Effect:</b> {ev.effect} | <b>Action:</b>{" "}
                          {ev.actionTaken}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setPrintReport(inspectReport);
                    setInspectReport(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Official 3-Page Form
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
                className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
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
                  <div className="font-bold">Form: {printReport.docRef}</div>
                  <div>
                    Issue: {printReport.issueNo} &bull; Pages:{" "}
                    {printReport.pageTotal}
                  </div>
                  <div>Ref: {printReport.reportNo}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-300">
                <h2 className="text-sm font-black uppercase">
                  WEEKLY CONTRACTUAL FOLLOW-UP &amp; CONTEMPORARY RECORDS REPORT
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  ሳምንታዊ የኮንትራት ክትትል ሪፖርት (FIDIC Cl. 20.1 Contemporary Records)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs border-b border-slate-300 pb-2">
                <div>
                  <b>Project:</b> {printReport.projectName} (
                  {printReport.projectLocation})
                </div>
                <div>
                  <b>Week {printReport.weekNo}:</b>{" "}
                  {formatDeterministicDate(printReport.weekStartDate)} –{" "}
                  {formatDeterministicDate(printReport.weekEndDate)}
                </div>
                <div>
                  <b>Client:</b> {printReport.clientName}
                </div>
                <div>
                  <b>Consultant:</b> {printReport.consultantName}
                </div>
              </div>

              {/* Page 1 Causes Matrix */}
              <div>
                <h3 className="text-xs font-black uppercase mb-1">
                  Page 1: Causes of Claim – Weekly Follow-Up Matrix
                </h3>
                <table className="w-full text-[10px] border-collapse">
                  <thead>
                    <tr className="bg-slate-800 text-white">
                      <th className="border border-slate-900 p-1">Code</th>
                      <th className="border border-slate-900 p-1 text-left">
                        Cause / ምክንያት
                      </th>
                      {DAYS_OF_WEEK.map((d) => (
                        <th key={d.key} className="border border-slate-900 p-1">
                          {d.label.slice(0, 3)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CAUSE_GROUPS.flatMap((g) => g.items).map((item) => {
                      const flags = printReport.causesMatrix[item.code] || {};
                      return (
                        <tr key={item.code}>
                          <td className="border border-slate-300 p-1 font-mono text-center font-bold">
                            {item.code}
                          </td>
                          <td className="border border-slate-300 p-1">
                            {item.label} ({item.labelAm})
                          </td>
                          {DAYS_OF_WEEK.map((d) => (
                            <td
                              key={d.key}
                              className="border border-slate-300 p-1 text-center font-bold"
                            >
                              {(flags as any)[d.key] ? "YES" : "—"}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Page 2 Claim Events */}
              <div>
                <h3 className="text-xs font-black uppercase mb-1">
                  Page 2: Detailed Information of Claim Events
                </h3>
                <table className="w-full text-[10px] border-collapse">
                  <thead>
                    <tr className="bg-slate-800 text-white">
                      <th className="border border-slate-900 p-1">Date</th>
                      <th className="border border-slate-900 p-1">Issue</th>
                      <th className="border border-slate-900 p-1 text-left">
                        Description
                      </th>
                      <th className="border border-slate-900 p-1 text-left">
                        Effect &amp; Action Taken
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {printReport.claimEvents.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="border border-slate-300 p-2 text-center text-slate-500"
                        >
                          No claim events logged for this week.
                        </td>
                      </tr>
                    ) : (
                      printReport.claimEvents.map((ev, i) => (
                        <tr key={i}>
                          <td className="border border-slate-300 p-1 font-mono">
                            {ev.date}
                          </td>
                          <td className="border border-slate-300 p-1 font-mono text-center">
                            {ev.issueNo}
                          </td>
                          <td className="border border-slate-300 p-1">
                            {ev.description}
                          </td>
                          <td className="border border-slate-300 p-1">
                            <b>Effect:</b> {ev.effect} &bull; <b>Action:</b>{" "}
                            {ev.actionTaken}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-3 gap-3 text-[10px] pt-2">
                <div className="border border-slate-400 p-2">
                  <div className="font-bold">1. Prepared By (Site CAD)</div>
                  <div className="mt-1">{printReport.preparedBy}</div>
                  <div className="mt-4 border-t border-slate-300 pt-1 text-slate-500">
                    Sign / Date
                  </div>
                </div>
                <div className="border border-slate-400 p-2">
                  <div className="font-bold">2. Checked By (Project Mgr)</div>
                  <div className="mt-1">
                    {printReport.checkedBy || "Pending Review"}
                  </div>
                  <div className="mt-4 border-t border-slate-300 pt-1 text-slate-500">
                    Sign / Date
                  </div>
                </div>
                <div className="border border-slate-400 p-2">
                  <div className="font-bold">3. Approved By (HO CAD/MD)</div>
                  <div className="mt-1">
                    {printReport.approvedBy || "Pending Approval"}
                  </div>
                  <div className="mt-4 border-t border-slate-300 pt-1 text-slate-500">
                    Sign / Date
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
