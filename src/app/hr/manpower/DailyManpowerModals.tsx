"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  X,
  Users,
  HardHat,
  Calendar,
  Clock,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Printer,
  FileSpreadsheet,
  Building2,
  Sun,
  CloudRain,
  ShieldCheck,
  Briefcase,
  Layers,
  MapPin,
  ChevronRight,
  UserCheck,
  UserX,
  Sparkles,
} from "lucide-react";
import {
  DailyCasualLaborItem,
  ContractStaffAttendanceItem,
  PermanentStaffAttendanceItem,
  GangDistributionItem,
  upsertDailyManpowerReport,
  UpsertDailyManpowerInput,
  CasualPayrollRollupSummary,
} from "./actions";
import { CompanyLetterhead, LetterheadSettings } from "@/components/common/CompanyLetterhead";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
  location?: string | null;
}

export interface EmployeeOption {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  department: string;
  position: string;
  employmentType: string;
  projectId?: string | null;
}

export interface SerializedDailyManpowerReport {
  id: string;
  reportNumber: string;
  reportDate: string;
  reportDateEth: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  projectLocation?: string | null;
  shiftType: string;
  weatherCondition: string;
  siteCondition: string;
  hoursLost: number;
  temperatureCelsius: number;
  workingHours: number;
  permanentCount: number;
  contractCount: number;
  dailyCasualCount: number;
  totalManpower: number;
  skilledCasualCount: number;
  unskilledCasualCount: number;
  totalDailyWages: number;
  totalOvertimeHours: number;
  totalOvertimePay: number;
  permanentRoster: PermanentStaffAttendanceItem[];
  contractRoster: ContractStaffAttendanceItem[];
  dailyLaborRoster: DailyCasualLaborItem[];
  gangDistribution: GangDistributionItem[];
  workActivities: string;
  chainageLocation: string;
  safetyIncidents: string;
  adequateManpower: boolean;
  remarks: string;
  preparedBy: string;
  preparedByTitle: string;
  verifiedBy?: string | null;
  verifiedByTitle: string;
  approvedBy?: string | null;
  approvedByTitle: string;
  status: string;
  createdAt: string;
}

const STANDARD_TRADES = [
  { trade: "Carpentry & Formwork", tradeAmharic: "አናጺዎችና ፎርምዎርክ", skillLevel: "SKILLED" as const, defaultRate: 900 },
  { trade: "Bar Bending & Steel Fixing", tradeAmharic: "ብረት አጣፊዎችና አስሪዎች", skillLevel: "SKILLED" as const, defaultRate: 950 },
  { trade: "Masonry & Stone Pitching", tradeAmharic: "ግንበኞችና ድንጋይ ፈላጮች", skillLevel: "SKILLED" as const, defaultRate: 850 },
  { trade: "Concreting & Mechanical Pouring", tradeAmharic: "ኮንክሪት ማፍሰስና ቫይብሬተር", skillLevel: "SEMI_SKILLED" as const, defaultRate: 650 },
  { trade: "Plumbing & Drainage Pipe Laying", tradeAmharic: "የቧንቧና የፍሳሽ መስመር", skillLevel: "SKILLED" as const, defaultRate: 850 },
  { trade: "Scaffolders & Falsework", tradeAmharic: "ስካፎልደሮችና ድጋፍ ሰሪዎች", skillLevel: "SKILLED" as const, defaultRate: 800 },
  { trade: "Excavation & Trenching Helpers", tradeAmharic: "የመቆፈሪያና አፈር ረዳቶች", skillLevel: "UNSKILLED" as const, defaultRate: 450 },
  { trade: "Traffic Flagmen & Site Watchmen", tradeAmharic: "የትራፊክ ምልክት አሳዮችና ጠባቂዎች", skillLevel: "UNSKILLED" as const, defaultRate: 400 },
  { trade: "Site Cleaning & Environmental Helpers", tradeAmharic: "የሳይት ጽዳትና ቆሻሻ አወጋገድ", skillLevel: "UNSKILLED" as const, defaultRate: 400 },
  { trade: "Painters & Surface Coating", tradeAmharic: "ቀለም ቀቢዎችና የማለስለስ", skillLevel: "SKILLED" as const, defaultRate: 800 },
  { trade: "Welders & Structural Fabricators", tradeAmharic: "ብየዳዎችና ሜታል ስራዎች", skillLevel: "SKILLED" as const, defaultRate: 1000 },
  { trade: "Electrical & Temporary Lighting", tradeAmharic: "ኤሌክትሪሻኖችና የሳይት መብራት", skillLevel: "SKILLED" as const, defaultRate: 900 },
];

// ==========================================
// MODAL 1: NEW / EDIT DAILY MANPOWER REPORT
// ==========================================
export function NewDailyManpowerModal({
  isOpen,
  onClose,
  projects,
  employees,
  initialData,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectOption[];
  employees: EmployeeOption[];
  initialData?: SerializedDailyManpowerReport | null;
  onSuccess?: () => void;
}) {
  const [projectId, setProjectId] = useState(
    initialData?.projectId || projects[0]?.id || ""
  );
  const [reportDate, setReportDate] = useState(
    initialData?.reportDate
      ? initialData.reportDate.split("T")[0]
      : new Date().toISOString().split("T")[0]
  );
  const [shiftType, setShiftType] = useState(initialData?.shiftType || "DAY_SHIFT");
  const [weatherCondition, setWeatherCondition] = useState(
    initialData?.weatherCondition || "CLEAR_SUNNY"
  );
  const [siteCondition, setSiteCondition] = useState(
    initialData?.siteCondition || "NORMAL"
  );
  const [hoursLost, setHoursLost] = useState(initialData?.hoursLost || 0);
  const [temperatureCelsius, setTemperatureCelsius] = useState(
    initialData?.temperatureCelsius || 24
  );
  const [workingHours, setWorkingHours] = useState(
    initialData?.workingHours || 8
  );

  const [activeTab, setActiveTab] = useState<"casual" | "contract" | "permanent" | "activities">("casual");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Permanent staff roster state
  const [permanentRoster, setPermanentRoster] = useState<PermanentStaffAttendanceItem[]>(
    () => {
      if (initialData?.permanentRoster?.length) {
        return initialData.permanentRoster;
      }
      return employees
        .filter((e) => e.employmentType === "PERMANENT")
        .slice(0, 8)
        .map((e) => ({
          employeeId: e.id,
          employeeCode: e.employeeCode,
          name: `${e.firstName} ${e.lastName}`,
          position: e.position,
          department: e.department,
          attendanceStatus: "PRESENT",
          hoursWorked: 8,
          dutyStation: "Site Office / Field",
          supervisedActivities: "Daily site works execution",
        }));
    }
  );

  // Contract staff roster state
  const [contractRoster, setContractRoster] = useState<ContractStaffAttendanceItem[]>(
    () => {
      if (initialData?.contractRoster?.length) {
        return initialData.contractRoster;
      }
      const contractEmps = employees.filter(
        (e) => e.employmentType === "CONTRACTUAL" || e.employmentType === "TEMPORARY"
      );
      if (contractEmps.length > 0) {
        return contractEmps.map((e) => ({
          employeeId: e.id,
          employeeCode: e.employeeCode,
          name: `${e.firstName} ${e.lastName}`,
          position: e.position,
          department: e.department,
          attendanceStatus: "PRESENT",
          shiftType: "DAY_SHIFT",
          hoursWorked: 8,
          otHours: 0,
          assignedZone: "Main Site Section",
          remarks: "",
        }));
      }
      return [
        {
          employeeId: "cnt-surv-01",
          employeeCode: "CNT-SUR-001",
          name: "Solomon Desta",
          position: "Senior Site Surveyor",
          department: "Survey & Geomatics",
          attendanceStatus: "PRESENT",
          shiftType: "DAY_SHIFT",
          hoursWorked: 8,
          otHours: 1.5,
          assignedZone: "Setting Out & Levels",
          remarks: "Total station alignment",
        },
        {
          employeeId: "cnt-frm-02",
          employeeCode: "CNT-FRM-008",
          name: "Fikadu Tsegaye",
          position: "Structural Works Foreman",
          department: "Site Operations",
          attendanceStatus: "PRESENT",
          shiftType: "DAY_SHIFT",
          hoursWorked: 8,
          otHours: 0,
          assignedZone: "Zone B Superstructure",
          remarks: "Gang supervision",
        },
      ];
    }
  );

  // Daily casual labor roster state
  const [dailyLaborRoster, setDailyLaborRoster] = useState<DailyCasualLaborItem[]>(
    () => {
      if (initialData?.dailyLaborRoster?.length) {
        return initialData.dailyLaborRoster;
      }
      return [
        {
          id: "gang-1",
          gangLeader: "Mulugeta Bekele (Foreman)",
          trade: "Carpentry & Formwork",
          tradeAmharic: "አናጺዎችና ፎርምዎርክ",
          skillLevel: "SKILLED",
          workerCount: 8,
          workerNames: "Mulugeta B. + 7 carpenters",
          dailyRate: 900,
          regularHours: 8,
          otHours: 2,
          totalPay: 9900,
          taskDescription: "Pier 2 foundation formwork erection",
          paymentStatus: "PENDING_PAYROLL",
        },
        {
          id: "gang-2",
          gangLeader: "Alazar Wolde (Steel Foreman)",
          trade: "Bar Bending & Steel Fixing",
          tradeAmharic: "ብረት አጣፊዎችና አስሪዎች",
          skillLevel: "SKILLED",
          workerCount: 10,
          workerNames: "Alazar W. + 9 steel fixers",
          dailyRate: 950,
          regularHours: 8,
          otHours: 2,
          totalPay: 13062.5,
          taskDescription: "Deck slab rebar tying (Ø24mm & Ø16mm)",
          paymentStatus: "PENDING_PAYROLL",
        },
        {
          id: "gang-3",
          gangLeader: "Tesfaye Negash (Concrete Lead)",
          trade: "Concreting & Mechanical Pouring",
          tradeAmharic: "ኮንክሪት ማፍሰስና ቫይብሬተር",
          skillLevel: "SEMI_SKILLED",
          workerCount: 14,
          workerNames: "Tesfaye N. + 13 workers",
          dailyRate: 650,
          regularHours: 8,
          otHours: 3,
          totalPay: 14218.75,
          taskDescription: "C-30 mix pouring for retaining wall RW-04",
          paymentStatus: "PENDING_PAYROLL",
        },
        {
          id: "gang-4",
          gangLeader: "Getachew Tola (Lead Helper)",
          trade: "Excavation & Trenching Helpers",
          tradeAmharic: "የመቆፈሪያና አፈር ረዳቶች",
          skillLevel: "UNSKILLED",
          workerCount: 16,
          workerNames: "Getachew T. + 15 casual helpers",
          dailyRate: 450,
          regularHours: 8,
          otHours: 1,
          totalPay: 8550,
          taskDescription: "Foundation trench trimming and backfilling",
          paymentStatus: "PENDING_PAYROLL",
        },
      ];
    }
  );

  const [workActivities, setWorkActivities] = useState(
    initialData?.workActivities ||
      "1. Concreting of retaining wall section RW-04.\n2. Rebar tying for deck slab bottom reinforcement.\n3. Formwork alignment for Pier 2.\n4. Trench trimming for drainage utilities."
  );
  const [chainageLocation, setChainageLocation] = useState(
    initialData?.chainageLocation || "Station 0+200 - 1+450"
  );
  const [safetyIncidents, setSafetyIncidents] = useState(
    initialData?.safetyIncidents || "Zero lost-time injuries (LTI). Mandatory morning safety toolbox talk conducted on Working at Heights and PPE compliance."
  );
  const [adequateManpower, setAdequateManpower] = useState(
    initialData?.adequateManpower !== undefined ? initialData.adequateManpower : true
  );
  const [remarks, setRemarks] = useState(
    initialData?.remarks || "Workforce deployment meets planned site progress targets."
  );
  const [preparedBy, setPreparedBy] = useState(
    initialData?.preparedBy || "Site Timekeeper"
  );
  const [verifiedBy, setVerifiedBy] = useState(
    initialData?.verifiedBy || "Resident Site Engineer"
  );
  const [approvedBy, setApprovedBy] = useState(
    initialData?.approvedBy || "Project Manager"
  );

  // Real-time computed totals
  const computedTotals = useMemo(() => {
    const permPresent = permanentRoster.filter(
      (p) => p.attendanceStatus === "PRESENT" || p.attendanceStatus === "HALF_DAY" || p.attendanceStatus === "OFFICIAL_TRAVEL"
    ).length;

    const contPresent = contractRoster.filter(
      (c) => c.attendanceStatus === "PRESENT" || c.attendanceStatus === "HALF_DAY" || c.attendanceStatus === "SITE_DUTY"
    ).length;

    let totalCasual = 0;
    let skilledCasual = 0;
    let unskilledCasual = 0;
    let totalWages = 0;
    let totalOtHours = 0;

    for (const g of dailyLaborRoster) {
      const count = Number(g.workerCount) || 0;
      totalCasual += count;
      if (g.skillLevel === "SKILLED" || g.skillLevel === "SEMI_SKILLED") {
        skilledCasual += count;
      } else {
        unskilledCasual += count;
      }

      const rate = Number(g.dailyRate) || 0;
      const regHours = Number(g.regularHours) || 8;
      const otH = Number(g.otHours) || 0;
      const hourlyBase = regHours > 0 ? rate / regHours : rate / 8;
      const regularPay = count * rate;
      const otPay = count * otH * (hourlyBase * 1.5);
      const gangTotal = regularPay + otPay;

      totalWages += gangTotal;
      totalOtHours += count * otH;
    }

    const totalManpower = permPresent + contPresent + totalCasual;

    return {
      permPresent,
      contPresent,
      totalCasual,
      skilledCasual,
      unskilledCasual,
      totalWages,
      totalOtHours,
      totalManpower,
    };
  }, [permanentRoster, contractRoster, dailyLaborRoster]);

  // Recalculate gang total pay helper
  const handleUpdateGang = (index: number, field: keyof DailyCasualLaborItem, val: any) => {
    setDailyLaborRoster((prev) => {
      const updated = [...prev];
      const g = { ...updated[index], [field]: val };

      const count = Number(g.workerCount) || 0;
      const rate = Number(g.dailyRate) || 0;
      const regHours = Number(g.regularHours) || 8;
      const otH = Number(g.otHours) || 0;
      const hourlyBase = regHours > 0 ? rate / regHours : rate / 8;
      const regPay = count * rate;
      const otPay = count * otH * (hourlyBase * 1.5);
      g.totalPay = Math.round((regPay + otPay) * 100) / 100;

      updated[index] = g;
      return updated;
    });
  };

  const handleAddGang = (presetTrade?: typeof STANDARD_TRADES[0]) => {
    const trade = presetTrade || STANDARD_TRADES[0];
    const newGang: DailyCasualLaborItem = {
      id: `gang-${Date.now()}`,
      gangLeader: `Foreman (${trade.trade.split(" ")[0]})`,
      trade: trade.trade,
      tradeAmharic: trade.tradeAmharic,
      skillLevel: trade.skillLevel,
      workerCount: 6,
      workerNames: "",
      dailyRate: trade.defaultRate,
      regularHours: 8,
      otHours: 0,
      totalPay: 6 * trade.defaultRate,
      taskDescription: `Site works for ${trade.trade}`,
      paymentStatus: "PENDING_PAYROLL",
    };
    setDailyLaborRoster((prev) => [...prev, newGang]);
  };

  const handleRemoveGang = (index: number) => {
    setDailyLaborRoster((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) {
      setErrorMsg("Please select a project site.");
      return;
    }
    if (!reportDate) {
      setErrorMsg("Please select a valid report date.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const res = await upsertDailyManpowerReport({
        id: initialData?.id,
        projectId,
        reportDate,
        shiftType,
        weatherCondition,
        siteCondition,
        hoursLost: Number(hoursLost) || 0,
        temperatureCelsius: Number(temperatureCelsius) || 24,
        workingHours: Number(workingHours) || 8,
        permanentRoster,
        contractRoster,
        dailyLaborRoster,
        workActivities,
        chainageLocation,
        safetyIncidents,
        adequateManpower,
        remarks,
        preparedBy,
        verifiedBy,
        approvedBy,
      });

      if (!res.success) {
        setErrorMsg(res.error || "Failed to save daily manpower report.");
      } else {
        onSuccess?.();
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-5xl w-full border border-gray-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-200">
        {/* MODAL HEADER */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
              <HardHat className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/20 font-bold tracking-wide">
                  FORM OF/TNT/HR/019
                </span>
                <span className="text-[11px] text-blue-200">
                  Daily Manpower Muster Roll
                </span>
              </div>
              <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
                {initialData ? "Edit Daily Manpower Report" : "Log Daily Manpower & Labor Muster Roll"}
                <span className="text-xs font-normal text-blue-200">
                  (የዕለታዊ የሰው ኃይል ሪፖርት)
                </span>
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* BASIC METADATA GRID */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                Project Site (የስራ ቦታ) *
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
                className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                Report Date (ቀን) *
              </label>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                required
                className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-[10px] text-blue-600 dark:text-blue-400 mt-0.5 block font-mono">
                {reportDate ? formatEthiopianDate(new Date(reportDate)) : ""}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                Shift Type (የስራ ፈረቃ)
              </label>
              <select
                value={shiftType}
                onChange={(e) => setShiftType(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="DAY_SHIFT">Day Shift (07:00 - 17:00)</option>
                <option value="NIGHT_SHIFT">Night Shift (18:00 - 05:00)</option>
                <option value="EXTENDED_OVERTIME">Extended Overtime</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 mb-1">
                Weather & Site Condition
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={weatherCondition}
                  onChange={(e) => setWeatherCondition(e.target.value)}
                  className="text-xs px-2 py-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white"
                >
                  <option value="CLEAR_SUNNY">Clear & Sunny</option>
                  <option value="PARTLY_CLOUDY">Partly Cloudy</option>
                  <option value="RAINY">Rainy</option>
                  <option value="HEAVY_DOWNPOUR">Heavy Downpour</option>
                  <option value="DUSTY_WINDY">Dusty / Windy</option>
                </select>
                <input
                  type="number"
                  placeholder="Temp °C"
                  value={temperatureCelsius}
                  onChange={(e) => setTemperatureCelsius(Number(e.target.value))}
                  className="text-xs px-2 py-2 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white text-center"
                />
              </div>
            </div>
          </div>

          {/* TELEMETRY COUNTER RIBBON */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60">
              <span className="text-[10px] font-bold text-blue-700 dark:text-blue-300 uppercase block">
                Total Manpower
              </span>
              <span className="text-xl font-black font-mono text-blue-900 dark:text-blue-100">
                {computedTotals.totalManpower}
              </span>
              <span className="text-[10px] text-gray-500 block">On site today</span>
            </div>

            <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60">
              <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 uppercase block">
                Permanent Staff
              </span>
              <span className="text-xl font-black font-mono text-indigo-900 dark:text-indigo-100">
                {computedTotals.permPresent}
              </span>
              <span className="text-[10px] text-gray-500 block">Engineers & Admins</span>
            </div>

            <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60">
              <span className="text-[10px] font-bold text-purple-700 dark:text-purple-300 uppercase block">
                Contract Staff
              </span>
              <span className="text-xl font-black font-mono text-purple-900 dark:text-purple-100">
                {computedTotals.contPresent}
              </span>
              <span className="text-[10px] text-gray-500 block">Foremen & Survey</span>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60">
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase block">
                Daily Casual Labor
              </span>
              <span className="text-xl font-black font-mono text-amber-900 dark:text-amber-100">
                {computedTotals.totalCasual}
              </span>
              <span className="text-[10px] text-gray-500 block">
                {computedTotals.skilledCasual} Sk / {computedTotals.unskilledCasual} Unsk
              </span>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase block">
                Est. Daily Wages
              </span>
              <span className="text-lg font-black font-mono text-emerald-900 dark:text-emerald-100">
                {computedTotals.totalWages.toLocaleString()}
              </span>
              <span className="text-[10px] text-gray-500 block">ETB / Day</span>
            </div>

            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60">
              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase block">
                Total Overtime
              </span>
              <span className="text-lg font-black font-mono text-rose-900 dark:text-rose-100">
                {computedTotals.totalOtHours} hrs
              </span>
              <span className="text-[10px] text-gray-500 block">Cumul. OT hours</span>
            </div>
          </div>

          {/* TAB NAVIGATION */}
          <div className="flex border-b border-gray-200 dark:border-slate-800 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("casual")}
              className={`px-4 py-2 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
                activeTab === "casual"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              <HardHat className="w-4 h-4 text-amber-500" />
              1. Daily Casual Labor Gangs ({dailyLaborRoster.length} Gangs • {computedTotals.totalCasual} Workers)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("contract")}
              className={`px-4 py-2 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
                activeTab === "contract"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              <Briefcase className="w-4 h-4 text-purple-500" />
              2. Contract Staff Roster ({contractRoster.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("permanent")}
              className={`px-4 py-2 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
                activeTab === "permanent"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              <Users className="w-4 h-4 text-indigo-500" />
              3. Permanent Staff Roster ({permanentRoster.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("activities")}
              className={`px-4 py-2 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
                activeTab === "activities"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              <Layers className="w-4 h-4 text-emerald-500" />
              4. Activities, Safety & Sign-offs
            </button>
          </div>

          {/* TAB 1: DAILY CASUAL LABOR GANGS */}
          {activeTab === "casual" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                  Daily Casual Labor Gangs (የቀን ሰራተኞች የስም ዝርዝርና የቀን ክፍያ)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-gray-500 mr-1">Quick Add:</span>
                  {STANDARD_TRADES.slice(0, 4).map((t) => (
                    <button
                      key={t.trade}
                      type="button"
                      onClick={() => handleAddGang(t)}
                      className="text-[10px] px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 font-medium"
                    >
                      + {t.trade.split(" ")[0]}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleAddGang()}
                    className="text-xs px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Custom Gang
                  </button>
                </div>
              </div>

              <div className="border border-gray-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="p-2.5">Trade & Skill</th>
                      <th className="p-2.5">Gang Leader</th>
                      <th className="p-2.5 text-center">Workers</th>
                      <th className="p-2.5 text-right">Rate (ETB)</th>
                      <th className="p-2.5 text-center">Reg (h)</th>
                      <th className="p-2.5 text-center">OT (h)</th>
                      <th className="p-2.5 text-right">Total Pay (ETB)</th>
                      <th className="p-2.5">Assigned Activity / Task</th>
                      <th className="p-2.5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {dailyLaborRoster.map((gang, index) => (
                      <tr key={gang.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-850/50">
                        <td className="p-2">
                          <input
                            type="text"
                            value={gang.trade}
                            onChange={(e) => handleUpdateGang(index, "trade", e.target.value)}
                            className="w-full text-xs font-semibold px-2 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          />
                          <div className="flex gap-1 mt-1">
                            <select
                              value={gang.skillLevel}
                              onChange={(e) => handleUpdateGang(index, "skillLevel", e.target.value)}
                              className="text-[10px] px-1 py-0.5 rounded bg-gray-100 dark:bg-slate-800 border-none text-gray-600 dark:text-gray-400"
                            >
                              <option value="SKILLED">Skilled</option>
                              <option value="SEMI_SKILLED">Semi-Skilled</option>
                              <option value="UNSKILLED">Unskilled</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Amharic title..."
                              value={gang.tradeAmharic || ""}
                              onChange={(e) => handleUpdateGang(index, "tradeAmharic", e.target.value)}
                              className="text-[10px] px-1 py-0.5 rounded bg-transparent border border-gray-200 dark:border-slate-800 flex-1 text-gray-500"
                            />
                          </div>
                        </td>

                        <td className="p-2">
                          <input
                            type="text"
                            value={gang.gangLeader}
                            onChange={(e) => handleUpdateGang(index, "gangLeader", e.target.value)}
                            placeholder="Leader name..."
                            className="w-full text-xs px-2 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          />
                          <input
                            type="text"
                            value={gang.workerNames || ""}
                            onChange={(e) => handleUpdateGang(index, "workerNames", e.target.value)}
                            placeholder="Names / tally..."
                            className="w-full text-[10px] text-gray-500 px-2 py-0.5 rounded bg-transparent border border-gray-100 dark:border-slate-800 mt-1"
                          />
                        </td>

                        <td className="p-2 text-center">
                          <input
                            type="number"
                            min="1"
                            value={gang.workerCount}
                            onChange={(e) => handleUpdateGang(index, "workerCount", Number(e.target.value))}
                            className="w-14 text-center font-bold text-xs px-1 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          />
                        </td>

                        <td className="p-2 text-right">
                          <input
                            type="number"
                            step="10"
                            value={gang.dailyRate}
                            onChange={(e) => handleUpdateGang(index, "dailyRate", Number(e.target.value))}
                            className="w-20 text-right font-mono text-xs px-1 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          />
                        </td>

                        <td className="p-2 text-center">
                          <input
                            type="number"
                            value={gang.regularHours}
                            onChange={(e) => handleUpdateGang(index, "regularHours", Number(e.target.value))}
                            className="w-12 text-center text-xs px-1 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          />
                        </td>

                        <td className="p-2 text-center">
                          <input
                            type="number"
                            step="0.5"
                            value={gang.otHours}
                            onChange={(e) => handleUpdateGang(index, "otHours", Number(e.target.value))}
                            className="w-12 text-center text-xs px-1 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700 font-mono text-amber-600 dark:text-amber-400 font-bold"
                          />
                        </td>

                        <td className="p-2 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {gang.totalPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>

                        <td className="p-2">
                          <input
                            type="text"
                            value={gang.taskDescription}
                            onChange={(e) => handleUpdateGang(index, "taskDescription", e.target.value)}
                            placeholder="Activity description..."
                            className="w-full text-xs px-2 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          />
                          <select
                            value={gang.paymentStatus}
                            onChange={(e) => handleUpdateGang(index, "paymentStatus", e.target.value)}
                            className="text-[10px] mt-1 px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-800 border-none text-gray-700 dark:text-gray-300"
                          >
                            <option value="PENDING_PAYROLL">Pending Payroll Rollup</option>
                            <option value="PAID_DAILY_CASH">Paid Daily Cash (Model 19)</option>
                            <option value="TELEBIRR_DISBURSED">Telebirr / CBE Birr Disbursed</option>
                            <option value="WEEKLY_ROLLUP">Weekly Settlement</option>
                          </select>
                        </td>

                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveGang(index)}
                            className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: CONTRACT STAFF ROSTER */}
          {activeTab === "contract" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                  Contract Employees Daily Attendance (በውል የተቀጠሩ ሠራተኞች)
                </span>
                <span className="text-[11px] text-gray-500">
                  Site Supervisors, Surveyors & Specialist Technicians
                </span>
              </div>

              <div className="border border-gray-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="p-2.5">Staff Code & Name</th>
                      <th className="p-2.5">Position & Department</th>
                      <th className="p-2.5 text-center">Attendance Status</th>
                      <th className="p-2.5 text-center">Shift</th>
                      <th className="p-2.5 text-center">Hours</th>
                      <th className="p-2.5 text-center">OT Hours</th>
                      <th className="p-2.5">Assigned Zone / Work Station</th>
                      <th className="p-2.5">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {contractRoster.map((c, idx) => (
                      <tr key={c.employeeId || idx} className="hover:bg-gray-50/50 dark:hover:bg-slate-850/50">
                        <td className="p-2.5">
                          <span className="font-bold block text-gray-900 dark:text-white">
                            {c.name}
                          </span>
                          <span className="text-[10px] font-mono text-gray-500">
                            {c.employeeCode}
                          </span>
                        </td>
                        <td className="p-2.5">
                          <span className="block text-gray-800 dark:text-gray-200">
                            {c.position}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            {c.department}
                          </span>
                        </td>
                        <td className="p-2.5 text-center">
                          <select
                            value={c.attendanceStatus}
                            onChange={(e) => {
                              const updated = [...contractRoster];
                              updated[idx].attendanceStatus = e.target.value as any;
                              setContractRoster(updated);
                            }}
                            className={`text-xs px-2 py-1 rounded-lg font-bold border ${
                              c.attendanceStatus === "PRESENT"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                                : c.attendanceStatus === "HALF_DAY"
                                ? "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                                : "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                            }`}
                          >
                            <option value="PRESENT">Present (ሙሉ ቀን)</option>
                            <option value="HALF_DAY">Half Day (ግማሽ ቀን)</option>
                            <option value="SITE_DUTY">Site Duty (የስራ ጉዞ)</option>
                            <option value="ON_LEAVE">On Leave (ፈቃድ)</option>
                            <option value="SICK">Sick (ህመም)</option>
                            <option value="ABSENT">Absent (ቀሪ)</option>
                          </select>
                        </td>
                        <td className="p-2.5 text-center">
                          <select
                            value={c.shiftType}
                            onChange={(e) => {
                              const updated = [...contractRoster];
                              updated[idx].shiftType = e.target.value as any;
                              setContractRoster(updated);
                            }}
                            className="text-[11px] px-1.5 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          >
                            <option value="DAY_SHIFT">Day</option>
                            <option value="NIGHT_SHIFT">Night</option>
                            <option value="OVERTIME">OT Only</option>
                          </select>
                        </td>
                        <td className="p-2.5 text-center">
                          <input
                            type="number"
                            value={c.hoursWorked}
                            onChange={(e) => {
                              const updated = [...contractRoster];
                              updated[idx].hoursWorked = Number(e.target.value);
                              setContractRoster(updated);
                            }}
                            className="w-12 text-center text-xs px-1 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          />
                        </td>
                        <td className="p-2.5 text-center">
                          <input
                            type="number"
                            step="0.5"
                            value={c.otHours}
                            onChange={(e) => {
                              const updated = [...contractRoster];
                              updated[idx].otHours = Number(e.target.value);
                              setContractRoster(updated);
                            }}
                            className="w-12 text-center text-xs px-1 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700 font-mono text-purple-600 dark:text-purple-400 font-bold"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={c.assignedZone || ""}
                            onChange={(e) => {
                              const updated = [...contractRoster];
                              updated[idx].assignedZone = e.target.value;
                              setContractRoster(updated);
                            }}
                            placeholder="Zone / Activity..."
                            className="w-full text-xs px-2 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={c.remarks || ""}
                            onChange={(e) => {
                              const updated = [...contractRoster];
                              updated[idx].remarks = e.target.value;
                              setContractRoster(updated);
                            }}
                            placeholder="Notes..."
                            className="w-full text-xs px-2 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700 text-gray-500"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: PERMANENT STAFF ROSTER */}
          {activeTab === "permanent" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                  Permanent Staff Daily Attendance (ቋሚ ሠራተኞች)
                </span>
                <span className="text-[11px] text-gray-500">
                  Project Managers, Resident Engineers, Chief Surveyors & Admins
                </span>
              </div>

              <div className="border border-gray-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="p-2.5">Employee Name & Code</th>
                      <th className="p-2.5">Designation & Department</th>
                      <th className="p-2.5 text-center">Status</th>
                      <th className="p-2.5 text-center">Hours</th>
                      <th className="p-2.5">Duty Station</th>
                      <th className="p-2.5">Supervised Activities</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {permanentRoster.map((p, idx) => (
                      <tr key={p.employeeId || idx} className="hover:bg-gray-50/50 dark:hover:bg-slate-850/50">
                        <td className="p-2.5">
                          <span className="font-bold block text-gray-900 dark:text-white">
                            {p.name}
                          </span>
                          <span className="text-[10px] font-mono text-gray-500">
                            {p.employeeCode}
                          </span>
                        </td>
                        <td className="p-2.5">
                          <span className="block text-gray-800 dark:text-gray-200">
                            {p.position}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            {p.department}
                          </span>
                        </td>
                        <td className="p-2.5 text-center">
                          <select
                            value={p.attendanceStatus}
                            onChange={(e) => {
                              const updated = [...permanentRoster];
                              updated[idx].attendanceStatus = e.target.value as any;
                              setPermanentRoster(updated);
                            }}
                            className={`text-xs px-2 py-1 rounded-lg font-bold border ${
                              p.attendanceStatus === "PRESENT"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                                : p.attendanceStatus === "HALF_DAY"
                                ? "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                                : "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                            }`}
                          >
                            <option value="PRESENT">Present (ተገኝቷል)</option>
                            <option value="HALF_DAY">Half Day (ግማሽ ቀን)</option>
                            <option value="OFFICIAL_TRAVEL">Official Travel (ተልዕኮ)</option>
                            <option value="ON_LEAVE">On Leave (ፈቃድ)</option>
                            <option value="ABSENT">Absent (ቀሪ)</option>
                          </select>
                        </td>
                        <td className="p-2.5 text-center">
                          <input
                            type="number"
                            value={p.hoursWorked}
                            onChange={(e) => {
                              const updated = [...permanentRoster];
                              updated[idx].hoursWorked = Number(e.target.value);
                              setPermanentRoster(updated);
                            }}
                            className="w-12 text-center text-xs px-1 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={p.dutyStation || ""}
                            onChange={(e) => {
                              const updated = [...permanentRoster];
                              updated[idx].dutyStation = e.target.value;
                              setPermanentRoster(updated);
                            }}
                            placeholder="Site office..."
                            className="w-full text-xs px-2 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={p.supervisedActivities || ""}
                            onChange={(e) => {
                              const updated = [...permanentRoster];
                              updated[idx].supervisedActivities = e.target.value;
                              setPermanentRoster(updated);
                            }}
                            placeholder="Inspection / walk..."
                            className="w-full text-xs px-2 py-1 rounded bg-transparent border border-gray-200 dark:border-slate-700 text-gray-500"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: ACTIVITIES, SAFETY & SIGN-OFFS */}
          {activeTab === "activities" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Major Work Activities Done (የተከናወኑ ዋና ዋና ሥራዎች)
                  </label>
                  <textarea
                    rows={4}
                    value={workActivities}
                    onChange={(e) => setWorkActivities(e.target.value)}
                    placeholder="List key activities executed today..."
                    className="w-full text-xs p-3 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Chainage / Specific Work Locations (የስራው ቼይኔጅ / ሳይት)
                  </label>
                  <input
                    type="text"
                    value={chainageLocation}
                    onChange={(e) => setChainageLocation(e.target.value)}
                    placeholder="e.g. Ch 12+400 to 13+000 / Pier 2"
                    className="w-full text-xs p-3 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white mb-3"
                  />

                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    HSE & Safety Observations (የደህንነትና አደጋ ክትትል)
                  </label>
                  <input
                    type="text"
                    value={safetyIncidents}
                    onChange={(e) => setSafetyIncidents(e.target.value)}
                    className="w-full text-xs p-3 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* SIGN-OFF MATRIX */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                <span className="text-xs font-bold text-gray-900 dark:text-white block mb-3">
                  3-Tier Official Sign-off Matrix (የማረጋገጫና የይሁንታ ፊርማዎች)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      1. Prepared By (Site Timekeeper)
                    </label>
                    <input
                      type="text"
                      value={preparedBy}
                      onChange={(e) => setPreparedBy(e.target.value)}
                      className="w-full text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      2. Verified By (Resident Site Engineer)
                    </label>
                    <input
                      type="text"
                      value={verifiedBy}
                      onChange={(e) => setVerifiedBy(e.target.value)}
                      className="w-full text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                      3. Approved By (Project Manager)
                    </label>
                    <input
                      type="text"
                      value={approvedBy}
                      onChange={(e) => setApprovedBy(e.target.value)}
                      className="w-full text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FOOTER ACTIONS */}
          <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2 text-xs font-bold rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Saving Report...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{initialData ? "Update Daily Manpower" : "Save Daily Manpower Report"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// MODAL 2: PRINTABLE OFFICIAL DMR DOSSIER (OF/TNT/HR/019)
// ==========================================
export function PrintableDailyManpowerModal({
  isOpen,
  onClose,
  report,
  letterheadSettings,
}: {
  isOpen: boolean;
  onClose: () => void;
  report: SerializedDailyManpowerReport | null;
  letterheadSettings?: LetterheadSettings;
}) {
  if (!isOpen || !report) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white text-slate-900 rounded-2xl max-w-5xl w-full shadow-2xl flex flex-col max-h-[95vh] overflow-hidden my-4 print:max-h-none print:shadow-none print:m-0 print:rounded-none">
        {/* NON-PRINTING TOOLBAR */}
        <div className="px-6 py-3 border-b border-gray-200 flex items-center justify-between bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-600">
              OFFICIAL RETURN
            </span>
            <span className="text-xs font-semibold">
              Form OF/TNT/HR/019 • {report.reportNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE DOSSIER SHEET */}
        <div className="flex-1 overflow-y-auto p-8 print:p-6 print:overflow-visible font-sans text-xs bg-white text-black space-y-6">
          {/* ISO LETTERHEAD */}
          <CompanyLetterhead
            referenceNo={report.reportNumber}
            dateStr={new Date(report.reportDate).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
            dateEt={report.reportDateEth}
            settings={{
              companyNameEn: letterheadSettings?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE",
              companyNameAm: letterheadSettings?.companyNameAm || "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ",
              grade: letterheadSettings?.grade || "GRADE 1 GENERAL CONTRACTOR (GC-1)",
              tinNumber: letterheadSettings?.tinNumber || "0001234567",
              vatNumber: letterheadSettings?.vatNumber || "9876543210",
              ...letterheadSettings,
            }}
          >
            <div className="text-center my-3 border-b-2 border-slate-900 pb-2">
              <span className="text-[11px] font-mono tracking-widest text-slate-600 font-bold uppercase block">
                STANDARD CONSTRUCTION HUMAN RESOURCE MANAGEMENT FORM MODEL OF/TNT/HR/019
              </span>
              <h1 className="text-xl font-black uppercase tracking-tight text-slate-900">
                DAILY MANPOWER REPORT & LABOR MUSTER ROLL
              </h1>
              <h2 className="text-sm font-bold text-slate-700">
                የዕለታዊ የሰው ኃይል ሪፖርትና የቀን ሠራተኞች ክፍያ መዝገብ
              </h2>
            </div>

            {/* METADATA BLOCK */}
            <div className="border border-slate-900 rounded-lg p-3 bg-slate-50 mb-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
              <div>
                <span className="font-bold text-slate-600 block">Project Site:</span>
                <span className="font-bold text-slate-900 text-xs">
                  [{report.projectCode}] {report.projectName}
                </span>
                <span className="text-slate-500 block text-[10px]">
                  {report.projectLocation || "Addis Ababa"}
                </span>
              </div>

              <div>
                <span className="font-bold text-slate-600 block">Date of Deployment:</span>
                <span className="font-bold text-slate-900">
                  {new Date(report.reportDate).toLocaleDateString("en-US", { dateStyle: "medium" })}
                </span>
                <span className="text-blue-800 font-bold block text-[10px]">
                  {report.reportDateEth}
                </span>
              </div>

              <div>
                <span className="font-bold text-slate-600 block">Shift & Working Hours:</span>
                <span className="font-bold text-slate-900">
                  {report.shiftType.replace("_", " ")} ({report.workingHours} hrs)
                </span>
                <span className="text-slate-500 block text-[10px]">
                  Hours Lost: {report.hoursLost} hrs
                </span>
              </div>

              <div>
                <span className="font-bold text-slate-600 block">Weather & Environment:</span>
                <span className="font-bold text-slate-900">
                  {report.weatherCondition.replace("_", " ")} • {report.temperatureCelsius}°C
                </span>
                <span className="text-slate-500 block text-[10px]">
                  Site: {report.siteCondition}
                </span>
              </div>
            </div>

            {/* SECTION 1: WORKFORCE EXECUTIVE SUMMARY */}
            <div className="mb-4">
              <div className="bg-slate-900 text-white font-bold px-3 py-1 text-xs uppercase tracking-wide flex justify-between items-center rounded-t">
                <span>SECTION A: WORKFORCE DEPLOYMENT SUMMARY (አጠቃላይ የሰው ኃይል ማጠቃለያ)</span>
                <span className="text-[10px] text-amber-300">TOTAL HEADCOUNT: {report.totalManpower} WORKERS</span>
              </div>
              <div className="grid grid-cols-5 border border-slate-900 border-t-0 divide-x divide-slate-900 text-center text-xs">
                <div className="p-2">
                  <span className="font-bold text-slate-600 block text-[10px]">PERMANENT STAFF</span>
                  <span className="text-base font-black text-slate-900">{report.permanentCount}</span>
                  <span className="text-[10px] text-slate-500 block">Engineers / PM</span>
                </div>
                <div className="p-2">
                  <span className="font-bold text-slate-600 block text-[10px]">CONTRACT STAFF</span>
                  <span className="text-base font-black text-slate-900">{report.contractCount}</span>
                  <span className="text-[10px] text-slate-500 block">Foremen / Techs</span>
                </div>
                <div className="p-2">
                  <span className="font-bold text-slate-600 block text-[10px]">CASUAL SKILLED</span>
                  <span className="text-base font-black text-slate-900">{report.skilledCasualCount}</span>
                  <span className="text-[10px] text-slate-500 block">Masons / Benders</span>
                </div>
                <div className="p-2">
                  <span className="font-bold text-slate-600 block text-[10px]">CASUAL UNSKILLED</span>
                  <span className="text-base font-black text-slate-900">{report.unskilledCasualCount}</span>
                  <span className="text-[10px] text-slate-500 block">Helpers / Flagmen</span>
                </div>
                <div className="p-2 bg-slate-100">
                  <span className="font-bold text-slate-800 block text-[10px]">DAILY LABOR COST</span>
                  <span className="text-base font-black text-emerald-800">
                    {report.totalDailyWages.toLocaleString()} ETB
                  </span>
                  <span className="text-[10px] text-slate-500 block">OT: {report.totalOvertimeHours} hrs</span>
                </div>
              </div>
            </div>

            {/* SECTION 2: DAILY CASUAL LABOR GANG MUSTER ROLL */}
            <div className="mb-4">
              <div className="bg-slate-900 text-white font-bold px-3 py-1 text-xs uppercase tracking-wide rounded-t">
                SECTION B: DAILY CASUAL LABOR MUSTER ROLL & WAGE ACCRUAL (የቀን ሰራተኞች ዝርዝርና የቀን ክፍያ)
              </div>
              <table className="w-full text-left text-[11px] border border-slate-900 border-t-0">
                <thead className="bg-slate-200 text-slate-900 font-bold border-b border-slate-900 text-[10px] uppercase">
                  <tr>
                    <th className="p-1.5 border-r border-slate-400">Trade / Craft Category</th>
                    <th className="p-1.5 border-r border-slate-400">Gang Leader</th>
                    <th className="p-1.5 text-center border-r border-slate-400">Workers</th>
                    <th className="p-1.5 text-right border-r border-slate-400">Daily Rate (ETB)</th>
                    <th className="p-1.5 text-center border-r border-slate-400">Reg (h)</th>
                    <th className="p-1.5 text-center border-r border-slate-400">OT (h)</th>
                    <th className="p-1.5 text-right border-r border-slate-400">Total Pay (ETB)</th>
                    <th className="p-1.5">Assigned Task / Execution Zone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {report.dailyLaborRoster.map((gang, index) => (
                    <tr key={gang.id || index} className={index % 2 === 1 ? "bg-slate-50" : ""}>
                      <td className="p-1.5 font-bold border-r border-slate-300">
                        {gang.trade}
                        {gang.tradeAmharic && (
                          <span className="text-[10px] font-normal text-slate-500 block">
                            {gang.tradeAmharic}
                          </span>
                        )}
                      </td>
                      <td className="p-1.5 border-r border-slate-300">{gang.gangLeader}</td>
                      <td className="p-1.5 text-center font-bold border-r border-slate-300">
                        {gang.workerCount}
                      </td>
                      <td className="p-1.5 text-right font-mono border-r border-slate-300">
                        {gang.dailyRate.toLocaleString()}
                      </td>
                      <td className="p-1.5 text-center border-r border-slate-300">
                        {gang.regularHours}
                      </td>
                      <td className="p-1.5 text-center font-mono font-bold border-r border-slate-300">
                        {gang.otHours}
                      </td>
                      <td className="p-1.5 text-right font-mono font-bold border-r border-slate-300">
                        {gang.totalPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-1.5 text-slate-700">{gang.taskDescription}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-900 text-slate-900">
                  <tr>
                    <td colSpan={2} className="p-1.5 text-right uppercase border-r border-slate-400">
                      Sub-total Casual Labor:
                    </td>
                    <td className="p-1.5 text-center border-r border-slate-400 font-black">
                      {report.dailyCasualCount}
                    </td>
                    <td colSpan={3} className="p-1.5 text-right border-r border-slate-400">
                      Total Casual Wages:
                    </td>
                    <td className="p-1.5 text-right font-mono font-black text-emerald-900 border-r border-slate-400">
                      {report.totalDailyWages.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="p-1.5 text-[10px] text-slate-600">
                      Cumulative OT: {report.totalOvertimeHours} hours
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* SECTION 3: KEY TECHNICAL & SUPERVISORY ATTENDANCE */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <div className="bg-slate-900 text-white font-bold px-2 py-0.5 text-[10px] uppercase rounded-t">
                  PERMANENT STAFF ATTENDANCE ({report.permanentCount} PRESENT)
                </div>
                <table className="w-full text-left text-[10px] border border-slate-900 border-t-0">
                  <thead className="bg-slate-100 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-1">Name</th>
                      <th className="p-1">Position</th>
                      <th className="p-1 text-center">Status</th>
                      <th className="p-1">Duty Station</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {report.permanentRoster.map((p, i) => (
                      <tr key={i}>
                        <td className="p-1 font-bold">{p.name}</td>
                        <td className="p-1 text-slate-600">{p.position}</td>
                        <td className="p-1 text-center font-bold text-emerald-800">{p.attendanceStatus}</td>
                        <td className="p-1 text-slate-500">{p.dutyStation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <div className="bg-slate-900 text-white font-bold px-2 py-0.5 text-[10px] uppercase rounded-t">
                  CONTRACT STAFF ATTENDANCE ({report.contractCount} PRESENT)
                </div>
                <table className="w-full text-left text-[10px] border border-slate-900 border-t-0">
                  <thead className="bg-slate-100 font-bold border-b border-slate-300">
                    <tr>
                      <th className="p-1">Name</th>
                      <th className="p-1">Position</th>
                      <th className="p-1 text-center">Status</th>
                      <th className="p-1">Zone / Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {report.contractRoster.map((c, i) => (
                      <tr key={i}>
                        <td className="p-1 font-bold">{c.name}</td>
                        <td className="p-1 text-slate-600">{c.position}</td>
                        <td className="p-1 text-center font-bold text-emerald-800">{c.attendanceStatus}</td>
                        <td className="p-1 text-slate-500">{c.assignedZone || c.remarks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SECTION 4: WORK ACTIVITIES & HSE NOTES */}
            <div className="border border-slate-900 rounded p-3 bg-slate-50 mb-6 text-[11px] space-y-2">
              <div>
                <span className="font-bold text-slate-800 block text-[10px] uppercase">
                  Major Site Activities Accomplished (የተከናወኑ ዋና ዋና ሥራዎች):
                </span>
                <p className="whitespace-pre-line text-slate-900 pl-2 border-l-2 border-slate-400">
                  {report.workActivities || "Standard civil and structural works executed as scheduled."}
                </p>
              </div>
              <div className="flex justify-between items-center text-[10px] pt-1 border-t border-slate-300">
                <span>
                  <strong>Chainage:</strong> {report.chainageLocation || "General Project Boundary"}
                </span>
                <span>
                  <strong>HSE Safety:</strong> {report.safetyIncidents}
                </span>
              </div>
            </div>

            {/* 3-TIER OFFICIAL SIGN-OFF MATRIX */}
            <div className="pt-4 border-t-2 border-slate-900">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block text-center mb-6">
                CERTIFICATION & STATUTORY LABOR SIGN-OFF MATRIX
              </span>
              <div className="grid grid-cols-3 gap-6 text-center text-xs">
                <div className="space-y-1">
                  <div className="h-10 border-b border-dashed border-slate-400" />
                  <span className="font-bold text-slate-900 block">{report.preparedBy}</span>
                  <span className="text-[10px] text-slate-600 block">{report.preparedByTitle}</span>
                  <span className="text-[9px] text-slate-500 block">Prepared By (የአዘጋጀው ፊርማ)</span>
                </div>

                <div className="space-y-1">
                  <div className="h-10 border-b border-dashed border-slate-400" />
                  <span className="font-bold text-slate-900 block">{report.verifiedBy || "Tariku Moges"}</span>
                  <span className="text-[10px] text-slate-600 block">{report.verifiedByTitle}</span>
                  <span className="text-[9px] text-slate-500 block">Verified By (የመረመረው ፊርማ)</span>
                </div>

                <div className="space-y-1">
                  <div className="h-10 border-b border-dashed border-slate-400" />
                  <span className="font-bold text-slate-900 block">{report.approvedBy || "Abebe Kebede"}</span>
                  <span className="text-[10px] text-slate-600 block">{report.approvedByTitle}</span>
                  <span className="text-[9px] text-slate-500 block">Approved By (ያፀደቀው ፊርማ)</span>
                </div>
              </div>

              {/* CONTRACTOR SEAL PLACEHOLDER */}
              <div className="mt-6 flex justify-center">
                <div className="border border-slate-400 rounded-full w-24 h-24 flex flex-col items-center justify-center text-[8px] text-slate-400 uppercase font-mono tracking-tighter">
                  <span>★ OFFICIAL SEAL ★</span>
                  <span className="font-bold">MAIN CONTRACTOR</span>
                  <span>PROJECT OFFICE</span>
                </div>
              </div>
            </div>
          </CompanyLetterhead>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// MODAL 3: PRINTABLE OFFICIAL CASUAL PAYROLL DOSSIER (FORM CLP-01)
// ==========================================
export function PrintableCasualPayrollModal({
  isOpen,
  onClose,
  rollup,
  letterheadSettings,
  paymentMethod = "DIRECT_CASH",
  voucherRef,
}: {
  isOpen: boolean;
  onClose: () => void;
  rollup: CasualPayrollRollupSummary | null;
  letterheadSettings?: LetterheadSettings;
  paymentMethod?: string;
  voucherRef?: string;
}) {
  if (!isOpen || !rollup) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white text-slate-900 rounded-2xl max-w-5xl w-full shadow-2xl flex flex-col max-h-[95vh] overflow-hidden my-4 print:max-h-none print:shadow-none print:m-0 print:rounded-none">
        {/* NON-PRINTING TOOLBAR */}
        <div className="px-6 py-3 border-b border-gray-200 flex items-center justify-between bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-600">
              FORM CLP-01 RETURN
            </span>
            <span className="text-xs font-semibold">
              Casual Labor Payroll • {rollup.projectCode} • {rollup.startDateEth} to {rollup.endDateEth}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE DOSSIER SHEET */}
        <div className="flex-1 overflow-y-auto p-8 print:p-6 print:overflow-visible font-sans text-xs bg-white text-black space-y-6">
          <CompanyLetterhead
            referenceNo={voucherRef || `OF/TNT/HR-CLP/${rollup.projectCode}/${rollup.endDate.replace(/-/g, "")}`}
            dateStr={new Date().toLocaleDateString("en-US", { dateStyle: "medium" })}
            dateEt={rollup.endDateEth}
            settings={{
              companyNameEn: letterheadSettings?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE",
              companyNameAm: letterheadSettings?.companyNameAm || "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ",
              grade: letterheadSettings?.grade || "GRADE 1 GENERAL CONTRACTOR (GC-1)",
              tinNumber: letterheadSettings?.tinNumber || "0001234567",
              vatNumber: letterheadSettings?.vatNumber || "9876543210",
              ...letterheadSettings,
            }}
          >
            <div className="text-center my-3 border-b-2 border-slate-900 pb-2">
              <span className="text-[11px] font-mono tracking-widest text-slate-600 font-bold uppercase block">
                STANDARD CONSTRUCTION CASUAL LABOR FORM MODEL CLP-01
              </span>
              <h1 className="text-xl font-black uppercase tracking-tight text-slate-900">
                CASUAL LABOR MUSTER ROLL & WAGE DISBURSEMENT SHEET
              </h1>
              <h2 className="text-sm font-bold text-slate-700">
                የቀን ሠራተኞች የክፍያ ማጠቃለያና መክፈያ ሰነድ
              </h2>
            </div>

            {/* METADATA BLOCK */}
            <div className="border border-slate-900 rounded-lg p-3 bg-slate-50 mb-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
              <div>
                <span className="font-bold text-slate-600 block">Project Site:</span>
                <span className="font-bold text-slate-900 text-xs">
                  [{rollup.projectCode}] {rollup.projectName}
                </span>
              </div>

              <div>
                <span className="font-bold text-slate-600 block">Payroll Period:</span>
                <span className="font-bold text-slate-900">
                  {rollup.startDate} to {rollup.endDate}
                </span>
                <span className="text-blue-800 font-bold block text-[10px]">
                  {rollup.startDateEth} - {rollup.endDateEth}
                </span>
              </div>

              <div>
                <span className="font-bold text-slate-600 block">Disbursement Mode:</span>
                <span className="font-bold text-slate-900">
                  {paymentMethod.replace("_", " ")}
                </span>
                <span className="text-slate-500 block text-[10px]">
                  Voucher: {voucherRef || "CLP-AUTO"}
                </span>
              </div>

              <div>
                <span className="font-bold text-slate-600 block">Audit & Scope:</span>
                <span className="font-bold text-slate-900">
                  {rollup.totalReports} Daily Reports • {rollup.totalGangs} Gangs
                </span>
                <span className="text-slate-500 block text-[10px]">
                  Total Worker-Days: {rollup.totalWorkerDays}
                </span>
              </div>
            </div>

            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-4 border border-slate-900 mb-4 divide-x divide-slate-900 text-center text-xs">
              <div className="p-2">
                <span className="font-bold text-slate-600 block text-[10px]">TOTAL WORKER-DAYS</span>
                <span className="text-base font-black text-slate-900">{rollup.totalWorkerDays}</span>
                <span className="text-[10px] text-slate-500 block">Cumulative man-days</span>
              </div>
              <div className="p-2">
                <span className="font-bold text-slate-600 block text-[10px]">REGULAR LABOR WAGES</span>
                <span className="text-base font-black text-slate-900">{rollup.totalRegularWages.toLocaleString()} ETB</span>
                <span className="text-[10px] text-slate-500 block">Standard 8h daily rate</span>
              </div>
              <div className="p-2">
                <span className="font-bold text-slate-600 block text-[10px]">STATUTORY OVERTIME PAY</span>
                <span className="text-base font-black text-amber-800">{rollup.totalOvertimePay.toLocaleString()} ETB</span>
                <span className="text-[10px] text-slate-500 block">1.5x Day / 2.0x Rest day</span>
              </div>
              <div className="p-2 bg-slate-100">
                <span className="font-bold text-slate-800 block text-[10px]">GROSS PAYROLL PAYABLE</span>
                <span className="text-base font-black text-emerald-800">{rollup.grossPayable.toLocaleString()} ETB</span>
                <span className="text-[10px] text-slate-500 block">Net disbursement sum</span>
              </div>
            </div>

            {/* GANG MUSTER ROLL DISBURSEMENT TABLE */}
            <div className="mb-6">
              <table className="w-full text-left text-[11px] border border-slate-900">
                <thead className="bg-slate-200 text-slate-900 font-bold border-b border-slate-900 text-[10px] uppercase">
                  <tr>
                    <th className="p-1.5 border-r border-slate-400 w-8 text-center">No</th>
                    <th className="p-1.5 border-r border-slate-400">Trade & Craft Category</th>
                    <th className="p-1.5 border-r border-slate-400">Gang Leader</th>
                    <th className="p-1.5 text-center border-r border-slate-400">Tier</th>
                    <th className="p-1.5 text-center border-r border-slate-400">Days</th>
                    <th className="p-1.5 text-center border-r border-slate-400">Worker-Days</th>
                    <th className="p-1.5 text-right border-r border-slate-400">Rate (ETB)</th>
                    <th className="p-1.5 text-right border-r border-slate-400">Regular Pay</th>
                    <th className="p-1.5 text-right border-r border-slate-400">OT Pay</th>
                    <th className="p-1.5 text-right border-r border-slate-400">Gross (ETB)</th>
                    <th className="p-1.5 text-center w-28">Receiver Signature / Thumbprint</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {rollup.gangs.map((gang, idx) => (
                    <tr key={gang.gangKey} className={idx % 2 === 1 ? "bg-slate-50" : ""}>
                      <td className="p-1.5 text-center font-mono border-r border-slate-300">{idx + 1}</td>
                      <td className="p-1.5 font-bold border-r border-slate-300">
                        {gang.trade}
                        {gang.tradeAmharic && (
                          <span className="text-[10px] font-normal text-slate-500 block">
                            {gang.tradeAmharic}
                          </span>
                        )}
                      </td>
                      <td className="p-1.5 border-r border-slate-300">{gang.gangLeader}</td>
                      <td className="p-1.5 text-center text-[9px] font-bold border-r border-slate-300">
                        {gang.skillLevel.replace("_", " ")}
                      </td>
                      <td className="p-1.5 text-center font-mono border-r border-slate-300">{gang.daysWorked}</td>
                      <td className="p-1.5 text-center font-mono font-bold border-r border-slate-300">{gang.workerDays}</td>
                      <td className="p-1.5 text-right font-mono border-r border-slate-300">{gang.dailyRate.toLocaleString()}</td>
                      <td className="p-1.5 text-right font-mono border-r border-slate-300">{gang.totalRegularPay.toLocaleString()}</td>
                      <td className="p-1.5 text-right font-mono border-r border-slate-300">{gang.totalOtPay.toLocaleString()}</td>
                      <td className="p-1.5 text-right font-mono font-black text-slate-900 border-r border-slate-300">
                        {gang.grossPay.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-1.5 text-center">
                        <div className="h-7 border border-dashed border-slate-300 rounded flex items-center justify-center text-[9px] text-slate-400">
                          {paymentMethod === "TELEBIRR" ? "Telebirr Verified" : "Sign / Thumbprint"}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-900 text-slate-900">
                  <tr>
                    <td colSpan={5} className="p-1.5 text-right uppercase border-r border-slate-400">
                      Total Casual Payroll Payout:
                    </td>
                    <td className="p-1.5 text-center font-black border-r border-slate-400">
                      {rollup.totalWorkerDays}
                    </td>
                    <td className="p-1.5 border-r border-slate-400" />
                    <td className="p-1.5 text-right font-mono border-r border-slate-400">
                      {rollup.totalRegularWages.toLocaleString()}
                    </td>
                    <td className="p-1.5 text-right font-mono border-r border-slate-400">
                      {rollup.totalOvertimePay.toLocaleString()}
                    </td>
                    <td className="p-1.5 text-right font-mono font-black text-emerald-900 border-r border-slate-400">
                      {rollup.grossPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="p-1.5 text-[9px] text-center text-slate-600">
                      {rollup.gangs.length} Gangs
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* LEGAL & STATUTORY TAX NOTE */}
            <div className="p-2.5 rounded border border-slate-300 bg-slate-50 text-[10px] text-slate-600 space-y-1 mb-6">
              <p>
                <strong>Statutory Compliance Note:</strong> Casual labor payments calculated under Labour Proclamation No. 1156/2019 Article 68 overtime compensation principles. Tax withholding adheres to MoREV Schedule 'A' daily casual worker guidelines.
              </p>
            </div>

            {/* 3-TIER OFFICIAL SIGN-OFF MATRIX */}
            <div className="pt-4 border-t-2 border-slate-900">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block text-center mb-6">
                DISBURSEMENT APPROVAL &amp; STATUTORY CASHIER SIGN-OFF MATRIX
              </span>
              <div className="grid grid-cols-3 gap-6 text-center text-xs">
                <div className="space-y-1">
                  <div className="h-10 border-b border-dashed border-slate-400" />
                  <span className="font-bold text-slate-900 block">Site Timekeeper / Paymaster</span>
                  <span className="text-[10px] text-slate-600 block">Prepared &amp; Disbursed By</span>
                  <span className="text-[9px] text-slate-500 block">(የአዘጋጀውና ከፋዩ ፊርማ)</span>
                </div>

                <div className="space-y-1">
                  <div className="h-10 border-b border-dashed border-slate-400" />
                  <span className="font-bold text-slate-900 block">Resident Site Engineer</span>
                  <span className="text-[10px] text-slate-600 block">Verified &amp; Measured By</span>
                  <span className="text-[9px] text-slate-500 block">(የመረመረው መሃንዲስ ፊርማ)</span>
                </div>

                <div className="space-y-1">
                  <div className="h-10 border-b border-dashed border-slate-400" />
                  <span className="font-bold text-slate-900 block">Project Manager / Finance Director</span>
                  <span className="text-[10px] text-slate-600 block">Approved for Settlement</span>
                  <span className="text-[9px] text-slate-500 block">(ያፀደቀው ስራ አስኪያጅ ፊርማ)</span>
                </div>
              </div>

              {/* CONTRACTOR SEAL PLACEHOLDER */}
              <div className="mt-6 flex justify-center">
                <div className="border border-slate-400 rounded-full w-24 h-24 flex flex-col items-center justify-center text-[8px] text-slate-400 uppercase font-mono tracking-tighter">
                  <span>★ OFFICIAL SEAL ★</span>
                  <span className="font-bold">MAIN CONTRACTOR</span>
                  <span>FINANCE &amp; PAYROLL</span>
                </div>
              </div>
            </div>
          </CompanyLetterhead>
        </div>
      </div>
    </div>
  );
}


// ==========================================
// MODAL 4: PRINTABLE ENTERPRISE MANPOWER RETURN (OF/TNT/HR/020)
// ==========================================
export interface EnterpriseBreakdownItem {
  projectId: string;
  projectCode: string;
  projectName: string;
  projectLocation: string | null;
  reportsCount: number;
  totalManpower: number;
  permanentCount: number;
  contractCount: number;
  casualCount: number;
  skilledCount: number;
  unskilledCount: number;
  totalWages: number;
  overtimeHours: number;
  avgDailyForce: number;
  sharePct: number;
}

export function PrintableEnterpriseManpowerModal({
  isOpen,
  onClose,
  breakdown,
  periodKpis,
  effectiveDateLabel,
  letterheadSettings,
}: {
  isOpen: boolean;
  onClose: () => void;
  breakdown: EnterpriseBreakdownItem[];
  periodKpis: {
    totalHeadcount: number;
    permanentCount: number;
    contractCount: number;
    dailyCasualCount: number;
    skilledCasualCount: number;
    unskilledCasualCount: number;
    totalDailyWages: number;
    totalOvertimeHours: number;
    totalReports: number;
    avgDailyForce: number;
  };
  effectiveDateLabel: string;
  letterheadSettings?: LetterheadSettings;
}) {
  if (!isOpen) return null;

  const today = new Date();
  const ethiopianDateStr = formatEthiopianDate(today, "bilingual");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white text-slate-900 rounded-2xl max-w-6xl w-full shadow-2xl flex flex-col max-h-[95vh] overflow-hidden my-4 print:max-h-none print:shadow-none print:m-0 print:rounded-none">
        {/* NON-PRINTING TOOLBAR */}
        <div className="px-6 py-3 border-b border-gray-200 flex items-center justify-between bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-600">
              OFFICIAL RETURN
            </span>
            <span className="text-xs font-semibold">
              Form Model OF/TNT/HR/020 • Enterprise Consolidated Manpower Return
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* PRINTABLE OFFICIAL SHEET */}
        <div className="p-8 overflow-y-auto flex-1 font-sans text-xs bg-white text-slate-900 print:p-0 print:overflow-visible">
          <CompanyLetterhead
            referenceNo={`OF/TNT/HR/020/${new Date().toISOString().split("T")[0].replace(/-/g, "")}`}
            dateStr={new Date().toLocaleDateString('en-US', { dateStyle: 'medium' })}
            dateEt={ethiopianDateStr}
            settings={{
              companyNameEn: letterheadSettings?.companyNameEn || 'GENERAL CONTRACTOR & ENGINEERING ENTERPRISE',
              companyNameAm: letterheadSettings?.companyNameAm || 'ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ',
              grade: letterheadSettings?.grade || 'GRADE 1 GENERAL CONTRACTOR (GC-1)',
              tinNumber: letterheadSettings?.tinNumber || '0001234567',
              vatNumber: letterheadSettings?.vatNumber || '9876543210',
              phone: letterheadSettings?.phone || '+251 11 000 0000',
              email: letterheadSettings?.email || 'info@generalcontractor.et',
              address: letterheadSettings?.address || 'Addis Ababa, Ethiopia',
              poBox: letterheadSettings?.poBox || '1000',
              logoUrl: letterheadSettings?.logoUrl,
            }}
          >
            {/* DOCUMENT TITLE & ISO TRACKING BOX */}
            <div className="border border-slate-900 rounded-lg p-3 my-4 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-600 font-bold block">
                  ISO 9001:2015 QUALITY MANAGEMENT • FORM MODEL OF/TNT/HR/020
                </span>
                <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight uppercase">
                  ENTERPRISE CONSOLIDATED DAILY MANPOWER RETURN
                </h1>
                <span className="text-xs font-bold text-slate-700 block">
                  የጠቅላላ ፕሮጀክቶች የሰው ኃይል ማጠቃለያና የቀን ሠራተኞች ወጪ መዝገብ
                </span>
              </div>

              <div className="border border-slate-400 rounded p-2 text-[10px] font-mono text-right bg-white shrink-0 space-y-0.5">
                <div><strong>Doc No:</strong> OF/TNT/HR/020</div>
                <div><strong>Issue No:</strong> 01 • <strong>Rev:</strong> 00</div>
                <div><strong>Date:</strong> {ethiopianDateStr}</div>
              </div>
            </div>

            {/* METADATA BLOCK */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded border border-slate-300 bg-slate-50/50 mb-4 text-[11px]">
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold">Reporting Window:</span>
                <strong className="text-slate-900 font-mono">{effectiveDateLabel}</strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold">Active Sites Reporting:</span>
                <strong className="text-slate-900">{breakdown.length} Construction Sites</strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold">Total Logged Dossiers:</span>
                <strong className="text-slate-900">{periodKpis.totalReports} Daily Reports</strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold">Executive Authority:</span>
                <strong className="text-slate-900">Head Office HR &amp; Operations</strong>
              </div>
            </div>

            {/* 4-KPI EXECUTIVE SNAPSHOT CARDS */}
            <div className="grid grid-cols-4 gap-2 mb-4 text-center">
              <div className="p-2 border border-slate-300 rounded bg-slate-50">
                <span className="text-[9px] uppercase font-bold text-slate-500 block">Consolidated Force</span>
                <span className="text-base font-black font-mono text-slate-900">{periodKpis.totalHeadcount}</span>
                <span className="text-[9px] text-slate-500 block mt-0.5">Total Worker Count</span>
              </div>
              <div className="p-2 border border-slate-300 rounded bg-slate-50">
                <span className="text-[9px] uppercase font-bold text-slate-500 block">Daily Average Force</span>
                <span className="text-base font-black font-mono text-blue-900">~{periodKpis.avgDailyForce}</span>
                <span className="text-[9px] text-slate-500 block mt-0.5">Workers / Site Day</span>
              </div>
              <div className="p-2 border border-slate-300 rounded bg-slate-50">
                <span className="text-[9px] uppercase font-bold text-slate-500 block">Casual Laborers</span>
                <span className="text-base font-black font-mono text-amber-900">{periodKpis.dailyCasualCount}</span>
                <span className="text-[9px] text-slate-500 block mt-0.5">{periodKpis.skilledCasualCount} Skilled • {periodKpis.unskilledCasualCount} Helpers</span>
              </div>
              <div className="p-2 border border-slate-300 rounded bg-slate-50">
                <span className="text-[9px] uppercase font-bold text-slate-500 block">Total Period Wages</span>
                <span className="text-base font-black font-mono text-emerald-900">{periodKpis.totalDailyWages.toLocaleString()} ETB</span>
                <span className="text-[9px] text-slate-500 block mt-0.5">incl. {periodKpis.totalOvertimeHours}h Overtime</span>
              </div>
            </div>

            {/* PROJECT-WISE BREAKDOWN TABLE */}
            <div className="mb-4">
              <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                PROJECT-WISE MANPOWER BREAKDOWN &amp; WAGE DISTRIBUTION MATRIX
              </span>
              <table className="w-full text-left text-[10px] border border-slate-400">
                <thead className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400 text-[9px] uppercase">
                  <tr>
                    <th className="p-1.5 border-r border-slate-300">No.</th>
                    <th className="p-1.5 border-r border-slate-300">Project Code &amp; Site Name</th>
                    <th className="p-1.5 border-r border-slate-300">Location</th>
                    <th className="p-1.5 text-center border-r border-slate-300">Reports</th>
                    <th className="p-1.5 text-center border-r border-slate-300">Total Manpower</th>
                    <th className="p-1.5 text-center border-r border-slate-300">Daily Avg</th>
                    <th className="p-1.5 text-center border-r border-slate-300">Permanent</th>
                    <th className="p-1.5 text-center border-r border-slate-300">Contract</th>
                    <th className="p-1.5 text-center border-r border-slate-300">Casual Labor</th>
                    <th className="p-1.5 text-center border-r border-slate-300">Overtime</th>
                    <th className="p-1.5 text-right border-r border-slate-300">Total Wages (ETB)</th>
                    <th className="p-1.5 text-center">Share %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {breakdown.map((item, idx) => (
                    <tr key={item.projectId} className="hover:bg-slate-50">
                      <td className="p-1.5 text-center font-mono border-r border-slate-300">{idx + 1}</td>
                      <td className="p-1.5 font-bold border-r border-slate-300">
                        <span className="font-mono text-blue-900 block">[{item.projectCode}]</span>
                        <span className="text-slate-900">{item.projectName}</span>
                      </td>
                      <td className="p-1.5 border-r border-slate-300 text-slate-600">{item.projectLocation || "Addis Ababa"}</td>
                      <td className="p-1.5 text-center font-mono border-r border-slate-300">{item.reportsCount}</td>
                      <td className="p-1.5 text-center font-mono font-black text-slate-900 border-r border-slate-300">{item.totalManpower}</td>
                      <td className="p-1.5 text-center font-mono font-bold text-blue-900 border-r border-slate-300">~{item.avgDailyForce}</td>
                      <td className="p-1.5 text-center font-mono border-r border-slate-300">{item.permanentCount}</td>
                      <td className="p-1.5 text-center font-mono border-r border-slate-300">{item.contractCount}</td>
                      <td className="p-1.5 text-center font-mono border-r border-slate-300">
                        <span className="font-bold">{item.casualCount}</span>
                        <span className="text-[8px] text-slate-500 block">({item.skilledCount} Sk / {item.unskilledCount} Unsk)</span>
                      </td>
                      <td className="p-1.5 text-center font-mono text-rose-900 border-r border-slate-300">{item.overtimeHours}h</td>
                      <td className="p-1.5 text-right font-mono font-bold text-emerald-900 border-r border-slate-300">
                        {item.totalWages.toLocaleString()}
                      </td>
                      <td className="p-1.5 text-center font-mono font-bold">{item.sharePct}%</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-200 font-bold border-t-2 border-slate-900 text-slate-900 text-[10px]">
                  <tr>
                    <td colSpan={3} className="p-1.5 uppercase text-right border-r border-slate-400">
                      Enterprise Totals ({breakdown.length} Sites):
                    </td>
                    <td className="p-1.5 text-center font-mono font-black border-r border-slate-400">
                      {periodKpis.totalReports}
                    </td>
                    <td className="p-1.5 text-center font-mono font-black border-r border-slate-400">
                      {periodKpis.totalHeadcount}
                    </td>
                    <td className="p-1.5 text-center font-mono font-black text-blue-900 border-r border-slate-400">
                      ~{periodKpis.avgDailyForce}
                    </td>
                    <td className="p-1.5 text-center font-mono border-r border-slate-400">{periodKpis.permanentCount}</td>
                    <td className="p-1.5 text-center font-mono border-r border-slate-400">{periodKpis.contractCount}</td>
                    <td className="p-1.5 text-center font-mono border-r border-slate-400">{periodKpis.dailyCasualCount}</td>
                    <td className="p-1.5 text-center font-mono text-rose-900 border-r border-slate-400">{periodKpis.totalOvertimeHours}h</td>
                    <td className="p-1.5 text-right font-mono font-black text-emerald-900 border-r border-slate-400">
                      {periodKpis.totalDailyWages.toLocaleString()} ETB
                    </td>
                    <td className="p-1.5 text-center font-mono font-black">100%</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* LEGAL & STATUTORY NOTE */}
            <div className="p-2.5 rounded border border-slate-300 bg-slate-50 text-[9px] text-slate-600 space-y-1 mb-6">
              <p>
                <strong>Statutory Compliance &amp; Engineering Governance:</strong> Consolidated under FIDIC Red Book Clause 6.10 (Records of Labour), Ethiopian Labour Proclamation No. 1156/2019, and Ministry of Urban &amp; Infrastructure (MoUI) Directive No. 433/2021.
              </p>
            </div>

            {/* 4-TIER EXECUTIVE SIGN-OFF MATRIX */}
            <div className="pt-4 border-t-2 border-slate-900">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block text-center mb-6">
                EXECUTIVE MANAGEMENT ENDORSEMENT &amp; STATUTORY SIGN-OFF MATRIX
              </span>
              <div className="grid grid-cols-4 gap-4 text-center text-xs">
                <div className="space-y-1">
                  <div className="h-10 border-b border-dashed border-slate-400" />
                  <span className="font-bold text-slate-900 block text-[11px]">Senior HR / Timekeeping Officer</span>
                  <span className="text-[9px] text-slate-600 block">Compiled By (ያዘጋጀው)</span>
                </div>

                <div className="space-y-1">
                  <div className="h-10 border-b border-dashed border-slate-400" />
                  <span className="font-bold text-slate-900 block text-[11px]">HR &amp; Administration Director</span>
                  <span className="text-[9px] text-slate-600 block">Reviewed By (የመረመረው)</span>
                </div>

                <div className="space-y-1">
                  <div className="h-10 border-b border-dashed border-slate-400" />
                  <span className="font-bold text-slate-900 block text-[11px]">Operations &amp; Engineering Director</span>
                  <span className="text-[9px] text-slate-600 block">Verified By (ያረጋገጠው)</span>
                </div>

                <div className="space-y-1">
                  <div className="h-10 border-b border-dashed border-slate-400" />
                  <span className="font-bold text-slate-900 block text-[11px]">General Manager / CEO</span>
                  <span className="text-[9px] text-slate-600 block">Approved By (ያፀደቀው)</span>
                </div>
              </div>

              {/* CONTRACTOR SEAL PLACEHOLDER */}
              <div className="mt-6 flex justify-center">
                <div className="border border-slate-400 rounded-full w-24 h-24 flex flex-col items-center justify-center text-[8px] text-slate-400 uppercase font-mono tracking-tighter">
                  <span>★ OFFICIAL SEAL ★</span>
                  <span className="font-bold">MAIN CONTRACTOR</span>
                  <span>CORPORATE OPERATIONS</span>
                </div>
              </div>
            </div>
          </CompanyLetterhead>
        </div>
      </div>
    </div>
  );
}
