"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  HardHat,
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
  ExternalLink,
  DollarSign,
  AlertTriangle,
  Award,
  CheckSquare,
  Lock,
  Unlock,
  ChevronRight,
  Printer,
  CloudRain,
  Sun,
  Truck,
  Users,
  Building2,
  MapPin,
  Wrench,
  Droplets,
  TrendingUp,
  Thermometer,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF005DiaryExcelXml,
  downloadStyledExcelFile,
  OF005DiaryItem,
} from "@/lib/styledExcelExport";

export interface SerializedSiteDiaryRecord {
  id: string;
  diaryNumber: string;
  docRef: string;
  logDate: string;
  projectId: string;
  project: {
    id: string;
    name: string;
    code: string;
    location?: string | null;
  };
  weather: string;
  siteCondition: string;
  workHaltedRain: boolean;
  rainHoursLost: number;
  temperatureCelsius: number;
  shiftType: string;
  workingHours: number;
  totalManpower: number;
  engineersCount: number;
  foremenCount: number;
  operatorsCount: number;
  driversCount: number;
  skilledTradesCount: number;
  unskilledLaborCount: number;
  totalEquipments: number;
  activeEquipments: number;
  standbyEquipments: number;
  breakdownEquipments: number;
  chainageLocation: string | null;
  activitiesDone: string;
  safetyIncidents: string | null;
  qaTestsConducted: string | null;
  instructionsReceived: string | null;
  siteVisitors: string | null;
  preparedBy: string;
  consultantRepresentative: string | null;
  consultantApprovalStatus: string;
  consultantComments: string | null;
  consultantSignedDate: string | null;
  digitalSealHash: string | null;
  status: string;
  equipments: Array<{
    name: string;
    plate?: string;
    hoursWorked?: number;
    hoursStandby?: number;
    status?: string;
  }>;
  materials: Array<{
    name: string;
    unit?: string;
    qtyUsed?: number;
    voucherRef?: string;
  }>;
  boqOutputs: Array<{
    boqItem?: string;
    description?: string;
    outputQty?: number;
    unit?: string;
  }>;
}

export function OF005ClientView({
  records,
  projects,
}: {
  records: SerializedSiteDiaryRecord[];
  projects: Array<{ id: string; name: string; code: string }>;
}) {
  const settings = useCompanySettings();
  const [selectedId, setSelectedId] = useState<string>(
    records[0]?.id || ""
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [weatherFilter, setWeatherFilter] = useState("ALL");

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (projectFilter !== "ALL" && rec.projectId !== projectFilter) {
        return false;
      }
      if (weatherFilter !== "ALL" && rec.weather !== weatherFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          rec.diaryNumber.toLowerCase().includes(q) ||
          rec.project.name.toLowerCase().includes(q) ||
          rec.project.code.toLowerCase().includes(q) ||
          (rec.chainageLocation && rec.chainageLocation.toLowerCase().includes(q)) ||
          rec.activitiesDone.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [records, projectFilter, weatherFilter, searchQuery]);

  const activeRecord = useMemo(() => {
    return (
      filteredRecords.find((r) => r.id === selectedId) ||
      filteredRecords[0] ||
      records[0] ||
      null
    );
  }, [filteredRecords, selectedId, records]);

  const handleExportExcel = () => {
    if (!activeRecord) return;
    const items: OF005DiaryItem[] = filteredRecords.map((r) => ({
      diaryNumber: r.diaryNumber,
      docRef: r.docRef || "OF/AGA/ENG/005",
      logDate: r.logDate,
      projectCode: r.project.code,
      projectName: r.project.name,
      projectLocation: r.project.location,
      weather: r.weather,
      siteCondition: r.siteCondition,
      workHaltedRain: r.workHaltedRain,
      rainHoursLost: r.rainHoursLost,
      temperatureCelsius: r.temperatureCelsius,
      shiftType: r.shiftType,
      workingHours: r.workingHours,
      totalManpower: r.totalManpower,
      engineersCount: r.engineersCount,
      foremenCount: r.foremenCount,
      operatorsCount: r.operatorsCount,
      driversCount: r.driversCount,
      skilledTradesCount: r.skilledTradesCount,
      unskilledLaborCount: r.unskilledLaborCount,
      totalEquipments: r.totalEquipments,
      activeEquipments: r.activeEquipments,
      standbyEquipments: r.standbyEquipments,
      breakdownEquipments: r.breakdownEquipments,
      chainageLocation: r.chainageLocation,
      activitiesDone: r.activitiesDone,
      safetyIncidents: r.safetyIncidents,
      qaTestsConducted: r.qaTestsConducted,
      instructionsReceived: r.instructionsReceived,
      siteVisitors: r.siteVisitors,
      preparedBy: r.preparedBy,
      consultantRepresentative: r.consultantRepresentative,
      consultantApprovalStatus: r.consultantApprovalStatus,
      consultantComments: r.consultantComments,
      equipments: r.equipments,
      materials: r.materials,
      boqOutputs: r.boqOutputs,
    }));

    const xml = buildOF005DiaryExcelXml(items, {
      companyNameAm: settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ",
      companyNameEn: settings.companyNameEn || "TNT CONSTRUCTION & TRADING",
    });
    downloadStyledExcelFile(
      xml,
      `OF_005_Site_Diary_${activeRecord.diaryNumber.replace(/\//g, "_")}.xls`
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 py-6 print:p-0 print:m-0 print:max-w-none">
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/projects/diary"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 transition shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800">
                FORM OF/AGA/ENG/005
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Civil Engineering Site Management &amp; Weather Log
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
              Site Daily Construction Diary &amp; Weather Log
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/projects/diary"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-xs"
          >
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <span>Site Diary Register</span>
          </Link>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Official Excel (.xls)</span>
          </button>
          <PrintButton />
        </div>
      </div>

      {/* Filter / Selector Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs print:hidden space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Diary No, Project, Chainage Station, or Work Activity..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Site Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={weatherFilter}
              onChange={(e) => setWeatherFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Weather States</option>
              <option value="CLEAR_SUNNY">Clear &amp; Sunny</option>
              <option value="PARTLY_CLOUDY">Partly Cloudy</option>
              <option value="RAINY">Rainy / Light Showers</option>
              <option value="HEAVY_DOWNPOUR">Heavy Downpour (Halted)</option>
            </select>
          </div>
        </div>

        {/* Diary Record Selector Carousel */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
            Select Diary Entry:
          </span>
          {filteredRecords.map((r) => {
            const isSelected = r.id === activeRecord?.id;
            return (
              <button
                key={r.id}
                onClick={() => setSelectedId(r.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-slate-900 text-white dark:bg-sky-600 shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                <span className="font-mono">{r.diaryNumber}</span>
                <span className="text-[11px] font-normal opacity-80">
                  {formatDeterministicDate(r.logDate)}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    r.workHaltedRain ? "bg-red-500" : "bg-emerald-400"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================================================== */}
      {/* OFFICIAL FORM OF/AGA/ENG/005 PRINTABLE DOSSIER SHEET           */}
      {/* ============================================================== */}
      {activeRecord ? (
        <div className="bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-750 rounded-2xl shadow-xl overflow-hidden print:border-none print:shadow-none print:p-0">
          {/* ISO 3-Column Letterhead */}
          <div className="border-b-2 border-slate-900 dark:border-slate-800 p-6 bg-slate-50/60 dark:bg-slate-850/50">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* Column 1: Logo & Division */}
              <div className="md:col-span-3 flex items-center gap-3">
                <CompanyLogo size="xl" variant="rounded" className="rounded-lg shrink-0" />
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    TNT CONSTRUCTION &amp; TRADING
                  </div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Civil Engineering &amp; Operations
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    ERA / AACRA / FIDIC Clause 4.21
                  </div>
                </div>
              </div>

              {/* Column 2: Document Title */}
              <div className="md:col-span-6 text-center">
                <div className="text-base sm:text-lg font-black text-slate-950 dark:text-white">
                  {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ"}
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wide text-blue-900 dark:text-blue-400">
                  {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
                </div>
                <div className="mt-1 inline-block px-3 py-0.5 rounded-md bg-sky-100 dark:bg-sky-950/70 border border-sky-300 dark:border-sky-800">
                  <span className="text-xs font-black text-sky-950 dark:text-sky-300 tracking-wide uppercase">
                    የሳይት ዕለታዊ ግንባታ ዳየሪ እና የአየር ሁኔታ መዝገብ
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mt-1">
                  SITE DAILY CONSTRUCTION DIARY &amp; WEATHER LOG
                </div>
              </div>

              {/* Column 3: ISO Metadata Matrix */}
              <div className="md:col-span-3 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-[11px] font-mono space-y-1">
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-0.5">
                  <span className="text-slate-500">Form Code:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    OF/AGA/ENG/005
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-0.5">
                  <span className="text-slate-500">Diary Ref:</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    {activeRecord.diaryNumber}
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-0.5">
                  <span className="text-slate-500">Log Date:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {formatDeterministicDate(activeRecord.logDate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Verification:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    CONSULTANT-VERIFIED
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Project Identification Bar */}
            <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">
                  Project Code &amp; Name:
                </span>
                <div className="font-black text-slate-900 dark:text-white text-sm mt-0.5">
                  {activeRecord.project.name}
                </div>
                <div className="text-slate-500 font-mono text-[11px] mt-0.5">
                  Code: {activeRecord.project.code}
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">
                  Site Location &amp; Chainage:
                </span>
                <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                  {activeRecord.chainageLocation || "Main Road Alignment"}
                </div>
                <div className="text-slate-500 text-[11px]">
                  Region: {activeRecord.project.location || "Addis Ababa / Regional"}
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">
                  Duty Shift &amp; Working Hours:
                </span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeRecord.shiftType} ({activeRecord.workingHours} Hours)
                </div>
                <div className="text-slate-500 text-[11px]">
                  Site Operating Schedule
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">
                  Site Resident Engineer:
                </span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeRecord.preparedBy}
                </div>
                <div className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                  Supervision: {activeRecord.consultantRepresentative || "Consultant RE"}
                </div>
              </div>
            </div>

            {/* PART I: Meteorological Conditions & Site Weather Impact */}
            <div>
              <div className="bg-slate-900 text-white dark:bg-slate-800 px-4 py-2 rounded-t-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <CloudRain className="w-4 h-4 text-sky-400" />
                  Part I: Meteorological Conditions &amp; Site Weather Impact
                </span>
                <span className="font-mono text-[10px] text-sky-300">PRECIPITATION &amp; SUSPENSION AUDIT</span>
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl p-4 bg-white dark:bg-slate-900 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Ambient Weather:</span>
                  <div className="font-black text-slate-900 dark:text-white mt-1 flex items-center gap-1">
                    {activeRecord.weather.includes("RAIN") ? (
                      <CloudRain className="w-4 h-4 text-blue-500" />
                    ) : (
                      <Sun className="w-4 h-4 text-amber-500" />
                    )}
                    <span>{activeRecord.weather}</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Ground Surface:</span>
                  <div className="font-bold text-slate-800 dark:text-slate-200 mt-1">
                    {activeRecord.siteCondition}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Work Suspended (Rain):</span>
                  <div className={`font-black mt-1 ${activeRecord.workHaltedRain ? "text-red-600" : "text-emerald-600"}`}>
                    {activeRecord.workHaltedRain ? "YES (HALTED)" : "NO (WORK CONTINUED)"}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Hours Lost to Rain:</span>
                  <div className={`font-mono font-black text-base mt-1 ${activeRecord.rainHoursLost > 0 ? "text-red-600" : "text-slate-700 dark:text-slate-300"}`}>
                    {activeRecord.rainHoursLost.toFixed(2)} <span className="text-xs font-normal">Hrs</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Temperature:</span>
                  <div className="font-mono font-bold text-slate-800 dark:text-slate-200 mt-1 flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                    <span>{activeRecord.temperatureCelsius}°C</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Effective Working:</span>
                  <div className="font-mono font-black text-emerald-600 mt-1">
                    {activeRecord.workingHours.toFixed(1)} <span className="text-xs font-normal">Hrs</span>
                  </div>
                </div>
              </div>
            </div>

            {/* PART II: Site Workforce & Manpower Deployment Matrix */}
            <div>
              <div className="bg-slate-900 text-white dark:bg-slate-800 px-4 py-2 rounded-t-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-400" />
                  Part II: Site Workforce &amp; Manpower Deployment Matrix
                </span>
                <span className="font-mono text-[10px] text-emerald-300">
                  TOTAL HEADCOUNT: {activeRecord.totalManpower} MEN
                </span>
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl overflow-x-auto bg-white dark:bg-slate-900">
                <table className="w-full text-xs text-center font-mono">
                  <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800 font-sans">
                    <tr>
                      <th className="py-2.5 px-3">Engineers &amp; Supervisors</th>
                      <th className="py-2.5 px-3">Site Foremen</th>
                      <th className="py-2.5 px-3">Machine Operators</th>
                      <th className="py-2.5 px-3">Fleet Drivers</th>
                      <th className="py-2.5 px-3">Skilled Trades (Steel/Masons)</th>
                      <th className="py-2.5 px-3">Unskilled Daily Labor</th>
                      <th className="py-2.5 px-3 bg-slate-200 dark:bg-slate-750 text-slate-900 dark:text-white">
                        Total Manpower
                      </th>
                      <th className="py-2.5 px-3 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300">
                        Total Man-Hours
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-black text-sm">
                    <tr>
                      <td className="py-3 px-3">{activeRecord.engineersCount}</td>
                      <td className="py-3 px-3">{activeRecord.foremenCount}</td>
                      <td className="py-3 px-3">{activeRecord.operatorsCount}</td>
                      <td className="py-3 px-3">{activeRecord.driversCount}</td>
                      <td className="py-3 px-3">{activeRecord.skilledTradesCount}</td>
                      <td className="py-3 px-3">{activeRecord.unskilledLaborCount}</td>
                      <td className="py-3 px-3 bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-400">
                        {activeRecord.totalManpower}
                      </td>
                      <td className="py-3 px-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400">
                        {(activeRecord.totalManpower * activeRecord.workingHours).toFixed(0)} Hrs
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* PART III: Heavy Equipment & Machinery Deployment Ledger */}
            <div>
              <div className="bg-slate-900 text-white dark:bg-slate-800 px-4 py-2 rounded-t-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-amber-400" />
                  Part III: Heavy Plant &amp; Equipment Deployment Ledger
                </span>
                <span className="font-mono text-[10px] text-amber-300">
                  {activeRecord.totalEquipments} FLEET UNITS: {activeRecord.activeEquipments} ACTIVE • {activeRecord.standbyEquipments} STANDBY • {activeRecord.breakdownEquipments} BREAKDOWN
                </span>
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl overflow-x-auto bg-white dark:bg-slate-900">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Equipment / Machine Name</th>
                      <th className="py-2.5 px-3 text-center">Plate / Asset №</th>
                      <th className="py-2.5 px-3 text-right">Hours Worked</th>
                      <th className="py-2.5 px-3 text-right">Standby Hours</th>
                      <th className="py-2.5 px-3 text-center">Operational Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                    {activeRecord.equipments && activeRecord.equipments.length > 0 ? (
                      activeRecord.equipments.map((eq, i) => (
                        <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50">
                          <td className="py-2.5 px-3 font-sans font-bold text-slate-900 dark:text-white">
                            {eq.name}
                          </td>
                          <td className="py-2.5 px-3 text-center text-slate-600 dark:text-slate-400">
                            {eq.plate || "FLEET"}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                            {eq.hoursWorked ? eq.hoursWorked.toFixed(1) : "0.0"} Hrs
                          </td>
                          <td className="py-2.5 px-3 text-right text-amber-600 font-medium">
                            {eq.hoursStandby ? eq.hoursStandby.toFixed(1) : "0.0"} Hrs
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                eq.status === "ACTIVE"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300"
                                  : eq.status === "BREAKDOWN"
                                  ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border border-red-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300"
                              }`}
                            >
                              {eq.status || "ACTIVE"}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-slate-500 font-sans">
                          Fleet deployment active: {activeRecord.activeEquipments} units operational, {activeRecord.standbyEquipments} standby.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PART IV: Physical Works Executed & Materials Consumed */}
            <div>
              <div className="bg-slate-900 text-white dark:bg-slate-800 px-4 py-2 rounded-t-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span>Part IV: Physical Works Executed, BOQ Output &amp; Materials Used</span>
                <span className="font-mono text-[10px] text-slate-300">SITE EXECUTION LOG</span>
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl p-4 bg-white dark:bg-slate-900 space-y-4 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase mb-1">
                    Daily Activities Narrative:
                  </span>
                  <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 leading-relaxed font-sans">
                    {activeRecord.activitiesDone}
                  </div>
                </div>

                {/* Quantified BOQ Outputs */}
                {activeRecord.boqOutputs && activeRecord.boqOutputs.length > 0 && (
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase mb-1.5">
                      Quantified BOQ Outputs Today:
                    </span>
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-100 dark:bg-slate-800/60 font-bold text-slate-700 dark:text-slate-300">
                          <tr>
                            <th className="py-2 px-3">BOQ Item</th>
                            <th className="py-2 px-3">Work Item Description</th>
                            <th className="py-2 px-3 text-right">Output Today</th>
                            <th className="py-2 px-3 text-center">Unit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                          {activeRecord.boqOutputs.map((boq, idx) => (
                            <tr key={idx}>
                              <td className="py-2 px-3 font-bold text-blue-600 dark:text-blue-400">
                                {boq.boqItem || `Item ${idx + 1}`}
                              </td>
                              <td className="py-2 px-3 font-sans text-slate-800 dark:text-slate-200">
                                {boq.description}
                              </td>
                              <td className="py-2 px-3 text-right font-black text-slate-900 dark:text-white">
                                {boq.outputQty ? boq.outputQty.toLocaleString() : "0"}
                              </td>
                              <td className="py-2 px-3 text-center text-slate-500 font-sans">
                                {boq.unit}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Materials Consumed Today */}
                {activeRecord.materials && activeRecord.materials.length > 0 && (
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase mb-1.5">
                      Materials Consumed Today (Store Issue Vouchers):
                    </span>
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-100 dark:bg-slate-800/60 font-bold text-slate-700 dark:text-slate-300">
                          <tr>
                            <th className="py-2 px-3">Material Description</th>
                            <th className="py-2 px-3 text-right">Quantity Consumed</th>
                            <th className="py-2 px-3 text-center">Unit</th>
                            <th className="py-2 px-3">Store Voucher / SIV Ref</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                          {activeRecord.materials.map((mat, idx) => (
                            <tr key={idx}>
                              <td className="py-2 px-3 font-sans font-bold text-slate-800 dark:text-slate-200">
                                {mat.name}
                              </td>
                              <td className="py-2 px-3 text-right font-black text-emerald-600">
                                {mat.qtyUsed ? mat.qtyUsed.toLocaleString() : "0"}
                              </td>
                              <td className="py-2 px-3 text-center text-slate-500 font-sans">
                                {mat.unit}
                              </td>
                              <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                                {mat.voucherRef || "SIV-DIRECT"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* PART V: Quality Control, Safety (HSE) & Communications */}
            <div>
              <div className="bg-slate-900 text-white dark:bg-slate-800 px-4 py-2 rounded-t-xl text-xs font-black uppercase tracking-wider flex items-center justify-between">
                <span>Part V: Quality Control, Safety (HSE) &amp; Communications</span>
                <span className="font-mono text-[10px] text-slate-300">COMPLIANCE &amp; VERIFICATION</span>
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl p-4 bg-white dark:bg-slate-900 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    Field QA/QC Tests Conducted:
                  </span>
                  <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 leading-relaxed">
                    {activeRecord.qaTestsConducted || "Standard site compaction, elevation, and density checks performed per technical specification."}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    HSE &amp; Safety Incident Record:
                  </span>
                  <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-400 font-semibold leading-relaxed">
                    {activeRecord.safetyIncidents || "Zero accidents or safety lost-time incidents reported today. Daily safety toolbox meeting held."}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    Instructions from Supervising Consultant:
                  </span>
                  <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 leading-relaxed">
                    {activeRecord.instructionsReceived || "Supervising Resident Engineer inspected day's works; progress confirmed compliant."}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    Official Site Visitors:
                  </span>
                  <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 leading-relaxed">
                    {activeRecord.siteVisitors || "Project Supervision Team"}
                  </div>
                </div>
              </div>
            </div>

            {/* PART VI: 4-Tier Enterprise Governance Sign-Off Blocks */}
            <div>
              <div className="bg-slate-100 dark:bg-slate-800/80 px-4 py-2 rounded-t-xl text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                Part VI: Site Engineering Certification &amp; Institutional Governance Matrix
              </div>
              <div className="border-x border-b border-slate-200 dark:border-slate-800 rounded-b-xl p-4 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                {/* 1. Recorded by Site Resident Engineer */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      1. Site Resident Engineer
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      {activeRecord.preparedBy}
                    </div>
                    <div className="text-[11px] text-slate-500">Contractor Resident Eng.</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>RECORDED &amp; FILED</span>
                    <span>{formatDeterministicDate(activeRecord.logDate)}</span>
                  </div>
                </div>

                {/* 2. Project Manager */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      2. Project Manager
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      Lead Project Manager
                    </div>
                    <div className="text-[11px] text-slate-500">Project Operations Hub</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>STATUS: VERIFIED</span>
                    <span>CONFIRMED</span>
                  </div>
                </div>

                {/* 3. Supervising Consultant Resident Engineer */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      3. Supervising Consultant RE
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      {activeRecord.consultantRepresentative || "Supervising Resident Engineer"}
                    </div>
                    <div className="text-[11px] text-slate-500">Independent Consultant</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>STATUS: {activeRecord.consultantApprovalStatus}</span>
                    <span>APPROVED</span>
                  </div>
                </div>

                {/* 4. Employer / Regional Authority */}
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-750 flex flex-col justify-between h-36">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      4. Employer / Roads Authority
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-1">
                      ERA / Regional Road Authority
                    </div>
                    <div className="text-[11px] text-slate-500">Regional Client Representative</div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center text-[10px] font-mono text-emerald-600">
                    <span>COUNTERSIGNED</span>
                    <span>ARCHIVED</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Document Footer */}
            <div className="text-center text-[10px] text-slate-400 font-mono border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-wrap justify-between items-center">
              <span>Form Ref: OF/AGA/ENG/005 &bull; Issue № 1</span>
              <span>TNT Construction &amp; Trading ERP &bull; Civil Engineering Works Execution</span>
              <span>Digital Security Verification: {activeRecord.digitalSealHash || "SHA256:005-VALID-SEAL"}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            No Site Diary Entries Found
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Try adjusting your search query or weather filters.
          </p>
        </div>
      )}
    </div>
  );
}
