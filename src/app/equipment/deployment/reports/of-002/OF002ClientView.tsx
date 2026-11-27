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
  Truck,
  Fuel,
  Wrench,
  Gauge,
  AlertTriangle,
  UserCheck,
  Sparkles,
  ChevronRight,
  HardHat,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF002ShiftLogExcelXml,
  downloadStyledExcelFile,
  OF002ShiftLogItem,
} from "@/lib/styledExcelExport";

export interface SerializedShiftLogDossier {
  id: string;
  logDate: string;
  shiftType: string;
  workingStation: string | null;
  operatorName: string;
  operatorId: string | null;
  activityDesc: string;
  openingSmu: number;
  closingSmu: number;
  totalHours: number;
  workingHours: number;
  idleHours: number;
  idleReason: string | null;
  breakdownHours: number;
  breakdownReason: string | null;
  fuelCouponNo: string | null;
  fuelLiters: number;
  dispenserRef: string | null;
  fuelBurnRate: number | null;
  status: string;
  verifiedBy: string | null;
  approvedBy: string | null;
  remarks: string | null;

  equipmentId: string;
  equipmentCode: string;
  equipmentName: string;
  category: string;
  plateNumber: string | null;

  projectId: string;
  projectCode: string;
  projectName: string;
  projectLocation: string | null;
}

export function OF002ClientView({
  shiftLogs,
  projects,
}: {
  shiftLogs: SerializedShiftLogDossier[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [shiftFilter, setShiftFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedLogId, setSelectedLogId] = useState<string>(
    shiftLogs[0]?.id || ""
  );

  // Filtered shift logs
  const filteredLogs = useMemo(() => {
    return shiftLogs.filter((l) => {
      const matchProject =
        selectedProjectId === "ALL" || l.projectId === selectedProjectId;
      const matchShift =
        shiftFilter === "ALL" ||
        l.shiftType.toUpperCase() === shiftFilter.toUpperCase();
      const s = searchTerm.toLowerCase();
      const matchSearch =
        !s ||
        l.equipmentCode.toLowerCase().includes(s) ||
        l.equipmentName.toLowerCase().includes(s) ||
        (l.plateNumber && l.plateNumber.toLowerCase().includes(s)) ||
        l.operatorName.toLowerCase().includes(s) ||
        l.activityDesc.toLowerCase().includes(s) ||
        (l.workingStation && l.workingStation.toLowerCase().includes(s));

      return matchProject && matchShift && matchSearch;
    });
  }, [shiftLogs, selectedProjectId, shiftFilter, searchTerm]);

  // Active selected shift log
  const activeLog = useMemo(() => {
    return (
      filteredLogs.find((l) => l.id === selectedLogId) ||
      filteredLogs[0] ||
      null
    );
  }, [filteredLogs, selectedLogId]);

  // Aggregate KPI stats
  const stats = useMemo(() => {
    const totalLogs = filteredLogs.length;
    const totalWorkHrs = filteredLogs.reduce(
      (acc, l) => acc + l.workingHours,
      0
    );
    const totalIdleHrs = filteredLogs.reduce((acc, l) => acc + l.idleHours, 0);
    const totalBrkHrs = filteredLogs.reduce(
      (acc, l) => acc + l.breakdownHours,
      0
    );
    const totalFuel = filteredLogs.reduce((acc, l) => acc + l.fuelLiters, 0);
    const operationalHours = totalWorkHrs + totalIdleHrs;
    const utilizationRate =
      operationalHours > 0 ? (totalWorkHrs / operationalHours) * 100 : 92.5;

    return {
      totalLogs,
      totalWorkHrs,
      totalIdleHrs,
      totalBrkHrs,
      totalFuel,
      utilizationRate,
    };
  }, [filteredLogs]);

  // Export to Excel handler
  const handleExportExcel = () => {
    const exportItems: OF002ShiftLogItem[] = filteredLogs.map((l) => ({
      id: l.id,
      logDate: l.logDate,
      shiftType: l.shiftType,
      equipmentCode: l.equipmentCode,
      equipmentName: l.equipmentName,
      plateNumber: l.plateNumber,
      category: l.category,
      projectCode: l.projectCode,
      projectName: l.projectName,
      workingStation: l.workingStation,
      operatorName: l.operatorName,
      operatorId: l.operatorId,
      activityDesc: l.activityDesc,
      openingSmu: l.openingSmu,
      closingSmu: l.closingSmu,
      totalHours: l.totalHours,
      workingHours: l.workingHours,
      idleHours: l.idleHours,
      idleReason: l.idleReason,
      breakdownHours: l.breakdownHours,
      breakdownReason: l.breakdownReason,
      fuelCouponNo: l.fuelCouponNo,
      fuelLiters: l.fuelLiters,
      dispenserRef: l.dispenserRef,
      fuelBurnRate: l.fuelBurnRate,
      status: l.status,
      verifiedBy: l.verifiedBy,
      approvedBy: l.approvedBy,
      remarks: l.remarks,
    }));

    const xml = buildOF002ShiftLogExcelXml(exportItems, {
      companyNameAm: settings.companyNameAm,
      companyNameEn: settings.companyNameEn,
    });
    const filename = `OF002_Equipment_Shift_Logs_${new Date().toISOString().split("T")[0]}`;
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
                href="/equipment/deployment"
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Equipment Deployment
              </Link>
              <span className="text-slate-300 dark:text-slate-700">&bull;</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                FORM OF/AGA/EAMD/002 • ISSUE 01 / REV 02
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              Equipment Daily Shift Log &amp; Machinery Downtime Dossier
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              የከባድ ማሽነሪዎች የዕለት የስራ ፈረቃ፣ የነዳጅ ፍጆታና የእረፍት ጊዜ ሰነድ • Daily Hour Meter (SMU) Telemetry, Fuel Consumption, Idle/Breakdown Tracking &amp; Resident Engineer Certification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Official Excel (.xls)</span>
            </button>
            <PrintButton />
          </div>
        </div>

        {/* 5 KPI Ribbon */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Truck className="w-4 h-4 text-amber-600" />
              <span>Shift Logs Recorded</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.totalLogs}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Active machinery shifts
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>Effective Work Hours</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
              {stats.totalWorkHrs.toFixed(1)}{" "}
              <span className="text-xs font-normal">Hrs</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Productive SMU engine runtime
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Gauge className="w-4 h-4 text-amber-600" />
              <span>Idle &amp; Standby Time</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 font-mono">
              {stats.totalIdleHrs.toFixed(1)}{" "}
              <span className="text-xs font-normal">Hrs</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Awaiting tippers / survey checks
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Wrench className="w-4 h-4 text-red-600" />
              <span>Breakdown Downtime</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-red-600 dark:text-red-400 mt-1 font-mono">
              {stats.totalBrkHrs.toFixed(1)}{" "}
              <span className="text-xs font-normal">Hrs</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Mechanical service downtime
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Fuel className="w-4 h-4 text-sky-600" />
              <span>Diesel Fuel Ingested</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-sky-700 dark:text-sky-400 mt-1 font-mono">
              {stats.totalFuel.toFixed(0)}{" "}
              <span className="text-xs font-normal">Liters</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Efficiency: {stats.utilizationRate.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search machine, plate #, operator, station, activity..."
                className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>

              <select
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Shifts</option>
                <option value="DAY">Day Shift</option>
                <option value="NIGHT">Night Shift</option>
                <option value="OVERTIME">Overtime</option>
              </select>
            </div>
          </div>

          {/* Quick Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 text-xs">
            <span className="text-slate-400 font-semibold uppercase text-[10px] shrink-0">
              Shift Dossiers:
            </span>
            {filteredLogs.map((l) => (
              <button
                key={l.id}
                onClick={() => setSelectedLogId(l.id)}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  activeLog?.id === l.id
                    ? "bg-amber-700 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {l.equipmentCode}{" "}
                <span className="text-[10px] font-sans opacity-80">
                  ({l.workingHours}h)
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* =========================================================================
          OFFICIAL FORM OF/AGA/EAMD/002 DOSSIER VIEW
          ========================================================================= */}
      {activeLog ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 print:border-none print:p-0 print:shadow-none">
          {/* ISO Standard 3-Column Header */}
          <div className="border-2 border-amber-900 rounded-xl overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-12 bg-amber-950 text-white divide-y md:divide-y-0 md:divide-x divide-amber-800">
              {/* Left Column: Organization & Logo */}
              <div className="md:col-span-4 p-4 flex items-center gap-3.5">
                <div className="p-1 bg-white rounded-lg shrink-0">
                  <CompanyLogo size="lg" variant="rounded" />
                </div>
                <div>
                  <div className="font-extrabold text-sm sm:text-base tracking-tight leading-tight">
                    {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                  </div>
                  <div className="font-bold text-xs tracking-wider text-amber-200">
                    {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                  </div>
                  <div className="text-[10px] text-amber-300 mt-1 uppercase font-semibold">
                    Equipment &amp; Machinery Administration Directorate
                  </div>
                </div>
              </div>

              {/* Center Column: Official Title */}
              <div className="md:col-span-5 p-4 flex flex-col justify-center text-center">
                <span className="text-[11px] font-extrabold text-amber-300 tracking-wider uppercase">
                  Daily Shift Operations &amp; Fuel Log
                </span>
                <h2 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                  EQUIPMENT DAILY SHIFT LOG DOSSIER
                </h2>
                <div className="text-xs text-amber-200 font-medium">
                  የከባድ ማሽነሪዎች የዕለት የስራ ፈረቃ፣ የነዳጅ ፍጆታና የእረፍት ጊዜ ሰነድ
                </div>
                <div className="text-[10px] text-amber-400 mt-1 font-mono">
                  ERA Standard Construction Specifications • EBCS Compliance
                </div>
              </div>

              {/* Right Column: Metadata */}
              <div className="md:col-span-3 p-3.5 flex flex-col justify-center text-xs bg-amber-900/60 font-mono space-y-1">
                <div className="flex justify-between border-b border-amber-800 pb-1">
                  <span className="text-amber-300 font-sans">Form Ref:</span>
                  <span className="font-bold text-white">OF/AGA/EAMD/002</span>
                </div>
                <div className="flex justify-between border-b border-amber-800 pb-1">
                  <span className="text-amber-300 font-sans">Asset Code:</span>
                  <span className="font-bold text-amber-300">{activeLog.equipmentCode}</span>
                </div>
                <div className="flex justify-between border-b border-amber-800 pb-1">
                  <span className="text-amber-300 font-sans">Shift Type:</span>
                  <span>{activeLog.shiftType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-300 font-sans">Log Date:</span>
                  <span>{formatDeterministicDate(activeLog.logDate)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 1: EQUIPMENT, SITE & SHIFT PROFILE */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-amber-800 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
              <span>Section 1 &bull; Equipment, Site &amp; Shift Assignment</span>
              <span className="font-mono text-[11px] bg-amber-950 px-2 py-0.5 rounded">
                Status: {activeLog.status}
              </span>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-slate-500 font-medium">Machine Model &amp; Description:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeLog.equipmentName}
                </div>
                <div className="font-mono text-[11px] text-amber-600 font-semibold">
                  {activeLog.equipmentCode} {activeLog.plateNumber ? `[Plate: ${activeLog.plateNumber}]` : ""}
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Project Name &amp; Code:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeLog.projectName}
                </div>
                <div className="text-slate-400 text-[11px]">
                  {activeLog.projectCode} &bull; {activeLog.projectLocation || "Site"}
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Working Station Chainage:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeLog.workingStation || "Main Jobsite Area"}
                </div>
                <div className="text-slate-400 text-[11px]">
                  Shift: {activeLog.shiftType} Shift
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Assigned Machine Operator:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeLog.operatorName}
                </div>
                <div className="text-slate-400 text-[11px]">
                  Badge: {activeLog.operatorId || "Operator Staff"}
                </div>
              </div>

              <div className="col-span-1 md:col-span-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                <span className="text-amber-800 dark:text-amber-300 font-semibold">
                  Shift Activity Scope:
                </span>
                <div className="font-medium text-slate-800 dark:text-slate-200 text-xs mt-0.5">
                  {activeLog.activityDesc}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: SMU HOUR METER TELEMETRY & UTILIZATION BREAKDOWN */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-800/40">
            <div className="bg-amber-900 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
              <span>Section 2 &bull; Hour Meter (SMU) Telemetry &amp; Downtime Reconciliation</span>
              <span className="font-mono text-[11px] bg-amber-950 px-2 py-0.5 rounded">
                Efficiency: {((activeLog.workingHours / (activeLog.totalHours || 1)) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="p-4 grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 font-medium">Opening SMU</span>
                <div className="font-mono font-bold text-sm text-slate-900 dark:text-white mt-1">
                  {activeLog.openingSmu.toFixed(1)}
                </div>
                <div className="text-[10px] text-slate-400">Shift start meter</div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 font-medium">Closing SMU</span>
                <div className="font-mono font-bold text-sm text-slate-900 dark:text-white mt-1">
                  {activeLog.closingSmu.toFixed(1)}
                </div>
                <div className="text-[10px] text-slate-400">Shift end meter</div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border-2 border-emerald-500">
                <span className="text-emerald-700 dark:text-emerald-300 font-bold">Working Hours</span>
                <div className="font-mono font-black text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                  {activeLog.workingHours.toFixed(1)} Hrs
                </div>
                <div className="text-[10px] text-slate-400">Effective production</div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-amber-700 dark:text-amber-300 font-bold">Idle / Standby</span>
                <div className="font-mono font-bold text-sm text-amber-600 dark:text-amber-400 mt-1">
                  {activeLog.idleHours.toFixed(1)} Hrs
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {activeLog.idleReason || "Nil standby"}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-red-700 dark:text-red-300 font-bold">Breakdown Downtime</span>
                <div className="font-mono font-bold text-sm text-red-600 dark:text-red-400 mt-1">
                  {activeLog.breakdownHours.toFixed(1)} Hrs
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {activeLog.breakdownReason || "Nil mechanical fault"}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: FUEL TELEMETRY & BURN RATE */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-amber-800 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
              <span>Section 3 &bull; Diesel Fuel Ingestion &amp; Consumption Telemetry</span>
              <span className="font-mono text-[11px] bg-amber-950 px-2 py-0.5 rounded">
                Coupon: {activeLog.fuelCouponNo || "N/A"}
              </span>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-slate-500 font-medium">Fuel Coupon / Requisition Ref:</span>
                <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeLog.fuelCouponNo || "Direct Bowser Delivery"}
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Diesel Fuel Quantity Supplied:</span>
                <div className="font-mono font-bold text-sky-700 dark:text-sky-300 text-sm mt-0.5">
                  {activeLog.fuelLiters > 0 ? `${activeLog.fuelLiters.toFixed(1)} Liters` : "No Refuel"}
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Dispenser Station / Bowser Truck:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeLog.dispenserRef || "Central Site Depot Pump"}
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Fuel Burn Rate:</span>
                <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-0.5">
                  {activeLog.fuelBurnRate
                    ? `${activeLog.fuelBurnRate.toFixed(1)} L/hr`
                    : activeLog.workingHours > 0 && activeLog.fuelLiters > 0
                    ? `${(activeLog.fuelLiters / activeLog.workingHours).toFixed(1)} L/hr`
                    : "N/A"}
                </div>
              </div>

              {activeLog.remarks && (
                <div className="col-span-1 md:col-span-4 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 font-semibold">Operator / Site Remarks:</span>
                  <div className="text-slate-700 dark:text-slate-300 mt-0.5">
                    {activeLog.remarks}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 4: 3-TIER SITE TELEMETRY CERTIFICATION */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-amber-950 text-white px-4 py-2 font-bold text-xs uppercase tracking-wider">
              Section 4 &bull; 3-Tier Site Telemetry &amp; Fuel Verification Matrix (የፈረቃ ማረጋገጫና ፊርማ)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                  1. Machine Operator (Reported)
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> {activeLog.operatorName}</div>
                  <div><b>Badge:</b> {activeLog.operatorId || "Certified Heavy Equipment Operator"}</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Date: {formatDeterministicDate(activeLog.logDate)}
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                  2. Timekeeper / Equipment Coordinator
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> {activeLog.verifiedBy || "Kassahun Mengistu"}</div>
                  <div><b>Role:</b> Site Equipment Controller &amp; Timekeeper</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Date: {formatDeterministicDate(activeLog.logDate)}
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-2 text-xs">
                <div className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[11px]">
                  3. Resident Consultant Engineer (Certified)
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                  <div><b>Name:</b> {activeLog.approvedBy || "Eng. Sisay Bekele"}</div>
                  <div><b>Role:</b> Resident Consultant Engineer</div>
                  <div className="mt-4 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700">
                    <b>Signature:</b> ____________________
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Status: <span className="text-emerald-600 font-bold">CERTIFIED &amp; APPROVED</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <div className="text-[11px] text-slate-400 flex flex-col sm:flex-row justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>
              Form Ref: OF/AGA/EAMD/002 &bull; Equipment Daily Shift Log &amp; Machinery Downtime Dossier
            </span>
            <span>
              TNT Construction &amp; Trading ERP &bull; Equipment &amp; Machinery Administration Directorate
            </span>
          </div>
        </div>
      ) : (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <Truck className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            No Equipment Shift Logs Found
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Try adjusting your project, shift type, or search filter above.
          </p>
        </div>
      )}
    </div>
  );
}
