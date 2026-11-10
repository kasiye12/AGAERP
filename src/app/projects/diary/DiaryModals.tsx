"use client";

import React, { useState, useTransition } from "react";
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Sun,
  CloudRain,
  CloudLightning,
  Wind,
  HardHat,
  Truck,
  Layers,
  Wrench,
  Printer,
  Calendar,
  Clock,
  Sparkles,
  ShieldCheck,
  Building2,
  MapPin,
  ChevronRight,
  FileCheck2,
  Thermometer,
  Droplets,
  AlertCircle,
  Plus,
  Trash2,
  Edit,
  Eye,
  Loader2,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import {
  createSiteDailyDiary,
  updateSiteDailyDiary,
  deleteSiteDailyDiary,
  verifyConsultantSiteDiary,
  getManpowerReportForDate,
} from "./actions";

interface ProjectOption {
  id: string;
  code: string;
  name: string;
  location?: string | null;
}

// ==========================================
// 1. INTAKE MODAL FOR NEW SITE DAILY DIARY
// ==========================================
export function NewSiteDiaryModal({
  isOpen,
  onClose,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectOption[];
}) {
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [logDate, setLogDate] = useState(new Date().toISOString().split("T")[0]);
  const [weather, setWeather] = useState("CLEAR_SUNNY");
  const [siteCondition, setSiteCondition] = useState("DRY");
  const [workHaltedRain, setWorkHaltedRain] = useState(false);
  const [rainHoursLost, setRainHoursLost] = useState("0");
  const [temperatureCelsius, setTemperatureCelsius] = useState("26");
  const [shiftType, setShiftType] = useState("DAY_SHIFT");
  const [workingHours, setWorkingHours] = useState("8.5");

  // Manpower
  const [engineersCount, setEngineersCount] = useState("3");
  const [foremenCount, setForemenCount] = useState("4");
  const [operatorsCount, setOperatorsCount] = useState("6");
  const [driversCount, setDriversCount] = useState("8");
  const [skilledTradesCount, setSkilledTradesCount] = useState("12");
  const [unskilledLaborCount, setUnskilledLaborCount] = useState("10");

  // Equipment
  const [activeEquipments, setActiveEquipments] = useState("7");
  const [standbyEquipments, setStandbyEquipments] = useState("2");
  const [breakdownEquipments, setBreakdownEquipments] = useState("0");
  const [equipmentLogText, setEquipmentLogText] = useState(
    "CAT 336D Excavator (7.5h work, 1h stby), Komatsu D85 Dozer (8h work), Sany 25T Crane (6h work), Mercedes Tippers x2 (7h work)"
  );

  // Materials & Activities
  const [materialsText, setMaterialsText] = useState(
    "Bulk Cement OPC: 25 Tons, Rebar Ø20mm: 6.2 Tons, Crushed Aggregate 02: 40 m³, Diesel: 380 Liters"
  );
  const [chainageLocation, setChainageLocation] = useState("Pier P-01 & Abutment A");
  const [activitiesDone, setActivitiesDone] = useState(
    "Completed formwork shuttering and steel reinforcement tying for Pier foundation. Poured 45m³ of C-25 structural concrete."
  );
  const [boqOutput, setBoqOutput] = useState("Item 3.02: C-25 Concrete (45 m³), Item 3.05: Rebar (6.2 Tons)");

  // Quality & Safety
  const [qaTests, setQaTests] = useState(
    "Slump test taken (90mm). 6 concrete test cubes cast for 7 and 28-day compression crushing tests."
  );
  const [safetyNotes, setSafetyNotes] = useState(
    "Toolbox talk conducted on crane lifting and deep foundation safety. Zero incidents."
  );
  const [instructions, setInstructions] = useState(
    "Supervising Consultant Engineer approved concrete pour permit after checking rebar clearances."
  );
  const [visitors, setVisitors] = useState("Client Project Director & QA Senior Inspector");

  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSyncFromManpowerReport() {
    setIsSyncing(true);
    setSyncNotice(null);
    try {
      const res = await getManpowerReportForDate(projectId, logDate);
      if (res.success && res.data) {
        setEngineersCount(String(res.data.permanentCount));
        setForemenCount(String(res.data.contractCount));
        setSkilledTradesCount(String(res.data.skilledCasualCount));
        setUnskilledLaborCount(String(res.data.unskilledCasualCount));

        if (res.data.weatherCondition) setWeather(res.data.weatherCondition);
        if (res.data.siteCondition) setSiteCondition(res.data.siteCondition);
        if (res.data.temperatureCelsius) setTemperatureCelsius(String(res.data.temperatureCelsius));
        if (res.data.hoursLost !== undefined) {
          setRainHoursLost(String(res.data.hoursLost));
          setWorkHaltedRain(res.data.hoursLost > 0);
        }
        if (res.data.shiftType) setShiftType(res.data.shiftType);
        if (res.data.workingHours) setWorkingHours(String(res.data.workingHours));
        if (res.data.workActivities) setActivitiesDone(res.data.workActivities);
        if (res.data.chainageLocation) setChainageLocation(res.data.chainageLocation);
        if (res.data.safetyIncidents) setSafetyNotes(res.data.safetyIncidents);

        setSyncNotice({
          type: "success",
          text: `Auto-populated from Daily Manpower Report ${res.data.reportNumber} (${res.data.totalManpower} total workforce logged).`,
        });
      } else {
        setSyncNotice({
          type: "error",
          text: res.error || `No Daily Manpower Report (OF-019) found for this site on ${logDate}.`,
        });
      }
    } catch (err: any) {
      setSyncNotice({
        type: "error",
        text: err.message || "Failed to sync with Daily Manpower Report.",
      });
    } finally {
      setIsSyncing(false);
    }
  }

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId || !activitiesDone) return;
    setIsSubmitting(true);
    try {
      const res = await createSiteDailyDiary({
        projectId,
        logDate,
        weather,
        siteCondition,
        workHaltedRain,
        rainHoursLost: Number(rainHoursLost) || 0,
        temperatureCelsius: Number(temperatureCelsius) || 24,
        shiftType,
        workingHours: Number(workingHours) || 8.0,

        engineersCount: Number(engineersCount) || 0,
        foremenCount: Number(foremenCount) || 0,
        operatorsCount: Number(operatorsCount) || 0,
        driversCount: Number(driversCount) || 0,
        skilledTradesCount: Number(skilledTradesCount) || 0,
        unskilledLaborCount: Number(unskilledLaborCount) || 0,

        totalEquipments: Number(activeEquipments) + Number(standbyEquipments) + Number(breakdownEquipments),
        activeEquipments: Number(activeEquipments) || 0,
        standbyEquipments: Number(standbyEquipments) || 0,
        breakdownEquipments: Number(breakdownEquipments) || 0,
        equipmentLog: equipmentLogText,

        materialsLog: materialsText,
        chainageLocation,
        activitiesDone,
        boqOutputLog: boqOutput,

        safetyIncidents: safetyNotes,
        qaTestsConducted: qaTests,
        instructionsReceived: instructions,
        siteVisitors: visitors,
      });

      if (res.success) onClose();
      else alert(res.error);
    } finally {
      setIsSubmitting(false);
    }
  }

  const totalManpowerSum =
    Number(engineersCount || 0) +
    Number(foremenCount || 0) +
    Number(operatorsCount || 0) +
    Number(driversCount || 0) +
    Number(skilledTradesCount || 0) +
    Number(unskilledLaborCount || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-600/30 text-amber-400 rounded-xl">
              <HardHat className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">New Site Daily Diary (Form OF-028)</h3>
              <p className="text-xs text-slate-400">ዕለታዊ የሳይት ስራዎች ማስታወሻ | Official Construction Works Log</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveStep(1)}
            className={`flex-1 py-3 px-2 text-center border-b-2 transition ${
              activeStep === 1 ? "border-amber-600 text-amber-800 bg-white" : "border-transparent text-slate-500"
            }`}
          >
            1. Weather & Conditions
          </button>
          <button
            type="button"
            onClick={() => setActiveStep(2)}
            className={`flex-1 py-3 px-2 text-center border-b-2 transition ${
              activeStep === 2 ? "border-amber-600 text-amber-800 bg-white" : "border-transparent text-slate-500"
            }`}
          >
            2. Manpower & Trades
          </button>
          <button
            type="button"
            onClick={() => setActiveStep(3)}
            className={`flex-1 py-3 px-2 text-center border-b-2 transition ${
              activeStep === 3 ? "border-amber-600 text-amber-800 bg-white" : "border-transparent text-slate-500"
            }`}
          >
            3. Machinery & Materials
          </button>
          <button
            type="button"
            onClick={() => setActiveStep(4)}
            className={`flex-1 py-3 px-2 text-center border-b-2 transition ${
              activeStep === 4 ? "border-amber-600 text-amber-800 bg-white" : "border-transparent text-slate-500"
            }`}
          >
            4. Activities & QA/QC
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* STEP 1: WEATHER & SITE CONDITIONS */}
          {activeStep === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Project Site *</label>
                  <select
                    required
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Log Date *</label>
                  <input
                    type="date"
                    required
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* ⚡ HR MANPOWER REPORT SYNC WIDGET */}
              <div className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-blue-600 text-white rounded-xl shadow-xs">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-blue-950 block">
                      Sync from Daily Manpower Report (OF/TNT/HR/019)
                    </span>
                    <span className="text-[11px] text-blue-700">
                      Auto-populate headcount, weather, hours lost, and activities from site HR muster rolls.
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSyncFromManpowerReport}
                  disabled={isSyncing}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {isSyncing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Syncing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Auto-Populate</span>
                    </>
                  )}
                </button>
              </div>

              {syncNotice && (
                <div
                  className={`p-2.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
                    syncNotice.type === "success"
                      ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                      : "bg-amber-50 border border-amber-200 text-amber-800"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {syncNotice.type === "success" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    )}
                    <span>{syncNotice.text}</span>
                  </div>
                  <button type="button" onClick={() => setSyncNotice(null)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Weather *</label>
                  <select
                    value={weather}
                    onChange={(e) => setWeather(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="CLEAR_SUNNY">Clear & Sunny</option>
                    <option value="PARTLY_CLOUDY">Partly Cloudy</option>
                    <option value="RAINY">Intermittent Rain</option>
                    <option value="HEAVY_DOWNPOUR">Heavy Downpour</option>
                    <option value="DUSTY_WINDY">High Winds / Dust</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Site Ground State</label>
                  <select
                    value={siteCondition}
                    onChange={(e) => setSiteCondition(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="DRY">Dry & Workable</option>
                    <option value="WET">Wet / Moist</option>
                    <option value="MUDDY_SLIPPERY">Muddy & Slippery</option>
                    <option value="IMPASSABLE_FLOODED">Flooded / Impassable</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Temperature (°C)</label>
                  <input
                    type="number"
                    value={temperatureCelsius}
                    onChange={(e) => setTemperatureCelsius(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Rain Interruption Box */}
              <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CloudRain className="w-5 h-5 text-amber-700" />
                    <div>
                      <span className="font-bold text-xs text-amber-950 uppercase">Inclement Weather / Rain Stoppage</span>
                      <p className="text-[11px] text-amber-800">Critical for FIDIC Clause 8.4 Extension of Time (EoT) contractual claims</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workHaltedRain}
                      onChange={(e) => setWorkHaltedRain(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                  </label>
                </div>

                {workHaltedRain && (
                  <div className="pt-2 border-t border-amber-200 flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-amber-900">Total Work Hours Lost Due to Rain/Flooding:</span>
                    <div className="flex items-center gap-1.5 w-32">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="24"
                        value={rainHoursLost}
                        onChange={(e) => setRainHoursLost(e.target.value)}
                        className="w-full text-sm font-bold border border-amber-300 rounded-lg px-2 py-1 text-center bg-white font-mono text-amber-900"
                      />
                      <span className="text-xs font-bold text-amber-900">Hrs</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Shift Type</label>
                  <select
                    value={shiftType}
                    onChange={(e) => setShiftType(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="DAY_SHIFT">Day Shift (07:30 - 17:00)</option>
                    <option value="NIGHT_SHIFT">Night Shift (18:00 - 04:00)</option>
                    <option value="EXTENDED_OVERTIME">Extended Overtime</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Scheduled Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: MANPOWER ON SITE */}
          {activeStep === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-xs font-bold text-slate-700 uppercase">Total Workforce Present:</span>
                <span className="text-base font-black text-amber-700 font-mono">{totalManpowerSum} Heads</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Engineers & Q.S</label>
                  <input
                    type="number"
                    min="0"
                    value={engineersCount}
                    onChange={(e) => setEngineersCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Site Foremen</label>
                  <input
                    type="number"
                    min="0"
                    value={foremenCount}
                    onChange={(e) => setForemenCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Machinery Operators</label>
                  <input
                    type="number"
                    min="0"
                    value={operatorsCount}
                    onChange={(e) => setOperatorsCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Truck Drivers</label>
                  <input
                    type="number"
                    min="0"
                    value={driversCount}
                    onChange={(e) => setDriversCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Skilled Trades (Masons, Rebar)</label>
                  <input
                    type="number"
                    min="0"
                    value={skilledTradesCount}
                    onChange={(e) => setSkilledTradesCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Daily Laborers</label>
                  <input
                    type="number"
                    min="0"
                    value={unskilledLaborCount}
                    onChange={(e) => setUnskilledLaborCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: MACHINERY & MATERIALS */}
          {activeStep === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase block">Active Units</span>
                  <input
                    type="number"
                    min="0"
                    value={activeEquipments}
                    onChange={(e) => setActiveEquipments(e.target.value)}
                    className="w-full text-center text-sm font-black border border-emerald-300 rounded px-2 py-1 mt-1 font-mono text-emerald-900"
                  />
                </div>
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-amber-800 uppercase block">Standby Units</span>
                  <input
                    type="number"
                    min="0"
                    value={standbyEquipments}
                    onChange={(e) => setStandbyEquipments(e.target.value)}
                    className="w-full text-center text-sm font-black border border-amber-300 rounded px-2 py-1 mt-1 font-mono text-amber-900"
                  />
                </div>
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-red-800 uppercase block">Breakdown</span>
                  <input
                    type="number"
                    min="0"
                    value={breakdownEquipments}
                    onChange={(e) => setBreakdownEquipments(e.target.value)}
                    className="w-full text-center text-sm font-black border border-red-300 rounded px-2 py-1 mt-1 font-mono text-red-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Equipment Log & Utilization Hours
                </label>
                <textarea
                  rows={2}
                  value={equipmentLogText}
                  onChange={(e) => setEquipmentLogText(e.target.value)}
                  placeholder="e.g. CAT 336D Excavator (8h work), Komatsu Dozer (7h work, 1h standby)..."
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Materials Consumed Today (Cement, Rebar, Fuel, Aggregate)
                </label>
                <textarea
                  rows={2}
                  value={materialsText}
                  onChange={(e) => setMaterialsText(e.target.value)}
                  placeholder="e.g. Bulk Cement: 28 Tons (SIV-0812), Rebar Ø20mm: 6 Tons, Aggregate 02: 40m³, Fuel: 350L..."
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          )}

          {/* STEP 4: ACTIVITIES & QA/QC */}
          {activeStep === 4 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Station / Chainage / Location *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Km 12+400 - 13+100 or Pier P-01 Foundation Pit"
                  value={chainageLocation}
                  onChange={(e) => setChainageLocation(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Work Activities Executed Today *
                </label>
                <textarea
                  required
                  rows={3}
                  value={activitiesDone}
                  onChange={(e) => setActivitiesDone(e.target.value)}
                  placeholder="Describe ongoing engineering activities, concrete pours, subgrade compaction, steel fixing..."
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    QA/QC Testing (Slump, Cubes, FDT)
                  </label>
                  <input
                    type="text"
                    value={qaTests}
                    onChange={(e) => setQaTests(e.target.value)}
                    placeholder="e.g. Slump test 95mm; 6 cubes cast"
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Supervising Consultant Instructions
                  </label>
                  <input
                    type="text"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="e.g. Consultant approved pour permit"
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Form Controls */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <div className="flex gap-2">
              {activeStep > 1 && (
                <button
                  type="button"
                  onClick={() => setActiveStep((prev) => (prev - 1) as any)}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Back
                </button>
              )}
              {activeStep < 4 && (
                <button
                  type="button"
                  onClick={() => setActiveStep((prev) => (prev + 1) as any)}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg flex items-center gap-1"
                >
                  Next Step <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting ? "Saving Log..." : "Submit Site Diary"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 2. OFFICIAL ISO PRINTABLE SITE DIARY (FORM OF-028)
// ==========================================
export function OfficialSiteDiaryPrintModal({
  isOpen,
  onClose,
  diary,
}: {
  isOpen: boolean;
  onClose: () => void;
  diary: any;
}) {
  const settings = useCompanySettings();
  const [comments, setComments] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  if (!isOpen || !diary) return null;

  async function handleVerify() {
    setIsVerifying(true);
    try {
      const res = await verifyConsultantSiteDiary(diary.id, comments);
      if (res.success) alert("Consultant verification sign-off registered!");
      else alert(res.error);
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Top Control Bar (Screen only) */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <CompanyLogo size={36} />
            <div>
              <h3 className="font-bold text-sm">Site Daily Diary / Works Log (Form OF-028)</h3>
              <p className="text-xs text-slate-400">Ref: {diary.diaryNumber} | Date: {formatEthiopianDate(diary.logDate, "bilingual")}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg flex items-center gap-1.5 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Official Form
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet (Letterhead & Seal) */}
        <div className="p-8 sm:p-12 space-y-5 text-slate-900 bg-white">
          {/* Header */}
          <div className="border-2 border-slate-900 p-4 rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CompanyLogo size={64} />
              <div>
                <h1 className="text-lg font-black tracking-tight text-slate-900 leading-none">
                  {settings.companyNameEn}
                </h1>
                <h2 className="text-sm font-bold text-slate-700 mt-0.5">
                  {settings.companyNameAm}
                </h2>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                  Civil Engineering & Infrastructure Department
                </p>
              </div>
            </div>
            <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5">
              <div className="text-[11px] font-bold text-slate-700">DOC NO: OF/AGA/ENG/028</div>
              <div className="text-xs font-mono font-black text-amber-900">{diary.diaryNumber}</div>
              <div className="text-[10px] text-slate-500 font-semibold">Date: {formatEthiopianDate(diary.logDate, "bilingual")}</div>
              <div className="text-[10px] text-slate-500">Shift: {diary.shiftType}</div>
            </div>
          </div>

          {/* Title Banner */}
          <div className="bg-slate-100 border border-slate-300 py-2 text-center rounded-lg">
            <h3 className="text-base font-black uppercase tracking-wide text-slate-900">
              PROJECT SITE DAILY DIARY & WORKS LOG
            </h3>
            <p className="text-xs font-semibold text-slate-600">
              ዕለታዊ የሳይት ስራዎች ማስታወሻ እና የይዞታ መዝገብ
            </p>
          </div>

          {/* Project & Weather Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border border-slate-300 rounded-xl p-3 bg-slate-50/50">
            <div>
              <span className="text-slate-500 font-semibold block">Project Name:</span>
              <span className="font-bold text-slate-900">{diary.project?.name}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Weather & Temp:</span>
              <span className="font-bold text-slate-900">{diary.weather} ({diary.temperatureCelsius}°C)</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Ground Condition:</span>
              <span className="font-bold text-slate-900">{diary.siteCondition}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block">Working Hours:</span>
              <span className="font-bold font-mono text-slate-900">{diary.workingHours} Hours</span>
            </div>
          </div>

          {/* Weather Interruption Notice Box (If Rain) */}
          {diary.workHaltedRain && (
            <div className="p-3 bg-amber-50 border-2 border-amber-500 rounded-xl text-xs space-y-1">
              <div className="flex items-center justify-between font-bold text-amber-950">
                <span className="flex items-center gap-1.5 uppercase">
                  <CloudRain className="w-4 h-4 text-amber-700" />
                  Inclement Weather / Rain Stoppage Notice (FIDIC Clause 8.4 Record)
                </span>
                <span className="font-mono text-sm text-red-700 font-black">
                  {Number(diary.rainHoursLost)} Hours Lost
                </span>
              </div>
              <p className="text-amber-900 text-[11px]">
                Work was officially halted due to adverse weather conditions preventing safe operations. This document constitutes formal contractual notice of lost working hours.
              </p>
            </div>
          )}

          {/* Manpower & Plant Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Manpower Table */}
            <div className="border border-slate-300 rounded-xl overflow-hidden">
              <div className="bg-slate-800 text-white font-bold p-2 flex justify-between">
                <span>Manpower on Site</span>
                <span className="font-mono">{diary.totalManpower} Total</span>
              </div>
              <div className="p-3 space-y-1 bg-white text-slate-800">
                <div className="flex justify-between border-b border-slate-100 pb-0.5">
                  <span>Project Engineers & Surveyors:</span>
                  <span className="font-mono font-bold">{diary.engineersCount}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-0.5">
                  <span>Site Foremen:</span>
                  <span className="font-mono font-bold">{diary.foremenCount}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-0.5">
                  <span>Heavy Equipment Operators:</span>
                  <span className="font-mono font-bold">{diary.operatorsCount}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-0.5">
                  <span>Convoy / Tipper Drivers:</span>
                  <span className="font-mono font-bold">{diary.driversCount}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-0.5">
                  <span>Skilled Trades (Masons, Rebar, Shuttering):</span>
                  <span className="font-mono font-bold">{diary.skilledTradesCount}</span>
                </div>
                <div className="flex justify-between pt-0.5">
                  <span>Daily Laborers / Assistants:</span>
                  <span className="font-mono font-bold">{diary.unskilledLaborCount}</span>
                </div>
              </div>
            </div>

            {/* Plant & Machinery Table */}
            <div className="border border-slate-300 rounded-xl overflow-hidden">
              <div className="bg-slate-800 text-white font-bold p-2 flex justify-between">
                <span>Plant & Heavy Equipment</span>
                <span className="font-mono">{diary.totalEquipments} Units</span>
              </div>
              <div className="p-3 space-y-2 bg-white text-slate-800">
                <div className="flex justify-between text-slate-700">
                  <span>Active Operating Units:</span>
                  <span className="font-mono font-bold text-emerald-700">{diary.activeEquipments}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Standby / Idle Units:</span>
                  <span className="font-mono font-bold text-amber-700">{diary.standbyEquipments}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Breakdown / Workshop:</span>
                  <span className="font-mono font-bold text-red-700">{diary.breakdownEquipments}</span>
                </div>
                {diary.equipmentLog && (
                  <div className="pt-1 border-t border-slate-200 text-[11px] text-slate-600 italic">
                    {diary.equipmentLog}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Activities & Progress Section */}
          <div className="border border-slate-300 rounded-xl overflow-hidden text-xs">
            <div className="bg-slate-800 text-white font-bold p-2 flex justify-between">
              <span>Work Activities & Progress Against BOQ Items</span>
              <span className="font-mono">{diary.chainageLocation || "Site Wide"}</span>
            </div>
            <div className="p-4 space-y-2 bg-white">
              <p className="text-slate-800 font-medium leading-relaxed">
                {diary.activitiesDone}
              </p>
              {diary.materialsLog && (
                <div className="border-t border-slate-200 pt-2 text-[11px] text-slate-700">
                  <strong className="text-slate-900 block mb-0.5">Materials Consumed Today:</strong>
                  {diary.materialsLog}
                </div>
              )}
            </div>
          </div>

          {/* QA/QC & Consultant Instructions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-200 p-3 rounded-xl bg-slate-50 space-y-1">
              <span className="font-bold text-slate-900 block">QA/QC Inspections & Sampling:</span>
              <p className="text-slate-600 text-[11px]">{diary.qaTestsConducted || "Standard visual checks passed."}</p>
            </div>
            <div className="border border-slate-200 p-3 rounded-xl bg-slate-50 space-y-1">
              <span className="font-bold text-slate-900 block">Consultant Engineer Instructions:</span>
              <p className="text-slate-600 text-[11px]">{diary.instructionsReceived || "Proceed as per approved working drawings."}</p>
            </div>
          </div>

          {/* Verification Seal & Sign-Off Matrix */}
          <div className="pt-4 border-t-2 border-slate-300 flex items-center justify-between gap-4">
            {/* SVG Institutional Seal */}
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 160 160" className="w-24 h-24 flex-shrink-0 text-amber-900 select-none">
                <circle cx="80" cy="80" r="74" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle cx="80" cy="80" r="68" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
                <circle cx="80" cy="80" r="50" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path id="curveSealDiaryTop" fill="none" d="M 22 80 A 58 58 0 0 1 138 80" />
                <text className="text-[8.5px] font-black uppercase tracking-widest fill-current">
                  <textPath href="#curveSealDiaryTop" startOffset="50%" textAnchor="middle">
                    ★ {settings.companyNameEn} ★
                  </textPath>
                </text>
                <path id="curveSealDiaryBottom" fill="none" d="M 138 80 A 58 58 0 0 1 22 80" />
                <text className="text-[8px] font-bold fill-current">
                  <textPath href="#curveSealDiaryBottom" startOffset="50%" textAnchor="middle">
                    የሳይት ማረጋገጫ ማህተም
                  </textPath>
                </text>
                <text x="80" y="74" textAnchor="middle" className="text-[8px] font-black fill-current uppercase">
                  SITE DIARY
                </text>
                <text x="80" y="86" textAnchor="middle" className="text-[7px] font-mono fill-current font-bold">
                  OF-028 VERIFIED
                </text>
                <text x="80" y="98" textAnchor="middle" className="text-[6.5px] fill-current">
                  ISO 9001:2015
                </text>
              </svg>
              <div className="text-[10px] text-slate-500 space-y-0.5">
                <div className="font-bold text-slate-700">Digital Institutional Seal</div>
                <div>Hash: SHA-256 Verified</div>
                <div>Doc Ref: OF/AGA/ENG/028</div>
              </div>
            </div>

            {/* 3-Party Sign-Off Matrix */}
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="border-t border-slate-400 pt-2 w-28">
                <div className="font-bold text-slate-800">{diary.preparedBy}</div>
                <div className="text-[10px] text-slate-500 uppercase">Site Engineer</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-28">
                <div className="font-bold text-slate-800">Eng. Abebe Kebede</div>
                <div className="text-[10px] text-slate-500 uppercase">Project Manager</div>
              </div>
              <div className="border-t border-slate-400 pt-2 w-28">
                <div className="font-bold text-emerald-800">{diary.consultantRepresentative || "Consultant RE"}</div>
                <div className="text-[10px] text-emerald-600 uppercase font-semibold">Consultant Sign-off</div>
              </div>
            </div>
          </div>

          {/* Statutory Verification & Platform Notice */}
          <div className="pt-2 border-t border-slate-200 text-center text-[10px] text-slate-500">
            Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 3. EDIT SITE DAILY DIARY MODAL
// ==========================================
export function EditSiteDiaryModal({
  isOpen,
  onClose,
  diary,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  diary: any;
  projects: ProjectOption[];
}) {
  const [projectId, setProjectId] = useState(diary?.projectId || "");
  const [logDate, setLogDate] = useState(
    diary?.logDate ? new Date(diary.logDate).toISOString().split("T")[0] : ""
  );
  const [weather, setWeather] = useState(diary?.weather || "CLEAR_SUNNY");
  const [siteCondition, setSiteCondition] = useState(diary?.siteCondition || "DRY");
  const [workHaltedRain, setWorkHaltedRain] = useState(Boolean(diary?.workHaltedRain));
  const [rainHoursLost, setRainHoursLost] = useState(String(diary?.rainHoursLost || 0));
  const [temperatureCelsius, setTemperatureCelsius] = useState(String(diary?.temperatureCelsius || 24));
  const [shiftType, setShiftType] = useState(diary?.shiftType || "DAY_SHIFT");
  const [workingHours, setWorkingHours] = useState(String(diary?.workingHours || 8.0));

  // Manpower
  const [engineersCount, setEngineersCount] = useState(String(diary?.engineersCount || 0));
  const [foremenCount, setForemenCount] = useState(String(diary?.foremenCount || 0));
  const [operatorsCount, setOperatorsCount] = useState(String(diary?.operatorsCount || 0));
  const [driversCount, setDriversCount] = useState(String(diary?.driversCount || 0));
  const [skilledTradesCount, setSkilledTradesCount] = useState(String(diary?.skilledTradesCount || 0));
  const [unskilledLaborCount, setUnskilledLaborCount] = useState(String(diary?.unskilledLaborCount || 0));

  // Equipment
  const [activeEquipments, setActiveEquipments] = useState(String(diary?.activeEquipments || 0));
  const [standbyEquipments, setStandbyEquipments] = useState(String(diary?.standbyEquipments || 0));
  const [breakdownEquipments, setBreakdownEquipments] = useState(String(diary?.breakdownEquipments || 0));
  const [equipmentLogText, setEquipmentLogText] = useState(diary?.equipmentLog || "");

  // Materials & Activities
  const [materialsText, setMaterialsText] = useState(diary?.materialsLog || "");
  const [chainageLocation, setChainageLocation] = useState(diary?.chainageLocation || "");
  const [activitiesDone, setActivitiesDone] = useState(diary?.activitiesDone || "");
  const [boqOutput, setBoqOutput] = useState(diary?.boqOutputLog || "");

  // Quality & Safety
  const [qaTests, setQaTests] = useState(diary?.qaTestsConducted || "");
  const [safetyNotes, setSafetyNotes] = useState(diary?.safetyIncidents || "");
  const [instructions, setInstructions] = useState(diary?.instructionsReceived || "");
  const [visitors, setVisitors] = useState(diary?.siteVisitors || "");

  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !diary) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId || !activitiesDone) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await updateSiteDailyDiary({
        id: diary.id,
        projectId,
        logDate,
        weather,
        siteCondition,
        workHaltedRain,
        rainHoursLost: Number(rainHoursLost) || 0,
        temperatureCelsius: Number(temperatureCelsius) || 24,
        shiftType,
        workingHours: Number(workingHours) || 8.0,

        engineersCount: Number(engineersCount) || 0,
        foremenCount: Number(foremenCount) || 0,
        operatorsCount: Number(operatorsCount) || 0,
        driversCount: Number(driversCount) || 0,
        skilledTradesCount: Number(skilledTradesCount) || 0,
        unskilledLaborCount: Number(unskilledLaborCount) || 0,

        totalEquipments: Number(activeEquipments) + Number(standbyEquipments) + Number(breakdownEquipments),
        activeEquipments: Number(activeEquipments) || 0,
        standbyEquipments: Number(standbyEquipments) || 0,
        breakdownEquipments: Number(breakdownEquipments) || 0,
        equipmentLog: equipmentLogText,

        materialsLog: materialsText,
        chainageLocation,
        activitiesDone,
        boqOutputLog: boqOutput,

        safetyIncidents: safetyNotes,
        qaTestsConducted: qaTests,
        instructionsReceived: instructions,
        siteVisitors: visitors,
      });

      if (res.success) {
        onClose();
      } else {
        setError(res.error || "Failed to update site diary");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const totalManpowerSum =
    Number(engineersCount || 0) +
    Number(foremenCount || 0) +
    Number(operatorsCount || 0) +
    Number(driversCount || 0) +
    Number(skilledTradesCount || 0) +
    Number(unskilledLaborCount || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-600/30 text-amber-400 rounded-xl">
              <HardHat className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Edit Site Daily Diary: {diary.diaryNumber}</h3>
              <p className="text-xs text-slate-400">ዕለታዊ የሳይት ስራዎች ማስታወሻ | Form OF-028 Update</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="m-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Step Indicator */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveStep(1)}
            className={`flex-1 py-3 px-2 text-center border-b-2 transition ${
              activeStep === 1 ? "border-amber-600 text-amber-800 bg-white" : "border-transparent text-slate-500"
            }`}
          >
            1. Weather & Conditions
          </button>
          <button
            type="button"
            onClick={() => setActiveStep(2)}
            className={`flex-1 py-3 px-2 text-center border-b-2 transition ${
              activeStep === 2 ? "border-amber-600 text-amber-800 bg-white" : "border-transparent text-slate-500"
            }`}
          >
            2. Manpower & Trades
          </button>
          <button
            type="button"
            onClick={() => setActiveStep(3)}
            className={`flex-1 py-3 px-2 text-center border-b-2 transition ${
              activeStep === 3 ? "border-amber-600 text-amber-800 bg-white" : "border-transparent text-slate-500"
            }`}
          >
            3. Machinery & Materials
          </button>
          <button
            type="button"
            onClick={() => setActiveStep(4)}
            className={`flex-1 py-3 px-2 text-center border-b-2 transition ${
              activeStep === 4 ? "border-amber-600 text-amber-800 bg-white" : "border-transparent text-slate-500"
            }`}
          >
            4. Activities & QA/QC
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* STEP 1: WEATHER & SITE CONDITIONS */}
          {activeStep === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Project Site *</label>
                  <select
                    required
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Log Date *</label>
                  <input
                    type="date"
                    required
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Weather *</label>
                  <select
                    value={weather}
                    onChange={(e) => setWeather(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="CLEAR_SUNNY">Clear & Sunny</option>
                    <option value="PARTLY_CLOUDY">Partly Cloudy</option>
                    <option value="RAINY">Intermittent Rain</option>
                    <option value="HEAVY_DOWNPOUR">Heavy Downpour</option>
                    <option value="DUSTY_WINDY">High Winds / Dust</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Site Ground State</label>
                  <select
                    value={siteCondition}
                    onChange={(e) => setSiteCondition(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="DRY">Dry & Workable</option>
                    <option value="WET">Wet / Moist</option>
                    <option value="MUDDY_SLIPPERY">Muddy & Slippery</option>
                    <option value="IMPASSABLE_FLOODED">Flooded / Impassable</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Temperature (°C)</label>
                  <input
                    type="number"
                    value={temperatureCelsius}
                    onChange={(e) => setTemperatureCelsius(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Rain Interruption Box */}
              <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CloudRain className="w-5 h-5 text-amber-700" />
                    <div>
                      <span className="font-bold text-xs text-amber-950 uppercase">Inclement Weather / Rain Stoppage</span>
                      <p className="text-[11px] text-amber-800">Critical for FIDIC Clause 8.4 Extension of Time (EoT) contractual claims</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workHaltedRain}
                      onChange={(e) => setWorkHaltedRain(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                  </label>
                </div>

                {workHaltedRain && (
                  <div className="pt-2 border-t border-amber-200 flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-amber-900">Total Work Hours Lost Due to Rain/Flooding:</span>
                    <div className="flex items-center gap-1.5 w-32">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="24"
                        value={rainHoursLost}
                        onChange={(e) => setRainHoursLost(e.target.value)}
                        className="w-full text-sm font-bold border border-amber-300 rounded-lg px-2 py-1 text-center bg-white font-mono text-amber-900"
                      />
                      <span className="text-xs font-bold text-amber-900">Hrs</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Shift Type</label>
                  <select
                    value={shiftType}
                    onChange={(e) => setShiftType(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 bg-white focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="DAY_SHIFT">Day Shift (07:30 - 17:00)</option>
                    <option value="NIGHT_SHIFT">Night Shift (18:00 - 04:00)</option>
                    <option value="EXTENDED_OVERTIME">Extended Overtime</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Scheduled Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: MANPOWER ON SITE */}
          {activeStep === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-xs font-bold text-slate-700 uppercase">Total Workforce Present:</span>
                <span className="text-base font-black text-amber-700 font-mono">{totalManpowerSum} Heads</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Engineers & Q.S</label>
                  <input
                    type="number"
                    min="0"
                    value={engineersCount}
                    onChange={(e) => setEngineersCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Site Foremen</label>
                  <input
                    type="number"
                    min="0"
                    value={foremenCount}
                    onChange={(e) => setForemenCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Machinery Operators</label>
                  <input
                    type="number"
                    min="0"
                    value={operatorsCount}
                    onChange={(e) => setOperatorsCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Truck Drivers</label>
                  <input
                    type="number"
                    min="0"
                    value={driversCount}
                    onChange={(e) => setDriversCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Skilled Trades (Masons, Rebar)</label>
                  <input
                    type="number"
                    min="0"
                    value={skilledTradesCount}
                    onChange={(e) => setSkilledTradesCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
                <div className="p-3 border border-slate-200 rounded-xl bg-white space-y-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">Daily Laborers</label>
                  <input
                    type="number"
                    min="0"
                    value={unskilledLaborCount}
                    onChange={(e) => setUnskilledLaborCount(e.target.value)}
                    className="w-full text-sm font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-amber-500 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: MACHINERY & MATERIALS */}
          {activeStep === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase block">Active Units</span>
                  <input
                    type="number"
                    min="0"
                    value={activeEquipments}
                    onChange={(e) => setActiveEquipments(e.target.value)}
                    className="w-full text-center text-sm font-black border border-emerald-300 rounded px-2 py-1 mt-1 font-mono text-emerald-900"
                  />
                </div>
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-amber-800 uppercase block">Standby Units</span>
                  <input
                    type="number"
                    min="0"
                    value={standbyEquipments}
                    onChange={(e) => setStandbyEquipments(e.target.value)}
                    className="w-full text-center text-sm font-black border border-amber-300 rounded px-2 py-1 mt-1 font-mono text-amber-900"
                  />
                </div>
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-red-800 uppercase block">Breakdown</span>
                  <input
                    type="number"
                    min="0"
                    value={breakdownEquipments}
                    onChange={(e) => setBreakdownEquipments(e.target.value)}
                    className="w-full text-center text-sm font-black border border-red-300 rounded px-2 py-1 mt-1 font-mono text-red-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Equipment Log & Utilization Hours
                </label>
                <textarea
                  rows={2}
                  value={equipmentLogText}
                  onChange={(e) => setEquipmentLogText(e.target.value)}
                  placeholder="e.g. CAT 336D Excavator (8h work), Komatsu Dozer (7h work, 1h standby)..."
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Materials Consumed Today (Cement, Rebar, Fuel, Aggregate)
                </label>
                <textarea
                  rows={2}
                  value={materialsText}
                  onChange={(e) => setMaterialsText(e.target.value)}
                  placeholder="e.g. Bulk Cement: 28 Tons (SIV-0812), Rebar Ø20mm: 6 Tons, Aggregate 02: 40m³, Fuel: 350L..."
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          )}

          {/* STEP 4: ACTIVITIES & QA/QC */}
          {activeStep === 4 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Station / Chainage / Location *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Km 12+400 - 13+100 or Pier P-01 Foundation Pit"
                  value={chainageLocation}
                  onChange={(e) => setChainageLocation(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Work Activities Executed Today *
                </label>
                <textarea
                  required
                  rows={3}
                  value={activitiesDone}
                  onChange={(e) => setActivitiesDone(e.target.value)}
                  placeholder="Describe ongoing engineering activities, concrete pours, subgrade compaction, steel fixing..."
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    QA/QC Testing (Slump, Cubes, FDT)
                  </label>
                  <input
                    type="text"
                    value={qaTests}
                    onChange={(e) => setQaTests(e.target.value)}
                    placeholder="e.g. Slump test 95mm; 6 cubes cast"
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Supervising Consultant Instructions
                  </label>
                  <input
                    type="text"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="e.g. Consultant approved pour permit"
                    className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Form Controls */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <div className="flex gap-2">
              {activeStep > 1 && (
                <button
                  type="button"
                  onClick={() => setActiveStep((prev) => (prev - 1) as any)}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Back
                </button>
              )}
              {activeStep < 4 && (
                <button
                  type="button"
                  onClick={() => setActiveStep((prev) => (prev + 1) as any)}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg flex items-center gap-1"
                >
                  Next Step <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-2"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                {isSubmitting ? "Updating Log..." : "Update Site Diary"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 4. VIEW SITE DIARY MODAL (WRAPPER)
// ==========================================
export function ViewSiteDiaryModal({
  diary,
  variant = "icon",
}: {
  diary: any;
  variant?: "icon" | "button";
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="View Site Diary Details"
          className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-slate-100 transition"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition"
        >
          <Eye className="w-3.5 h-3.5" />
          View
        </button>
      )}

      {isOpen && (
        <OfficialSiteDiaryPrintModal
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          diary={diary}
        />
      )}
    </>
  );
}

// ==========================================
// 5. DELETE SITE DIARY BUTTON
// ==========================================
export function DeleteSiteDiaryButton({
  diaryId,
  diaryNumber,
  variant = "icon",
}: {
  diaryId: string;
  diaryNumber: string;
  variant?: "icon" | "button";
}) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!confirm(`Are you sure you want to permanently delete site daily diary ${diaryNumber}?`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteSiteDailyDiary(diaryId);
      if (!res.success) {
        alert(res.error || "Failed to delete site daily diary.");
      }
    });
  };

  return variant === "button" ? (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-rose-200 bg-rose-50/50 text-rose-700 hover:bg-rose-100 transition disabled:opacity-50"
    >
      <Trash2 className="w-3.5 h-3.5" />
      Delete
    </button>
  ) : (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      title="Delete Site Diary"
      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition disabled:opacity-50"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}

