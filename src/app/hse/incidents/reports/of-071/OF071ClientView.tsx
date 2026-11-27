"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  FileSpreadsheet,
  ArrowLeft,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowRight,
  ShieldAlert,
  AlertTriangle,
  UserCheck,
  HardHat,
  Users,
  Building,
  ChevronRight,
  Printer,
  Sparkles,
  Info,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF071HseExcelXml,
  downloadStyledExcelFile,
  OF071HseIncidentItem,
  OF071HseToolboxItem,
} from "@/lib/styledExcelExport";

export interface SerializedSafetyIncident {
  id: string;
  incidentNo: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  projectLocation: string | null;
  incidentDate: string;
  incidentDateEth: string;
  timeOfDay: string;
  exactLocation: string;
  shiftType: string;
  severity: string;
  injuryNature: string;
  bodyPartAffected: string;
  incidentDescription: string;
  immediateCauses: string;
  rootCauses: string;
  correctiveActions: string;
  preventativeMeasures: string;
  lostWorkDays: number;
  molsaNotified: boolean;
  safetyOfficerName: string;
  residentEngineerName: string;
  status: string;
}

export interface SerializedToolboxTalk {
  id: string;
  tbtNumber: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  talkDate: string;
  timeOfDay: string;
  siteLocation: string;
  tradeCrew: string;
  topicCategory: string;
  topicTitle: string;
  keyHazardsIdentified: string;
  controlMeasuresAgreed: string;
  attendeesCount: number;
  attendeeNames: string | null;
  leaderName: string;
  supervisorName: string;
  verifiedBy: string | null;
  safetyPledgeSigned: boolean;
  status: string;
}

export function OF071ClientView({
  incidents,
  toolboxTalks,
  projects,
}: {
  incidents: SerializedSafetyIncident[];
  toolboxTalks: SerializedToolboxTalk[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [activeTab, setActiveTab] = useState<"incidents" | "toolbox">("incidents");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(
    incidents[0]?.id || ""
  );

  // Filtered Incidents
  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const matchProject =
        selectedProjectId === "ALL" || inc.projectId === selectedProjectId;
      const matchSeverity =
        severityFilter === "ALL" ||
        inc.severity.toUpperCase() === severityFilter.toUpperCase();
      const s = searchTerm.toLowerCase();
      const matchSearch =
        !s ||
        inc.incidentNo.toLowerCase().includes(s) ||
        inc.employeeName.toLowerCase().includes(s) ||
        inc.projectName.toLowerCase().includes(s) ||
        inc.exactLocation.toLowerCase().includes(s) ||
        inc.incidentDescription.toLowerCase().includes(s);

      return matchProject && matchSeverity && matchSearch;
    });
  }, [incidents, selectedProjectId, severityFilter, searchTerm]);

  // Filtered Toolbox Talks
  const filteredToolboxTalks = useMemo(() => {
    return toolboxTalks.filter((tbt) => {
      const matchProject =
        selectedProjectId === "ALL" || tbt.projectId === selectedProjectId;
      const s = searchTerm.toLowerCase();
      const matchSearch =
        !s ||
        tbt.tbtNumber.toLowerCase().includes(s) ||
        tbt.topicTitle.toLowerCase().includes(s) ||
        tbt.projectName.toLowerCase().includes(s) ||
        tbt.tradeCrew.toLowerCase().includes(s);

      return matchProject && matchSearch;
    });
  }, [toolboxTalks, selectedProjectId, searchTerm]);

  // Active Selected Incident
  const activeIncident = useMemo(() => {
    return (
      filteredIncidents.find((i) => i.id === selectedIncidentId) ||
      filteredIncidents[0] ||
      null
    );
  }, [filteredIncidents, selectedIncidentId]);

  // KPIs
  const stats = useMemo(() => {
    const totalIncidents = incidents.length;
    const ltiCount = incidents.filter(
      (i) => i.severity === "LOST_TIME_INJURY" || i.severity === "PERMANENT_DISABILITY"
    ).length;
    const totalLostDays = incidents.reduce((acc, i) => acc + i.lostWorkDays, 0);
    const nearMissCount = incidents.filter((i) => i.severity === "NEAR_MISS").length;
    const totalTbt = toolboxTalks.length;
    const totalWorkersTrained = toolboxTalks.reduce(
      (acc, t) => acc + t.attendeesCount,
      0
    );

    return {
      totalIncidents,
      ltiCount,
      totalLostDays,
      nearMissCount,
      totalTbt,
      totalWorkersTrained,
    };
  }, [incidents, toolboxTalks]);

  // Export to Excel handler
  const handleExportExcel = () => {
    const exportIncidents: OF071HseIncidentItem[] = filteredIncidents.map((i) => ({
      id: i.id,
      incidentNo: i.incidentNo,
      employeeCode: i.employeeCode,
      employeeName: i.employeeName,
      department: i.department,
      projectCode: i.projectCode,
      projectName: i.projectName,
      incidentDate: i.incidentDate,
      incidentDateEth: i.incidentDateEth,
      timeOfDay: i.timeOfDay,
      exactLocation: i.exactLocation,
      shiftType: i.shiftType,
      severity: i.severity,
      injuryNature: i.injuryNature,
      bodyPartAffected: i.bodyPartAffected,
      incidentDescription: i.incidentDescription,
      immediateCauses: i.immediateCauses,
      rootCauses: i.rootCauses,
      correctiveActions: i.correctiveActions,
      preventativeMeasures: i.preventativeMeasures,
      lostWorkDays: i.lostWorkDays,
      molsaNotified: i.molsaNotified,
      safetyOfficerName: i.safetyOfficerName,
      residentEngineerName: i.residentEngineerName,
      status: i.status,
    }));

    const exportTbt: OF071HseToolboxItem[] = filteredToolboxTalks.map((t) => ({
      id: t.id,
      tbtNumber: t.tbtNumber,
      projectName: t.projectName,
      talkDate: t.talkDate,
      timeOfDay: t.timeOfDay,
      siteLocation: t.siteLocation,
      tradeCrew: t.tradeCrew,
      topicCategory: t.topicCategory,
      topicTitle: t.topicTitle,
      keyHazardsIdentified: t.keyHazardsIdentified,
      controlMeasuresAgreed: t.controlMeasuresAgreed,
      attendeesCount: t.attendeesCount,
      leaderName: t.leaderName,
      supervisorName: t.supervisorName,
    }));

    const xml = buildOF071HseExcelXml(
      { incidents: exportIncidents, toolboxTalks: exportTbt },
      {
        companyNameAm: settings.companyNameAm,
        companyNameEn: settings.companyNameEn,
      }
    );
    const filename = `OF071_HSE_Safety_Dossier_${new Date().toISOString().split("T")[0]}`;
    downloadStyledExcelFile(xml, filename);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls & Navigation (Hidden on print) */}
      <div className="print:hidden space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <Link
                href="/hse/incidents"
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Safety Management
              </Link>
              <span className="text-slate-300 dark:text-slate-700">&bull;</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                FORM OF/AGA/HSE/071 • ISSUE 01 / REV 02
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              Site Safety Incident, CAPA &amp; Toolbox Talk Dossier
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የስራ ቦታ ደህንነት አደጋ ምርመራ፣ የማስተካከያ እርምጃ እና የዕለት ቱልቦክስ ውይይት ሰነድ • Labour Proclamation 1156/2019 Part 7, MoLSA Statutory Notice &amp; ISO 45001:2018.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Official Excel (.xls)</span>
            </button>
            <PrintButton />
          </div>
        </div>

        {/* 5 KPI Scorecard Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <ShieldAlert className="w-4 h-4 text-red-600" />
              <span>Recorded Incidents</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.totalIncidents}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Across active construction sites
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Lost-Time Injuries (LTI)</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 font-mono">
              {stats.ltiCount}{" "}
              <span className="text-xs font-normal text-slate-500">
                ({stats.totalLostDays} days lost)
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Workdays lost to injury
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Near-Miss Saves</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
              {stats.nearMissCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Proactive hazard interventions
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Users className="w-4 h-4 text-sky-600" />
              <span>Toolbox Talk Briefings</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-sky-700 dark:text-sky-400 mt-1 font-mono">
              {stats.totalTbt}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Daily safety talks conducted
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <HardHat className="w-4 h-4 text-indigo-600" />
              <span>Workers Trained</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 font-mono">
              {stats.totalWorkersTrained}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Total operative attendances
            </div>
          </div>
        </div>

        {/* Section Tabs & Filter Toolbar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("incidents")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "incidents"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                }`}
              >
                Safety Incidents (Model SAF-01)
              </button>
              <button
                onClick={() => setActiveTab("toolbox")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "toolbox"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                }`}
              >
                Toolbox Talks (Form OF-071)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>

              {activeTab === "incidents" && (
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">All Severities</option>
                  <option value="NEAR_MISS">Near Miss</option>
                  <option value="FIRST_AID">First Aid</option>
                  <option value="MEDICAL_TREATMENT">Medical Treatment</option>
                  <option value="LOST_TIME_INJURY">Lost Time Injury</option>
                  <option value="FATALITY">Fatality</option>
                </select>
              )}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search incident #, TBT #, employee, location, hazards, controls..."
              className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* =========================================================================
          OFFICIAL FORM OF/AGA/HSE/071 DOSSIER VIEW
          ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 print:border-none print:p-0 print:shadow-none">
        {/* ISO Standard 3-Column Header */}
        <div className="border-2 border-emerald-900 rounded-xl overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 bg-emerald-950 text-white divide-y md:divide-y-0 md:divide-x divide-emerald-800">
            {/* Left: Logo & Org */}
            <div className="md:col-span-4 p-4 flex items-center gap-3.5">
              <div className="p-1 bg-white rounded-lg shrink-0">
                <CompanyLogo size="lg" variant="rounded" />
              </div>
              <div>
                <div className="font-extrabold text-sm sm:text-base tracking-tight leading-tight">
                  {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                </div>
                <div className="font-bold text-xs tracking-wider text-emerald-200">
                  {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                </div>
                <div className="text-[10px] text-emerald-300 mt-1 uppercase font-semibold">
                  Health, Safety &amp; Environment (HSE) Directorate
                </div>
              </div>
            </div>

            {/* Center: Title */}
            <div className="md:col-span-5 p-4 flex flex-col justify-center text-center">
              <span className="text-[11px] font-extrabold text-emerald-300 tracking-wider uppercase">
                Occupational Health &amp; Safety Compliance
              </span>
              <h2 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                SITE SAFETY INCIDENT, CAPA &amp; TBT DOSSIER
              </h2>
              <div className="text-xs text-emerald-200 font-medium">
                የስራ ቦታ ደህንነት አደጋ ምርመራ፣ የማስተካከያ እርምጃ እና የቱልቦክስ ውይይት ሰነድ
              </div>
              <div className="text-[10px] text-emerald-400 mt-1 font-mono">
                Labour Proclamation 1156/2019 Part 7 • MoLSA Notice • ISO 45001:2018
              </div>
            </div>

            {/* Right: Metadata */}
            <div className="md:col-span-3 p-3.5 flex flex-col justify-center text-xs bg-emerald-900/60 font-mono space-y-1">
              <div className="flex justify-between border-b border-emerald-800 pb-1">
                <span className="text-emerald-300 font-sans">Form Ref:</span>
                <span className="font-bold text-white">OF/AGA/HSE/071</span>
              </div>
              <div className="flex justify-between border-b border-emerald-800 pb-1">
                <span className="text-emerald-300 font-sans">Issue №:</span>
                <span>01</span>
              </div>
              <div className="flex justify-between border-b border-emerald-800 pb-1">
                <span className="text-emerald-300 font-sans">Revision №:</span>
                <span>02 (Nov 2026)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-300 font-sans">Effective Date:</span>
                <span>27/11/2026</span>
              </div>
            </div>
          </div>
        </div>

        {/* TAB 1: SAFETY INCIDENTS & ROOT CAUSE CAPA */}
        {activeTab === "incidents" ? (
          <div className="space-y-6">
            {/* Quick Selector Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              <span className="text-slate-400 font-semibold uppercase text-[10px] shrink-0">
                Incident Dossiers:
              </span>
              {filteredIncidents.map((i) => (
                <button
                  key={i.id}
                  onClick={() => setSelectedIncidentId(i.id)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    activeIncident?.id === i.id
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {i.incidentNo}{" "}
                  <span className="text-[10px] font-sans opacity-80">
                    ({i.severity})
                  </span>
                </button>
              ))}
            </div>

            {activeIncident ? (
              <div className="space-y-6">
                {/* Section 1: Incident & Employee Profile */}
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                  <div className="bg-emerald-800 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
                    <span>Section 1 &bull; Incident Profile &amp; Injured Worker Information</span>
                    <span className="font-mono text-[11px] bg-emerald-950 px-2 py-0.5 rounded">
                      Ref: {activeIncident.incidentNo}
                    </span>
                  </div>
                  <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-slate-500 font-medium">Affected Employee:</span>
                      <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                        {activeIncident.employeeName}
                      </div>
                      <div className="text-slate-400 text-[11px]">
                        ID: {activeIncident.employeeCode} &bull; Dept: {activeIncident.department}
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium">Project Name &amp; Site Location:</span>
                      <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                        {activeIncident.projectName}
                      </div>
                      <div className="text-slate-400 text-[11px]">
                        {activeIncident.exactLocation}
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium">Date &amp; Time of Occurrence:</span>
                      <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                        {formatDeterministicDate(activeIncident.incidentDate)} &bull; {activeIncident.timeOfDay}
                      </div>
                      <div className="text-emerald-700 dark:text-emerald-400 font-medium text-[11px]">
                        {activeIncident.incidentDateEth} ({activeIncident.shiftType} Shift)
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 font-medium">Severity Classification:</span>
                      <div className="mt-0.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            activeIncident.severity === "NEAR_MISS"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : activeIncident.severity === "FIRST_AID"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                          }`}
                        >
                          {activeIncident.severity}
                        </span>
                      </div>
                    </div>

                    <div className="col-span-1 md:col-span-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg p-3">
                      <span className="text-slate-700 dark:text-slate-300 font-semibold">
                        Incident Description &amp; Sequence of Events:
                      </span>
                      <p className="font-medium text-slate-800 dark:text-slate-200 text-xs mt-1 leading-relaxed">
                        {activeIncident.incidentDescription}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section 2: Root Cause Analysis & Corrective Actions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-50/30 dark:bg-slate-800/30">
                    <div className="bg-amber-800 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider">
                      Root Cause Analysis (RCA)
                    </div>
                    <div className="p-4 space-y-3 text-xs">
                      <div>
                        <span className="text-slate-500 font-medium">Immediate Unsafe Act / Condition:</span>
                        <div className="font-bold text-slate-900 dark:text-white mt-0.5 font-mono">
                          {activeIncident.immediateCauses}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500 font-medium">Systemic Root Cause:</span>
                        <div className="font-bold text-slate-900 dark:text-white mt-0.5 font-mono">
                          {activeIncident.rootCauses}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500 font-medium">Lost Workdays Impact:</span>
                        <div className="font-bold text-red-600 dark:text-red-400 mt-0.5">
                          {activeIncident.lostWorkDays} Days (LTI)
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border border-emerald-200 dark:border-emerald-800 rounded-xl overflow-hidden bg-emerald-50/20 dark:bg-emerald-950/20">
                    <div className="bg-emerald-800 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider">
                      Corrective &amp; Preventative Actions (CAPA)
                    </div>
                    <div className="p-4 space-y-3 text-xs">
                      <div>
                        <span className="text-slate-500 font-medium">Enforced Immediate Corrective Actions:</span>
                        <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
                          {activeIncident.correctiveActions}
                        </div>
                      </div>
                      <div className="pt-2 border-t border-emerald-100 dark:border-emerald-900">
                        <span className="text-slate-500 font-medium">Long-term Preventative Measures:</span>
                        <div className="font-medium text-emerald-800 dark:text-emerald-300 mt-0.5 leading-relaxed">
                          {activeIncident.preventativeMeasures}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: 3-Tier Sign-off */}
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                  <div className="bg-emerald-950 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider">
                    3-Tier Site HSE Governance &amp; Safety Certification Matrix (የደህንነት ማረጋገጫ)
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
                    <div className="p-4 space-y-2 text-xs">
                      <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                        1. Site HSE Safety Officer
                      </div>
                      <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                        <div><b>Name:</b> {activeIncident.safetyOfficerName}</div>
                        <div><b>Role:</b> Investigating Safety Officer</div>
                        <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                          <b>Signature:</b> ____________________
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          Date: {formatDeterministicDate(activeIncident.incidentDate)}
                        </div>
                      </div>
                    </div>

                    <div className="p-4 space-y-2 text-xs">
                      <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                        2. Resident Project Manager
                      </div>
                      <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                        <div><b>Name:</b> {activeIncident.residentEngineerName}</div>
                        <div><b>Role:</b> Resident Consultant Engineer</div>
                        <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                          <b>Signature:</b> ____________________
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          Date: {formatDeterministicDate(activeIncident.incidentDate)}
                        </div>
                      </div>
                    </div>

                    <div className="p-4 space-y-2 text-xs">
                      <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                        3. Corporate Safety Director
                      </div>
                      <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                        <div><b>Name:</b> Abebe Kebede</div>
                        <div><b>Role:</b> Operations &amp; Safety Director</div>
                        <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                          <b>Signature:</b> ____________________
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          Status: <span className="text-emerald-600 font-bold">CAPA ENFORCED</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          /* TAB 2: TOOLBOX TALK SESSIONS (FORM OF-071) */
          <div className="space-y-4">
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
              <div className="bg-emerald-800 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
                <span>Daily Site Toolbox Talk Sessions &amp; Worker Attendance Roster (Form OF-071)</span>
                <span className="text-[11px] text-emerald-200">
                  {filteredToolboxTalks.length} briefings recorded
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-200 font-bold border-b border-emerald-200 dark:border-emerald-800">
                    <tr>
                      <th className="px-3 py-2.5 text-center w-10">№</th>
                      <th className="px-3 py-2.5 text-center w-28">TBT Ref</th>
                      <th className="px-3 py-2.5 w-24">Date &amp; Time</th>
                      <th className="px-4 py-2.5 w-48">Project &amp; Work Location</th>
                      <th className="px-3 py-2.5 w-40">Trade Crew</th>
                      <th className="px-4 py-2.5">Topic &amp; Agreed Control Measures</th>
                      <th className="px-3 py-2.5 text-center w-20">Attendees</th>
                      <th className="px-3 py-2.5 w-32">Leader &amp; Foreman</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                    {filteredToolboxTalks.map((t, idx) => (
                      <tr
                        key={t.id}
                        className={
                          idx % 2 === 0
                            ? "bg-white dark:bg-slate-900"
                            : "bg-slate-50/60 dark:bg-slate-800/40"
                        }
                      >
                        <td className="px-3 py-3 text-center font-bold text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-3 font-mono font-bold text-center text-emerald-700 dark:text-emerald-300">
                          {t.tbtNumber}
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {formatDeterministicDate(t.talkDate)}
                          </div>
                          <div className="text-[10px] text-slate-400">{t.timeOfDay}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {t.projectName}
                          </div>
                          <div className="text-[11px] text-slate-500">{t.siteLocation}</div>
                        </td>
                        <td className="px-3 py-3 font-semibold text-slate-800 dark:text-slate-200">
                          {t.tradeCrew}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-emerald-800 dark:text-emerald-300">
                            {t.topicTitle}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                            <b>Hazards:</b> {t.keyHazardsIdentified}
                          </div>
                          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                            <b>Controls:</b> {t.controlMeasuresAgreed}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded-lg font-mono font-bold text-xs">
                            {t.attendeesCount}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-[11px]">
                          <div><b>Leader:</b> {t.leaderName}</div>
                          <div className="text-slate-500"><b>Foreman:</b> {t.supervisorName}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Footer note */}
        <div className="text-[11px] text-slate-400 flex flex-col sm:flex-row justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
          <span>
            Form Ref: OF/AGA/HSE/071 &bull; Site HSE Safety Incident Investigation, CAPA &amp; Toolbox Talk Dossier
          </span>
          <span>
            TNT Construction &amp; Trading ERP &bull; Occupational Health &amp; Safety Directorate
          </span>
        </div>
      </div>
    </div>
  );
}
