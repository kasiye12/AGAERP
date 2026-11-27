"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  AlertTriangle,
  FileText,
  FileSpreadsheet,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  Building,
  User,
  Scale,
  DollarSign,
  HeartPulse,
  Activity,
  AlertOctagon,
  FileCheck2,
  ChevronRight,
  ShieldCheck,
  Send,
  Eye,
} from "lucide-react";
import {
  LogIncidentModal,
  InvestigationActionModal,
  MoLSANoticeButton,
  DeleteIncidentButton,
  ViewSafetyIncidentModal,
  EditSafetyIncidentModal,
  IncidentEmployeeOption,
  IncidentProjectOption,
} from "./IncidentModals";
import {
  SafetyIncidentReportModal,
  SafetyIncidentCertificateData,
} from "@/components/common/SafetyIncidentReportModal";
import {
  INCIDENT_SEVERITY_LEVELS,
  INJURY_NATURE_CATEGORIES,
  BODY_PARTS_AFFECTED,
  checkMoLSANotificationStatus,
} from "@/lib/statutorySafety";
import { formatDeterministicDate } from "@/lib/dateUtils";

export interface SerializedSafetyIncident {
  id: string;
  incidentNo: string;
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
  treatingHospital?: string | null;
  attendingPhysician?: string | null;
  medicalCertificateNo?: string | null;
  disabilityPercentage?: number | null;
  lostWorkDays: number;
  estimatedCompensation?: number | null;
  molsaNotified: boolean;
  molsaNoticeDate?: string | null;
  molsaReferenceNo?: string | null;
  safetyOfficerName: string;
  residentEngineerName: string;
  status: string;
  createdAt: string;
}

interface SafetyClientViewProps {
  incidents: SerializedSafetyIncident[];
  employees: IncidentEmployeeOption[];
  projects: IncidentProjectOption[];
}

export default function SafetyClientView({
  incidents,
  employees,
  projects,
}: SafetyClientViewProps) {
  const [activeTab, setActiveTab] = useState<"register" | "matrix" | "causes" | "legal">("register");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSeverity, setSelectedSeverity] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedIncidentForModal, setSelectedIncidentForModal] = useState<SafetyIncidentCertificateData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filtered incidents
  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const matchesSearch =
        searchQuery === "" ||
        inc.incidentNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inc.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inc.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inc.exactLocation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (inc.projectName && inc.projectName.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesSeverity = selectedSeverity === "ALL" || inc.severity === selectedSeverity;
      const matchesProject =
        selectedProject === "ALL" ||
        (selectedProject === "GENERAL" ? !inc.projectName : inc.projectName === selectedProject);

      return matchesSearch && matchesSeverity && matchesProject;
    });
  }, [incidents, searchQuery, selectedSeverity, selectedProject]);

  // Executive KPI Computations
  const totalIncidents = incidents.length;
  const lostTimeInjuries = incidents.filter((i) => i.severity === "LOST_TIME_INJURY" || i.severity === "PERMANENT_DISABILITY" || i.severity === "FATALITY").length;
  const totalLostDays = incidents.reduce((sum, i) => sum + (i.lostWorkDays || 0), 0);
  const totalCompensationETB = incidents.reduce((sum, i) => sum + (i.estimatedCompensation || 0), 0);

  const reportableCount = incidents.filter((i) => INCIDENT_SEVERITY_LEVELS[i.severity]?.requiresMoLSANotice).length;
  const reportedCount = incidents.filter((i) => i.molsaNotified).length;
  const molsaCompliancePercent = reportableCount > 0 ? Math.round((reportedCount / reportableCount) * 100) : 100;

  const handleOpenCertificate = (inc: SerializedSafetyIncident) => {
    setSelectedIncidentForModal({
      id: inc.id,
      incidentNo: inc.incidentNo,
      employeeId: inc.employeeId,
      employeeCode: inc.employeeCode,
      employeeName: inc.employeeName,
      employeeNameAmharic: inc.employeeNameAmharic,
      department: inc.department,
      departmentAmharic: inc.departmentAmharic,
      position: inc.position,
      positionAmharic: inc.positionAmharic,
      basicSalary: inc.basicSalary,
      projectName: inc.projectName,
      incidentDate: inc.incidentDate,
      incidentDateEth: inc.incidentDateEth,
      timeOfDay: inc.timeOfDay,
      exactLocation: inc.exactLocation,
      shiftType: inc.shiftType,
      severity: inc.severity,
      injuryNature: inc.injuryNature,
      bodyPartAffected: inc.bodyPartAffected,
      incidentDescription: inc.incidentDescription,
      immediateCauses: inc.immediateCauses,
      rootCauses: inc.rootCauses,
      correctiveActions: inc.correctiveActions,
      preventativeMeasures: inc.preventativeMeasures,
      treatingHospital: inc.treatingHospital,
      attendingPhysician: inc.attendingPhysician,
      medicalCertificateNo: inc.medicalCertificateNo,
      disabilityPercentage: inc.disabilityPercentage,
      lostWorkDays: inc.lostWorkDays,
      estimatedCompensation: inc.estimatedCompensation,
      molsaNotified: inc.molsaNotified,
      molsaNoticeDate: inc.molsaNoticeDate,
      molsaReferenceNo: inc.molsaReferenceNo,
      safetyOfficerName: inc.safetyOfficerName,
      residentEngineerName: inc.residentEngineerName,
      status: inc.status,
      createdAt: inc.createdAt,
    });
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      
      {/* HERO TITLE & ACTIONS */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-400 rounded-xl">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Occupational Safety &amp; Health (HSE / OSH) Command Center
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-300 dark:border-red-800 font-mono">
                Model SAF-01
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-serif mt-0.5">
              የሥራ ደህንነት፣ ጤንነትና የሥራ አካባቢ አስተዳደር • የኢትዮጵያ አሰሪና ሠራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011 ክፍል 7
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/hse/incidents/reports/of-071"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-900/40 text-red-700 dark:text-red-300 font-semibold text-xs transition shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4 text-red-600 dark:text-red-400" />
            Form OF-071 Dossier
          </Link>
          <LogIncidentModal employees={employees} projects={projects} />
        </div>
      </div>

      {/* 4 EXECUTIVE KPI HERO CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1 */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Total Logged Incidents</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {totalIncidents}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800">
              {lostTimeInjuries} Lost Time (LTI)
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-serif">
            ጠቅላላ የተመዘገቡ የሳይት አደጋዎችና ስጋቶች
          </div>
        </div>

        {/* KPI 2 */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Lost Workdays (LTI Days)</span>
            <Activity className="w-4 h-4 text-orange-500" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-orange-700 dark:text-orange-400 font-mono">
              {totalLostDays} <span className="text-xs font-sans text-slate-500">Days</span>
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-orange-50 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300 font-bold border border-orange-200">
              Art. 100(1)
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-serif">
            በአደጋ ምክንያት የጠፉ የስራ ቀናት ድምር
          </div>
        </div>

        {/* KPI 3 */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Statutory Disability Liabilities</span>
            <Scale className="w-4 h-4 text-red-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-black text-red-700 dark:text-red-400 font-mono">
              ETB {totalCompensationETB.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-300 font-bold border border-red-200">
              Art. 107-109
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-serif">
            የተገመተ ሕጋዊ የአካል ጉዳት ካሳና የደመወዝ ሽፋን
          </div>
        </div>

        {/* KPI 4 */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>MoLS Notice Compliance</span>
            <Send className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono">
              {molsaCompliancePercent}%
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 font-bold border border-emerald-200">
              {reportedCount}/{reportableCount} Notified
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-serif">
            አንቀጽ 110 የ30-ቀን ሚኒስቴር ማሳወቂያ ምጣኔ
          </div>
        </div>

      </div>

      {/* NAVIGATION TABS */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex gap-2 overflow-x-auto pb-1 text-xs">
        <button
          onClick={() => setActiveTab("register")}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === "register"
              ? "bg-red-700 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Incidents Master Register (Model SAF-01)</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {incidents.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("matrix")}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === "matrix"
              ? "bg-red-700 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <HeartPulse className="w-4 h-4" />
          <span>Injury Severity &amp; Incapacity Matrix</span>
        </button>

        <button
          onClick={() => setActiveTab("causes")}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === "causes"
              ? "bg-red-700 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <AlertOctagon className="w-4 h-4" />
          <span>Root Cause &amp; Site Hazard Radar</span>
        </button>

        <button
          onClick={() => setActiveTab("legal")}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-lg transition-colors whitespace-nowrap ${
            activeTab === "legal"
              ? "bg-red-700 text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Labour Proclamation No. 1156/2019 Part 7 Code</span>
        </button>
      </div>

      {/* TAB CONTENT 1: INCIDENTS MASTER REGISTER */}
      {activeTab === "register" && (
        <div className="space-y-4">
          
          {/* FILTER BAR */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search incident, worker, project..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium"
              >
                <option value="ALL">All Severity Levels</option>
                {Object.values(INCIDENT_SEVERITY_LEVELS).map((lvl) => (
                  <option key={lvl.code} value={lvl.code}>
                    {lvl.nameEn}
                  </option>
                ))}
              </select>

              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium"
              >
                <option value="ALL">All Project Sites</option>
                <option value="GENERAL">General Operations / Yard</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* TABLE */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Document / Serial</th>
                    <th className="py-3 px-4">Injured Employee</th>
                    <th className="py-3 px-4">Occurrence Date &amp; Shift</th>
                    <th className="py-3 px-4">Project &amp; Location</th>
                    <th className="py-3 px-4">Severity &amp; Injury Nature</th>
                    <th className="py-3 px-4">Lost Days / Disability</th>
                    <th className="py-3 px-4">MoLS Notice (Art. 110)</th>
                    <th className="py-3 px-4">Investigation Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredIncidents.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-500">
                        No occupational safety incidents found matching current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredIncidents.map((inc) => {
                      const sev = INCIDENT_SEVERITY_LEVELS[inc.severity] || INCIDENT_SEVERITY_LEVELS.NEAR_MISS;
                      const injury = INJURY_NATURE_CATEGORIES[inc.injuryNature];
                      const molsa = checkMoLSANotificationStatus(
                        new Date(inc.incidentDate),
                        inc.molsaNotified,
                        inc.molsaNoticeDate ? new Date(inc.molsaNoticeDate) : null
                      );

                      return (
                        <tr key={inc.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                          
                          {/* Document Serial */}
                          <td className="py-3 px-4 font-mono font-bold text-red-900 dark:text-red-300">
                            <div>{inc.incidentNo}</div>
                            <span className="text-[9px] text-slate-400 font-sans">Model SAF-01</span>
                          </td>

                          {/* Injured Employee */}
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {inc.employeeName}
                            </div>
                            {inc.employeeNameAmharic && (
                              <div className="text-[10px] text-slate-500 font-serif">
                                {inc.employeeNameAmharic}
                              </div>
                            )}
                            <div className="text-[10px] text-slate-400 font-mono">
                              {inc.employeeCode} • {inc.department}
                            </div>
                          </td>

                          {/* Occurrence Date & Shift */}
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800 dark:text-slate-200 font-serif">
                              {inc.incidentDateEth}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {formatDeterministicDate(inc.incidentDate)} • {inc.timeOfDay}
                            </div>
                            <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {inc.shiftType} SHIFT
                            </span>
                          </td>

                          {/* Project & Location */}
                          <td className="py-3 px-4 max-w-[200px]">
                            <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {inc.projectName || "General Yard"}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate" title={inc.exactLocation}>
                              {inc.exactLocation}
                            </div>
                          </td>

                          {/* Severity & Injury Nature */}
                          <td className="py-3 px-4">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${sev.badgeClass}`}>
                              {sev.nameEn}
                            </span>
                            <div className="text-[10px] text-slate-600 dark:text-slate-300 mt-1 font-serif">
                              {injury?.nameAm || inc.injuryNature}
                            </div>
                          </td>

                          {/* Lost Days / Disability */}
                          <td className="py-3 px-4 font-mono">
                            <div className="font-bold text-amber-700 dark:text-amber-400">
                              {inc.lostWorkDays} days LTI
                            </div>
                            {inc.disabilityPercentage ? (
                              <div className="text-[10px] text-red-700 font-bold">
                                {Number(inc.disabilityPercentage)}% Disability
                              </div>
                            ) : (
                              <div className="text-[10px] text-slate-400">0% Disability</div>
                            )}
                            <div className="text-[9px] text-slate-500">
                              ETB {(inc.estimatedCompensation || 0).toLocaleString()}
                            </div>
                          </td>

                          {/* MoLS Notice (Art. 110) */}
                          <td className="py-3 px-4">
                            <div className="space-y-1">
                              <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold border ${molsa.statusBadge.badgeClass}`}>
                                {molsa.statusBadge.labelEn}
                              </span>
                              {!inc.molsaNotified && sev.requiresMoLSANotice && (
                                <div>
                                  <MoLSANoticeButton
                                    incidentId={inc.id}
                                    incidentNo={inc.incidentNo}
                                    molsaNotified={inc.molsaNotified}
                                    molsaReferenceNo={inc.molsaReferenceNo}
                                  />
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Investigation Status */}
                          <td className="py-3 px-4">
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                              {inc.status}
                            </span>
                            <div className="mt-1">
                              <InvestigationActionModal
                                incidentId={inc.id}
                                incidentNo={inc.incidentNo}
                                currentStatus={inc.status}
                              />
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                            <ViewSafetyIncidentModal
                              incident={inc}
                              onPrint={() => handleOpenCertificate(inc)}
                            />
                            <EditSafetyIncidentModal incident={inc} />
                            <button
                              onClick={() => handleOpenCertificate(inc)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-red-700 hover:bg-red-800 rounded-md transition-colors"
                              title="Preview & Print Model SAF-01 Report"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>SAF-01</span>
                            </button>
                            <DeleteIncidentButton
                              incidentId={inc.id}
                              incidentNo={inc.incidentNo}
                            />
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

      {/* TAB CONTENT 2: INJURY SEVERITY & INCAPACITY MATRIX */}
      {activeTab === "matrix" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.values(INCIDENT_SEVERITY_LEVELS).map((lvl) => (
            <div
              key={lvl.code}
              className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className={`px-2.5 py-0.5 rounded text-xs font-bold border ${lvl.badgeClass}`}>
                  {lvl.nameEn}
                </span>
                <span className="text-xs font-mono font-semibold text-slate-500">
                  {lvl.statutoryArticle}
                </span>
              </div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white font-serif">
                {lvl.nameAm}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {lvl.descriptionEn}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                {lvl.descriptionAm}
              </p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[11px]">
                <span className="text-slate-500">MoLS Notification (Art. 110):</span>
                <span className={`font-bold ${lvl.requiresMoLSANotice ? "text-red-600" : "text-slate-400"}`}>
                  {lvl.requiresMoLSANotice ? "Mandatory within 30 days" : "Internal Record Only"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB CONTENT 3: ROOT CAUSE & HAZARD PREVENTION RADAR */}
      {activeTab === "causes" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Immediate Causes */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b pb-2">
              <AlertOctagon className="w-4 h-4 text-amber-600" />
              <span>Immediate Direct Causes (ቀጥተኛ መንስኤዎች)</span>
            </h3>
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border">
                <div className="font-bold text-slate-900 dark:text-white">Unsafe Working Practice (Art. 92(1))</div>
                <div className="text-slate-500 font-serif">አደገኛ የአሠራር ድርጊት ወይም ጥንቃቄ የጎደለው አሰራር</div>
                <div className="text-[11px] text-slate-400 mt-1">Improper lifting, working without secondary fall protection, bypassing safety interlocks.</div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border">
                <div className="font-bold text-slate-900 dark:text-white">Unsafe Site / Structural Condition</div>
                <div className="text-slate-500 font-serif">አደገኛ የግንባታ ሳይት ወይም መዋቅራዊ ሁኔታ</div>
                <div className="text-[11px] text-slate-400 mt-1">Slippery surface, missing toe boards on scaffolding, un-shored trench wall, loose rock face.</div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border">
                <div className="font-bold text-slate-900 dark:text-white">PPE Non-Compliance (Art. 92(2))</div>
                <div className="text-slate-500 font-serif">የተሰጡ የደህንነት አልባሳትና መሣሪያዎችን አለመጠቀም</div>
                <div className="text-[11px] text-slate-400 mt-1">Failure to wear hard hat, safety glasses, high-visibility vest, or latching safety harness.</div>
              </div>
            </div>
          </div>

          {/* Root Causes */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2 border-b pb-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Systemic Root Causes (መሰረታዊ ስር የሰደዱ መንስኤዎች)</span>
            </h3>
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border">
                <div className="font-bold text-slate-900 dark:text-white">Safety Induction &amp; Tool-box Training Gaps (Art. 92(3))</div>
                <div className="text-slate-500 font-serif">የስራ ደህንነት ስልጠና እና ግንዛቤ እጥረት</div>
                <div className="text-[11px] text-slate-400 mt-1">Workers deployed on height tasks or trenching without prior certified scaffolding briefing.</div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border">
                <div className="font-bold text-slate-900 dark:text-white">Supervisory &amp; Inspection Enforcement Lapses</div>
                <div className="text-slate-500 font-serif">የቅርብ ሱፐርቪዥን እና የቁጥጥር ክፍተት</div>
                <div className="text-[11px] text-slate-400 mt-1">Absence of site safety officer clearance tag on mobile tower scaffold before shift start.</div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border">
                <div className="font-bold text-slate-900 dark:text-white">Fatigue &amp; Extended Overtime Exposure</div>
                <div className="text-slate-500 font-serif">የሠራተኛ ድካም ወይም ከልክ ያለፈ የትርፍ ሰዓት ሥራ</div>
                <div className="text-[11px] text-slate-400 mt-1">Shift exceeding statutory 48-hour regular weekly thresholds without adequate rest.</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: LEGAL CODE */}
      {activeTab === "legal" && (
        <div className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-5 text-xs">
          <div className="border-b pb-3">
            <h2 className="text-base font-black text-slate-900 dark:text-white font-serif">
              Federal Democratic Republic of Ethiopia • Labour Proclamation No. 1156/2019 Part 7
            </h2>
            <p className="text-slate-500 font-serif">
              የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ የአሰሪና ሠራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011 ክፍል 7 (የሥራ ደህንነት፣ ጤንነትና የሥራ አካባቢ)
            </p>
          </div>

          <div className="space-y-4 leading-relaxed text-slate-700 dark:text-slate-300">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border space-y-1">
              <h4 className="font-bold text-slate-900 dark:text-white">Article 92: Obligations of an Employer (የአሠሪው ግዴታዎች)</h4>
              <p>
                An employer shall take the necessary measures to adequately safeguard the health and safety of the workers; supply workers with protective equipment, clothing and other materials and instruct them of their use; provide first aid in time of occupational injury; and assign an occupational health and safety officer.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border space-y-1">
              <h4 className="font-bold text-slate-900 dark:text-white">Article 97 &amp; 98: Occupational Accident Definition (የሥራ ላይ አደጋ ምንነት)</h4>
              <p>
                An occupational accident is damage sustained by a worker during or arising out of the performance of work, including accidents incurred while carrying out orders outside regular duties, during emergency response to protect enterprise property, or traveling to/from work in transport provided by the employer.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border space-y-1">
              <h4 className="font-bold text-slate-900 dark:text-white">Article 102: Assessment of Degree of Incapacity (የአካል ጉዳት መጠን መወሰን)</h4>
              <p>
                The degree of temporary or permanent incapacity shall be assessed by an authorized medical board in accordance with the national disability assessment schedule. The medical board shall issue a formal medical certificate specifying the percentage of permanent impairment.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-lg border space-y-1">
              <h4 className="font-bold text-slate-900 dark:text-white">Article 109: Disablement Benefit / Compensation (የአካል ጉዳት ካሳ ክፍያ)</h4>
              <p>
                1. Where an employment injury results in permanent total incapacity or death of the worker, the disablement benefit shall be a lump sum equivalent to <strong>five times the annual wages</strong> of the worker (5 × 12 × Basic Monthly Salary).
                <br />
                2. Where the injury results in permanent partial incapacity, the compensation payable shall be a proportional percentage corresponding to the degree of disability determined by the medical board.
              </p>
            </div>

            <div className="p-4 bg-red-50 dark:bg-red-950/40 rounded-lg border border-red-200 text-red-900 dark:text-red-200 space-y-1">
              <h4 className="font-bold">Article 110: Mandatory Notification of Accidents (ስለ አደጋ ማሳወቅ)</h4>
              <p>
                The employer shall report any accident resulting in death, permanent disability, or an injury that disables a worker from working for more than three consecutive days to the Ministry of Labour and Skills (MoLS) or regional labor bureau <strong>within thirty (30) days</strong> of its occurrence. Failure to notify constitutes a punishable statutory offense.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MOUNTED PRINTABLE CERTIFICATE MODAL */}
      <SafetyIncidentReportModal
        data={selectedIncidentForModal}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />

    </div>
  );
}
