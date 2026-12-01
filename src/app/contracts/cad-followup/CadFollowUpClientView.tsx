"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  Calendar,
  Search,
  Filter,
  Plus,
  Printer,
  Edit,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Building2,
  ChevronRight,
  ExternalLink,
  ClipboardList,
  Layers,
  ArrowRight,
  FileCheck2,
  Sparkles,
  Mail,
  Gavel,
  Download,
  BarChart3,
} from "lucide-react";
import {
  CadReportEditorModal,
  PrintCadReportModal,
  SignCadReportModal,
  DeleteCadReportModal,
  EscalateToClaimModal,
  ProjectOption,
  ContractOption,
  CAUSE_GROUPS,
  CORRESPONDENCE_GROUPS,
} from "./CadFollowUpModals";

export function CadFollowUpClientView({
  reports,
  projects,
  contracts,
}: {
  reports: any[];
  projects: ProjectOption[];
  contracts: ContractOption[];
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [activeViewTab, setActiveViewTab] = useState<"reports" | "heatmap">("reports");

  // Modal States
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<any | null>(null);

  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [printingReport, setPrintingReport] = useState<any | null>(null);

  const [isSignOpen, setIsSignOpen] = useState(false);
  const [signingReport, setSigningReport] = useState<any | null>(null);
  const [targetStatus, setTargetStatus] = useState<"SUBMITTED" | "CHECKED" | "APPROVED">("SUBMITTED");

  const [isEscalateOpen, setIsEscalateOpen] = useState(false);
  const [escalatingReport, setEscalatingReport] = useState<any | null>(null);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingReport, setDeletingReport] = useState<any | null>(null);

  // Filtered reports
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchSearch =
        !searchTerm.trim() ||
        r.reportNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.projectName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.consultantName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.projectLocation?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchProject = selectedProjectId === "ALL" || r.projectId === selectedProjectId;
      const matchStatus = selectedStatus === "ALL" || r.status === selectedStatus;

      return matchSearch && matchProject && matchStatus;
    });
  }, [reports, searchTerm, selectedProjectId, selectedStatus]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    let totalReports = reports.length;
    let totalEventsLogged = 0;
    let totalFlaggedCauses = 0;
    let approvedCount = 0;

    reports.forEach((r) => {
      if (r.status === "APPROVED") approvedCount++;
      if (Array.isArray(r.claimEvents)) {
        totalEventsLogged += r.claimEvents.length;
      }
      if (r.causesMatrix && typeof r.causesMatrix === "object") {
        Object.values(r.causesMatrix).forEach((dayMap: any) => {
          if (dayMap && typeof dayMap === "object") {
            Object.values(dayMap).forEach((val) => {
              if (val === true) totalFlaggedCauses++;
            });
          }
        });
      }
    });

    return { totalReports, totalEventsLogged, totalFlaggedCauses, approvedCount };
  }, [reports]);

  // Aggregate stats per cause across all reports
  const causeAggregates = useMemo(() => {
    const map: Record<string, { days: number; projects: Set<string>; eventsCount: number }> = {};
    CAUSE_GROUPS.forEach((g) => {
      g.items.forEach((it) => {
        map[it.code] = { days: 0, projects: new Set<string>(), eventsCount: 0 };
      });
    });

    reports.forEach((r) => {
      if (r.causesMatrix && typeof r.causesMatrix === "object") {
        Object.entries(r.causesMatrix).forEach(([code, dayMap]: [string, any]) => {
          if (map[code] && dayMap && typeof dayMap === "object") {
            let flaggedInThisReport = false;
            Object.values(dayMap).forEach((val) => {
              if (val === true) {
                map[code].days++;
                flaggedInThisReport = true;
              }
            });
            if (flaggedInThisReport && r.projectName) {
              map[code].projects.add(r.projectName);
            }
          }
        });
      }

      if (Array.isArray(r.claimEvents)) {
        r.claimEvents.forEach((evt: any) => {
          if (evt.issueNo && map[evt.issueNo]) {
            map[evt.issueNo].eventsCount++;
          }
        });
      }
    });

    return map;
  }, [reports]);

  // CSV Schedule Export
  const handleExportCSV = () => {
    const headers = [
      "Report No",
      "Document Ref",
      "Issue No",
      "Week No",
      "Week Start Date",
      "Week End Date",
      "Project Code/Name",
      "Location",
      "Client",
      "Consultant",
      "Contractor",
      "Events Count",
      "Status",
      "Prepared By",
      "Checked By",
      "Approved By",
      "Linked Claim ID",
    ];

    const rows = filteredReports.map((r) => [
      `"${r.reportNo}"`,
      `"${r.docRef || "OF/TNT/CAD/01"}"`,
      `"${r.issueNo || "1"}"`,
      r.weekNo || "",
      new Date(r.weekStartDate).toISOString().split("T")[0],
      new Date(r.weekEndDate).toISOString().split("T")[0],
      `"${(r.projectName || "").replace(/"/g, '""')}"`,
      `"${(r.projectLocation || "").replace(/"/g, '""')}"`,
      `"${(r.clientName || "").replace(/"/g, '""')}"`,
      `"${(r.consultantName || "").replace(/"/g, '""')}"`,
      `"${(r.contractorName || "").replace(/"/g, '""')}"`,
      Array.isArray(r.claimEvents) ? r.claimEvents.length : 0,
      r.status,
      `"${(r.preparedBy || "").replace(/"/g, '""')}"`,
      `"${(r.checkedBy || "").replace(/"/g, '""')}"`,
      `"${(r.approvedBy || "").replace(/"/g, '""')}"`,
      `"${r.claimId || ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `TNT_Weekly_CAD_FollowUp_Register_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenNew = () => {
    setEditingReport(null);
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (report: any) => {
    setEditingReport(report);
    setIsEditorOpen(true);
  };

  const handleOpenPrint = (report: any) => {
    setPrintingReport(report);
    setIsPrintOpen(true);
  };

  const handleOpenSign = (report: any, nextStatus: "SUBMITTED" | "CHECKED" | "APPROVED") => {
    setSigningReport(report);
    setTargetStatus(nextStatus);
    setIsSignOpen(true);
  };

  const handleOpenDelete = (report: any) => {
    setDeletingReport(report);
    setIsDeleteOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Approved
          </span>
        );
      case "CHECKED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <ShieldCheck className="w-3 h-3" />
            Checked
          </span>
        );
      case "SUBMITTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-200">
            <Clock className="w-3 h-3" />
            Submitted
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            Draft
          </span>
        );
    }
  };

  const getCausesSummary = (matrix: any) => {
    if (!matrix || typeof matrix !== "object") return null;
    let designCount = 0;
    let woCount = 0;
    let suspCount = 0;

    Object.entries(matrix).forEach(([code, days]: [string, any]) => {
      const hasAnyYes = days && Object.values(days).some((v) => v === true);
      if (hasAnyYes) {
        if (code.startsWith("1.")) designCount++;
        else if (code.startsWith("2.")) woCount++;
        else if (code.startsWith("3.")) suspCount++;
      }
    });

    return (
      <div className="flex flex-wrap gap-1 text-[10px]">
        {designCount > 0 && (
          <span className="bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.2 rounded font-medium">
            {designCount} Design
          </span>
        )}
        {woCount > 0 && (
          <span className="bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.2 rounded font-medium">
            {woCount} Work Orders
          </span>
        )}
        {suspCount > 0 && (
          <span className="bg-rose-50 text-rose-700 border border-rose-200 px-1.5 py-0.2 rounded font-medium">
            {suspCount} Suspensions
          </span>
        )}
        {designCount === 0 && woCount === 0 && suspCount === 0 && (
          <span className="text-slate-400 italic">No causes flagged</span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              OF/TNT/CAD/01
            </span>
            <span className="text-xs text-slate-500 font-medium">Issue № 1 • 3-Page Follow-up Form</span>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">
              FIDIC Cl. 20.1 & 8.4 Contemporary Records
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Weekly Contractual Follow-up Reports
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            ሳምንታዊ የኮንትራት ክትትል ሪፖርት • Systematic tracking of Design Issues, Work Orders, Work Suspensions, and Site Correspondence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/contracts/cad-followup/reports/of-001"
            className="px-3.5 py-2 border border-teal-200 bg-teal-50 hover:bg-teal-100 rounded-xl text-xs font-bold text-teal-800 flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <FileText className="w-4 h-4 text-teal-600" />
            <span>Official Dossier (OF-001)</span>
          </Link>
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors shadow-xs"
            title="Export CSV Register"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
          </button>

          <Link
            href="/contracts/claims"
            className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <span>Claims & EOT (Cl. 20.1)</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </Link>
          <button
            onClick={handleOpenNew}
            className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>New Weekly Report (OF/TNT/CAD/01)</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Total Reports Filed
            </span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">
              {metrics.totalReports}
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Model OF/TNT/CAD/01 dossiers
            </span>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <ClipboardList className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Flagged Cause Days
            </span>
            <span className="text-2xl font-black text-amber-700 mt-1 block">
              {metrics.totalFlaggedCauses}
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Daily claim cause occurrences
            </span>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Claim Events Logged
            </span>
            <span className="text-2xl font-black text-sky-700 mt-1 block">
              {metrics.totalEventsLogged}
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Detailed Page 2 claim log entries
            </span>
          </div>
          <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Approved Dossiers
            </span>
            <span className="text-2xl font-black text-emerald-800 mt-1 block">
              {metrics.approvedCount}
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Fully checked & department sealed
            </span>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex border-b border-slate-200 gap-2 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveViewTab("reports")}
          className={`pb-2.5 px-4 border-b-2 flex items-center gap-1.5 transition-colors ${
            activeViewTab === "reports"
              ? "border-emerald-600 text-emerald-800 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>Weekly Follow-up Dossiers (OF/TNT/CAD/01)</span>
          <span className="bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded-full text-[10px]">
            {filteredReports.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveViewTab("heatmap")}
          className={`pb-2.5 px-4 border-b-2 flex items-center gap-1.5 transition-colors ${
            activeViewTab === "heatmap"
              ? "border-emerald-600 text-emerald-800 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Claim Causes Risk Heatmap & Trend Summary</span>
        </button>
      </div>

      {activeViewTab === "reports" ? (
        <>
          {/* Filter and Search Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search report №, project, client, location..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="rounded-xl border border-slate-200 py-1.5 px-3 text-xs bg-white text-slate-700 font-medium"
                >
                  <option value="ALL">All Project Sites</option>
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
                className="rounded-xl border border-slate-200 py-1.5 px-3 text-xs bg-white text-slate-700 font-medium"
              >
                <option value="ALL">All Workflow Statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="CHECKED">Checked</option>
                <option value="APPROVED">Approved</option>
              </select>
            </div>
          </div>

          {/* Reports Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Document / Report №</th>
                    <th className="py-3 px-4">Week Period</th>
                    <th className="py-3 px-4">Project & Location</th>
                    <th className="py-3 px-4">Causes of Claim (P1)</th>
                    <th className="py-3 px-4 text-center">Events Logged (P2)</th>
                    <th className="py-3 px-4">Status & Signatures</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="font-bold text-slate-600">No weekly follow-up reports found</p>
                        <p className="text-[11px] mt-0.5">
                          Create your first weekly report using the button above.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map((report) => {
                      const eventCount = Array.isArray(report.claimEvents) ? report.claimEvents.length : 0;
                      const startStr = new Date(report.weekStartDate).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                      });
                      const endStr = new Date(report.weekEndDate).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      });

                      return (
                        <tr key={report.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-medium">
                            <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{report.reportNo}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {report.docRef || "OF/TNT/CAD/01"} • Issue {report.issueNo || "1"}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-800 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              <span>{startStr} – {endStr}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {report.weekNo ? `Week ${report.weekNo}` : "Standard Week"}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{report.projectName}</div>
                            <div className="text-[10px] text-slate-500 truncate max-w-xs">
                              {report.projectLocation}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              Client: {report.clientName}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            {getCausesSummary(report.causesMatrix)}
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            {eventCount > 0 ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                {eventCount} {eventCount === 1 ? "Event" : "Events"}
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">None</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div>{getStatusBadge(report.status)}</div>
                            <div className="text-[10px] text-slate-500 mt-1">
                              Prep: {report.preparedBy}
                              {report.checkedBy && ` • Chk: ${report.checkedBy}`}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenPrint(report)}
                                title="Print Official 3-Page Dossier (OF/TNT/CAD/01)"
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                              >
                                <Printer className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => handleOpenEdit(report)}
                                title="Edit Report"
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:text-sky-700 hover:bg-sky-50 transition-colors"
                              >
                                <Edit className="w-4 h-4" />
                              </button>

                              {Array.isArray(report.claimEvents) && report.claimEvents.length > 0 && (
                                report.claimId ? (
                                  <Link
                                    href="/contracts/claims"
                                    title="Linked to Formal FIDIC Claim Notice (Cl. 20.1)"
                                    className="p-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 transition-colors"
                                  >
                                    <Gavel className="w-4 h-4" />
                                  </Link>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setEscalatingReport(report);
                                      setIsEscalateOpen(true);
                                    }}
                                    title="Escalate Event to Formal Notice of Claim (FIDIC Cl. 20.1)"
                                    className="p-1.5 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 hover:border-amber-300 transition-colors"
                                  >
                                    <Gavel className="w-4 h-4" />
                                  </button>
                                )
                              )}

                              {report.status === "DRAFT" && (
                                <button
                                  onClick={() => handleOpenSign(report, "SUBMITTED")}
                                  title="Submit for Checking"
                                  className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-lg text-[10px] font-bold transition-colors"
                                >
                                  Submit
                                </button>
                              )}

                              {report.status === "SUBMITTED" && (
                                <button
                                  onClick={() => handleOpenSign(report, "CHECKED")}
                                  title="Check & Endorse"
                                  className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg text-[10px] font-bold transition-colors"
                                >
                                  Check
                                </button>
                              )}

                              {report.status === "CHECKED" && (
                                <button
                                  onClick={() => handleOpenSign(report, "APPROVED")}
                                  title="Final Department Approval"
                                  className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-bold transition-colors"
                                >
                                  Approve
                                </button>
                              )}

                              {report.status !== "APPROVED" && (
                                <button
                                  onClick={() => handleOpenDelete(report)}
                                  title="Delete Report"
                                  className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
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
        </>
      ) : (
        /* HEATMAP / EXECUTIVE MONTHLY SUMMARY VIEW */
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Departmental Claim Causes Trend Matrix
                </h3>
                <p className="text-xs text-slate-500">
                  Aggregated contemporary cause occurrences tracked across all project sites from Form OF/TNT/CAD/01.
                </p>
              </div>
              <span className="px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-bold text-emerald-800">
                Active Projects Tracked: {projects.length}
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Claim Cause Category & Code</th>
                    <th className="py-3 px-4 text-center">Total Incident Days</th>
                    <th className="py-3 px-4">Projects Affected</th>
                    <th className="py-3 px-4 text-center">Events Logged (P2)</th>
                    <th className="py-3 px-4 text-center">Risk Assessment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {CAUSE_GROUPS.map((grp) => (
                    <React.Fragment key={grp.category}>
                      <tr className="bg-slate-100/80 font-bold text-slate-900">
                        <td colSpan={5} className="py-2 px-4">
                          {grp.category} • <span className="font-normal text-slate-600">{grp.categoryAm}</span>
                        </td>
                      </tr>
                      {grp.items.map((item) => {
                        const agg = causeAggregates[item.code] || { days: 0, projects: new Set(), eventsCount: 0 };
                        const projectList = Array.from(agg.projects);
                        const isHigh = agg.days >= 5;
                        const isMed = agg.days >= 1 && agg.days < 5;

                        return (
                          <tr key={item.code} className="hover:bg-slate-50/80">
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span className="font-mono text-emerald-700">{item.code}</span>
                                <span>{item.label}</span>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">{item.labelAm}</div>
                            </td>

                            <td className="py-3 px-4 text-center font-bold font-mono text-sm">
                              {agg.days > 0 ? (
                                <span className={isHigh ? "text-rose-600" : "text-amber-600"}>
                                  {agg.days} {agg.days === 1 ? "day" : "days"}
                                </span>
                              ) : (
                                <span className="text-slate-400 font-normal">0</span>
                              )}
                            </td>

                            <td className="py-3 px-4">
                              {projectList.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  {projectList.map((pName) => (
                                    <span
                                      key={pName}
                                      className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px]"
                                    >
                                      {pName}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">No active impact</span>
                              )}
                            </td>

                            <td className="py-3 px-4 text-center">
                              {agg.eventsCount > 0 ? (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                                  {agg.eventsCount}
                                </span>
                              ) : (
                                <span className="text-slate-400">0</span>
                              )}
                            </td>

                            <td className="py-3 px-4 text-center">
                              {isHigh ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                  High Risk (FIDIC Notice Needed)
                                </span>
                              ) : isMed ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                  Moderate (Monitor Closely)
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Normal
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Editor Modal */}
      {isEditorOpen && (
        <CadReportEditorModal
          isOpen={isEditorOpen}
          onClose={() => setIsEditorOpen(false)}
          projects={projects}
          contracts={contracts}
          initialData={editingReport}
        />
      )}

      {/* Official 3-Page Printable Dossier Modal */}
      {isPrintOpen && (
        <PrintCadReportModal
          isOpen={isPrintOpen}
          onClose={() => setIsPrintOpen(false)}
          report={printingReport}
        />
      )}

      {/* Signing / Workflow Modal */}
      {isSignOpen && (
        <SignCadReportModal
          isOpen={isSignOpen}
          onClose={() => setIsSignOpen(false)}
          report={signingReport}
          targetStatus={targetStatus}
        />
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteOpen && (
        <DeleteCadReportModal
          isOpen={isDeleteOpen}
          onClose={() => setIsDeleteOpen(false)}
          report={deletingReport}
        />
      )}

      {/* Escalate to Formal Notice of Claim (Cl. 20.1) Modal */}
      {isEscalateOpen && (
        <EscalateToClaimModal
          isOpen={isEscalateOpen}
          onClose={() => setIsEscalateOpen(false)}
          report={escalatingReport}
        />
      )}
    </div>
  );
}
