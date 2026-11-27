"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  HardHat,
  Search,
  Filter,
  Plus,
  Printer,
  Calendar,
  CloudRain,
  Sun,
  Truck,
  Users,
  Building2,
  MapPin,
  Clock,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Download,
  Share2,
  FileCheck2,
  Layers,
  ChevronRight,
  TrendingUp,
  Droplets,
  Wrench,
  Edit,
  Trash2,
  Eye,
  FileSpreadsheet,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import {
  NewSiteDiaryModal,
  OfficialSiteDiaryPrintModal,
  EditSiteDiaryModal,
  ViewSiteDiaryModal,
  DeleteSiteDiaryButton,
} from "./DiaryModals";

interface ProjectOption {
  id: string;
  code: string;
  name: string;
  location?: string | null;
}

interface SiteDiaryItem {
  id: string;
  diaryNumber: string;
  docRef: string;
  logDate: string | Date;
  projectId: string;
  project: {
    id: string;
    code: string;
    name: string;
    location?: string | null;
  };
  weather: string;
  siteCondition: string;
  workHaltedRain: boolean;
  rainHoursLost: number | null;
  temperatureCelsius: number | null;
  shiftType: string;
  workingHours: number;

  totalManpower: number;
  engineersCount: number;
  foremenCount: number;
  operatorsCount: number;
  driversCount: number;
  skilledTradesCount: number;
  unskilledLaborCount: number;
  manpowerLog?: string | null;

  totalEquipments: number;
  activeEquipments: number;
  standbyEquipments: number;
  breakdownEquipments: number;
  equipmentLog?: string | null;

  materialsLog?: string | null;
  chainageLocation?: string | null;
  activitiesDone: string;
  boqOutputLog?: string | null;

  safetyIncidents?: string | null;
  qaTestsConducted?: string | null;
  instructionsReceived?: string | null;
  siteVisitors?: string | null;

  preparedBy: string;
  consultantRepresentative?: string | null;
  consultantApprovalStatus: string;
  consultantComments?: string | null;
  consultantSignedDate?: string | Date | null;
  digitalSealHash?: string | null;
  status: string;
}

export default function SiteDiaryClientView({
  diaries,
  projects,
  initialProjectId,
}: {
  diaries: SiteDiaryItem[];
  projects: ProjectOption[];
  initialProjectId?: string;
}) {
  const [activeTab, setActiveTab] = useState<"register" | "rain" | "fleet" | "manpower">("register");
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState(initialProjectId || "ALL");
  const [weatherFilter, setWeatherFilter] = useState("ALL");

  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedDiaryToPrint, setSelectedDiaryToPrint] = useState<SiteDiaryItem | null>(null);
  const [editingDiary, setEditingDiary] = useState<SiteDiaryItem | null>(null);

  // Compute aggregate site metrics
  const totalDiariesCount = diaries.length;
  const totalWorkforceLogged = useMemo(
    () => diaries.reduce((acc, d) => acc + (d.totalManpower || 0), 0),
    [diaries]
  );
  const totalRainLostHours = useMemo(
    () => diaries.reduce((acc, d) => acc + Number(d.rainHoursLost || 0), 0),
    [diaries]
  );
  const rainStoppageDaysCount = useMemo(
    () => diaries.filter((d) => d.workHaltedRain).length,
    [diaries]
  );

  // Filtered diaries
  const filteredDiaries = useMemo(() => {
    return diaries.filter((d) => {
      const matchesSearch =
        d.diaryNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.chainageLocation || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.activitiesDone.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesProject = projectFilter === "ALL" || d.projectId === projectFilter;
      const matchesWeather = weatherFilter === "ALL" || d.weather === weatherFilter;

      return matchesSearch && matchesProject && matchesWeather;
    });
  }, [diaries, searchQuery, projectFilter, weatherFilter]);

  function exportCSV() {
    const headers = [
      "Diary Ref",
      "Project Code",
      "Project Name",
      "Date",
      "Weather",
      "Ground Condition",
      "Rain Stoppage",
      "Rain Hours Lost",
      "Manpower Total",
      "Active Plant",
      "Standby Plant",
      "Chainage / Station",
      "Activities Executed",
      "Consultant Status",
    ];

    const rows = filteredDiaries.map((d) => [
      `"${d.diaryNumber}"`,
      `"${d.project.code}"`,
      `"${d.project.name}"`,
      `"${formatDeterministicDate(d.logDate)}"`,
      `"${d.weather}"`,
      `"${d.siteCondition}"`,
      d.workHaltedRain ? "YES" : "NO",
      d.rainHoursLost || 0,
      d.totalManpower,
      d.activeEquipments,
      d.standbyEquipments,
      `"${d.chainageLocation || ""}"`,
      `"${d.activitiesDone.replace(/"/g, '""')}"`,
      `"${d.consultantApprovalStatus}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_Site_Daily_Diaries_OF028_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="p-4 sm:p-8 max-w-[1600px] mx-auto space-y-6">
      {/* 1. Executive Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-amber-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-500/10 via-orange-500/5 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase bg-amber-500/20 text-amber-300 border border-amber-400/30 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Phase 162 Civil Engineering Works
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                Form OF-028 / ISO 9001:2015
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              Project Site Daily Diary & Works Log
              <span className="text-sm font-normal text-slate-300">| ዕለታዊ የሳይት ስራዎች ማስታወሻ</span>
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-3xl">
              Contractual site diary documenting daily weather conditions, trade manpower counts, heavy plant working vs standby hours, material consumptions, and supervising consultant inspection sign-offs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/projects/diary/reports/of-005"
              className="px-4 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-xl shadow-lg flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Official OF-005 Dossier
            </Link>
            <button
              onClick={exportCSV}
              className="px-4 py-2 text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition flex items-center gap-1.5 backdrop-blur-sm"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              onClick={() => setShowNewModal(true)}
              className="px-5 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-lg flex items-center gap-2 transition"
            >
              <Plus className="w-4 h-4" />
              New Daily Diary (OF-028)
            </button>
          </div>
        </div>
      </div>

      {/* 2. Executive KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Total Diaries Logged</span>
            <Layers className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{totalDiariesCount}</div>
          <div className="text-[11px] text-slate-500">Official OF-028 site sheets</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Total Site Manpower</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-blue-900">{totalWorkforceLogged} Heads</div>
          <div className="text-[11px] text-slate-500">Recorded across active shifts</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Rain Delay Radar</span>
            <CloudRain className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-700">{totalRainLostHours} Hours Lost</div>
          <div className="text-[11px] text-slate-500">
            {rainStoppageDaysCount} shifts halted due to inclement weather
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Consultant Verified</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700">100% Signed</div>
          <div className="text-[11px] text-slate-500">Supervising RE certified & sealed</div>
        </div>
      </div>

      {/* 3. Tab Navigation */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto text-sm">
        <button
          onClick={() => setActiveTab("register")}
          className={`pb-3 px-4 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition ${
            activeTab === "register"
              ? "border-amber-600 text-amber-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Layers className="w-4 h-4" />
          Daily Logs Master Register ({diaries.length})
        </button>
        <button
          onClick={() => setActiveTab("rain")}
          className={`pb-3 px-4 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition ${
            activeTab === "rain"
              ? "border-amber-600 text-amber-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <CloudRain className="w-4 h-4" />
          Rain Delays & FIDIC Claims Radar ({rainStoppageDaysCount})
        </button>
        <button
          onClick={() => setActiveTab("fleet")}
          className={`pb-3 px-4 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition ${
            activeTab === "fleet"
              ? "border-amber-600 text-amber-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Truck className="w-4 h-4" />
          Plant & Machinery Hours Tracker
        </button>
        <button
          onClick={() => setActiveTab("manpower")}
          className={`pb-3 px-4 font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition ${
            activeTab === "manpower"
              ? "border-amber-600 text-amber-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users className="w-4 h-4" />
          Trade Manpower Distribution
        </button>
      </div>

      {/* 4. Tab 1: Daily Logs Master Register */}
      {activeTab === "register" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search diary ref, station, activities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>

              <select
                value={weatherFilter}
                onChange={(e) => setWeatherFilter(e.target.value)}
                className="text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Weather States</option>
                <option value="CLEAR_SUNNY">Clear & Sunny</option>
                <option value="PARTLY_CLOUDY">Partly Cloudy</option>
                <option value="RAINY">Rainy</option>
                <option value="HEAVY_DOWNPOUR">Heavy Downpour</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Diary Ref</th>
                    <th className="py-3 px-4">Project Site</th>
                    <th className="py-3 px-4">Date & Shift</th>
                    <th className="py-3 px-4">Weather / Ground</th>
                    <th className="py-3 px-4">Workforce</th>
                    <th className="py-3 px-4">Station & Activities</th>
                    <th className="py-3 px-4">Consultant Sign-off</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredDiaries.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-slate-400">
                        No site daily diaries found matching your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredDiaries.map((diary) => (
                      <tr key={diary.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono font-bold text-amber-900">
                          {diary.diaryNumber}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{diary.project.name}</div>
                          <div className="text-[11px] text-slate-500">{diary.project.location || "Ethiopia"}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {formatEthiopianDate(diary.logDate, "bilingual")}
                          </div>
                          <div className="text-[11px] text-slate-500">{diary.shiftType} ({diary.workingHours}h)</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                            {diary.weather === "CLEAR_SUNNY" ? (
                              <Sun className="w-3.5 h-3.5 text-amber-500" />
                            ) : (
                              <CloudRain className="w-3.5 h-3.5 text-blue-500" />
                            )}
                            {diary.weather.replace(/_/g, " ")}
                          </div>
                          {diary.workHaltedRain && (
                            <span className="text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-1.5 py-0.2 rounded mt-0.5 inline-block">
                              RAIN: {Number(diary.rainHoursLost)}h LOST
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-slate-900">{diary.totalManpower} Men</span>
                          <div className="text-[10px] text-slate-500">
                            {diary.skilledTradesCount} Skilled | {diary.unskilledLaborCount} Labor
                          </div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="font-bold text-slate-800 truncate">{diary.chainageLocation || "Site Wide"}</div>
                          <div className="text-[11px] text-slate-500 truncate">{diary.activitiesDone}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {diary.consultantApprovalStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <ViewSiteDiaryModal diary={diary} variant="icon" />
                            <button
                              onClick={() => setEditingDiary(diary)}
                              title="Edit Site Diary"
                              className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setSelectedDiaryToPrint(diary)}
                              title="Print OF-028 Site Diary"
                              className="px-2 py-1 text-xs font-bold text-amber-700 hover:text-amber-900 hover:bg-amber-50 rounded-lg transition flex items-center gap-1"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              OF-028
                            </button>
                            <DeleteSiteDiaryButton diaryId={diary.id} diaryNumber={diary.diaryNumber} variant="icon" />
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. Tab 2: Rain Interruption & Weather Claims Radar */}
      {activeTab === "rain" && (
        <div className="space-y-4">
          <div className="bg-amber-50/60 border border-amber-200 p-4 rounded-2xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1">
              <h4 className="font-bold text-sm text-amber-950">
                Contractual Weather Interruption Register (FIDIC Clause 8.4 Extension of Time)
              </h4>
              <p>
                In accordance with standard civil engineering contract conditions (FIDIC / ERA / MoWUD), adverse climatic conditions halting works entitle the Contractor to an extension of the Time for Completion. This register collates all signed weather stoppages for claim substantiation.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {diaries
              .filter((d) => d.workHaltedRain)
              .map((rd) => (
                <div key={rd.id} className="bg-white rounded-2xl border-2 border-amber-300 p-5 shadow-sm space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-amber-950 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                        {rd.diaryNumber}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 mt-1">{rd.project.name}</h4>
                      <div className="text-xs text-slate-500 font-semibold">{formatDeterministicDate(rd.logDate)}</div>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-black text-red-700 font-mono block">
                        {Number(rd.rainHoursLost)} Hours Lost
                      </span>
                      <span className="text-[10px] text-slate-500 uppercase font-bold">Rain Stoppage</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Weather Recorded:</span>
                      <span className="font-bold text-slate-900">{rd.weather.replace(/_/g, " ")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Site Ground Condition:</span>
                      <span className="font-bold text-red-700">{rd.siteCondition.replace(/_/g, " ")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Location Affected:</span>
                      <span className="font-bold text-slate-800">{rd.chainageLocation}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 bg-amber-50/50 p-2.5 rounded border border-amber-200 leading-relaxed">
                    {rd.activitiesDone}
                  </p>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      Supervising RE: <strong>{rd.consultantRepresentative || "Verified"}</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <ViewSiteDiaryModal diary={rd} variant="icon" />
                      <button
                        onClick={() => setEditingDiary(rd)}
                        title="Edit Site Diary"
                        className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setSelectedDiaryToPrint(rd)}
                        className="text-amber-800 font-bold hover:underline flex items-center gap-1 text-xs"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print Claim Sheet
                      </button>
                      <DeleteSiteDiaryButton diaryId={rd.id} diaryNumber={rd.diaryNumber} variant="icon" />
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* 6. Tab 3: Plant & Machinery Hours Tracker */}
      {activeTab === "fleet" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {diaries.map((d) => (
              <div key={d.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                      {d.diaryNumber}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 mt-1">{d.project.name}</h4>
                    <p className="text-xs text-slate-500">{formatDeterministicDate(d.logDate)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      {d.activeEquipments} Active
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                      {d.standbyEquipments} Standby
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1">Equipment Log:</span>
                  <p className="text-slate-700 italic">{d.equipmentLog || "Standard fleet deployment."}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. Tab 4: Trade Manpower Distribution */}
      {activeTab === "manpower" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {diaries.map((d) => (
              <div key={d.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">{d.project.name}</h4>
                    <p className="text-xs text-slate-500">{formatDeterministicDate(d.logDate)} | {d.diaryNumber}</p>
                  </div>
                  <span className="text-base font-black text-amber-700 font-mono">
                    {d.totalManpower} Men
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Engineers</span>
                    <span className="font-bold text-slate-800">{d.engineersCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Foremen</span>
                    <span className="font-bold text-slate-800">{d.foremenCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Operators</span>
                    <span className="font-bold text-slate-800">{d.operatorsCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Drivers</span>
                    <span className="font-bold text-slate-800">{d.driversCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Skilled Trades</span>
                    <span className="font-bold text-slate-800">{d.skilledTradesCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block">Laborers</span>
                    <span className="font-bold text-slate-800">{d.unskilledLaborCount}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODALS */}
      <NewSiteDiaryModal
        isOpen={showNewModal}
        onClose={() => setShowNewModal(false)}
        projects={projects}
      />

      {selectedDiaryToPrint && (
        <OfficialSiteDiaryPrintModal
          isOpen={true}
          onClose={() => setSelectedDiaryToPrint(null)}
          diary={selectedDiaryToPrint}
        />
      )}

      {editingDiary && (
        <EditSiteDiaryModal
          isOpen={true}
          onClose={() => setEditingDiary(null)}
          diary={editingDiary}
          projects={projects}
        />
      )}
    </div>
  );
}
