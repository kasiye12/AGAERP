"use client";

import React, { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  UserPlus,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Printer,
  Edit,
  Search,
  MapPin,
  Building2,
  Briefcase,
  HardHat,
  Check,
  X,
  FileSpreadsheet,
  Power,
} from "lucide-react";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { LetterheadSettings } from "@/components/common/CompanyLetterhead";
import { ProjectOption } from "../DailyManpowerModals";
import { ImportDailyWorkersExcelModal } from "./ImportDailyWorkersExcelModal";
import {
  SerializedDailyWorker,
  SerializedDailyWorkerAttendance,
  DAILY_WORKER_TRADES,
  DAILY_WORKER_DEPARTMENTS,
} from "../workerTypes";
import {
  registerDailyWorker,
  updateDailyWorker,
  toggleDailyWorkerStatus,
  recordDailyWorkerAttendance,
  bulkMarkDailyAttendance,
  approveDailyAttendance,
  markDailyAttendancePaid,
} from "../workerActions";

interface DailyWorkersPanelProps {
  workers: SerializedDailyWorker[];
  attendances: SerializedDailyWorkerAttendance[];
  projects: ProjectOption[];
  locations?: string[];
  letterheadSettings?: LetterheadSettings;
}

type WorkerSubTab = "registry" | "attendance" | "reports";
type ReportMode = "daily" | "monthly" | "project";

function fmt(n: number) {
  return (Number(n) || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function DailyWorkersPanel({
  workers,
  attendances,
  projects,
  locations = [],
  letterheadSettings,
}: DailyWorkersPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [subTab, setSubTab] = useState<WorkerSubTab>("attendance");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Shared filters across Registry, Attendance, and Reports
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState<string>("ALL");
  const [locationFilter, setLocationFilter] = useState<string>("ALL");
  const [departmentFilter, setDepartmentFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ACTIVE");

  // Attendance date & report period controls
  const todayStr = new Date().toISOString().split("T")[0];
  const currentMonthStr = todayStr.slice(0, 7); // YYYY-MM
  const [workDate, setWorkDate] = useState<string>(todayStr);
  const [reportMode, setReportMode] = useState<ReportMode>("daily");
  const [reportDate, setReportDate] = useState<string>(todayStr);
  const [reportMonth, setReportMonth] = useState<string>(currentMonthStr);

  // Inline attendance drafts (OT hours & custom remarks per worker before saving)
  const [otDraftByWorker, setOtDraftByWorker] = useState<Record<string, string>>({});

  // Register / Edit Worker Modal State
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState<SerializedDailyWorker | null>(null);
  const [wCode, setWCode] = useState("");
  const [wFullName, setWFullName] = useState("");
  const [wFullNameAm, setWFullNameAm] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wNationalId, setWNationalId] = useState("");
  const [wTrade, setWTrade] = useState(DAILY_WORKER_TRADES[0]);
  const [wSkill, setWSkill] = useState("UNSKILLED");
  const [wDepartment, setWDepartment] = useState("Site Operations");
  const [wLocation, setWLocation] = useState(locations[0] || "Addis Ababa Head Office");
  const [wProjectId, setWProjectId] = useState<string>("");
  const [wDailyRate, setWDailyRate] = useState("350");
  const [wOtRate, setWOtRate] = useState("65");
  const [wHireDate, setWHireDate] = useState(todayStr);
  const [wNotes, setWNotes] = useState("");

  const availableLocations = useMemo(() => {
    const s = new Set<string>(["Addis Ababa Head Office", ...locations]);
    projects.forEach((p) => p.location && s.add(p.location));
    workers.forEach((w) => w.location && s.add(w.location));
    attendances.forEach((a) => a.location && s.add(a.location));
    return Array.from(s).sort();
  }, [locations, projects, workers, attendances]);

  const availableDepartments = useMemo(() => {
    const s = new Set<string>(DAILY_WORKER_DEPARTMENTS);
    workers.forEach((w) => w.department && s.add(w.department));
    attendances.forEach((a) => a.department && s.add(a.department));
    return Array.from(s).sort();
  }, [workers, attendances]);

  // Filtered registered workers
  const filteredWorkers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workers.filter((w) => {
      if (statusFilter !== "ALL" && w.status !== statusFilter) return false;
      if (projectFilter === "UNASSIGNED" && w.projectId !== null) return false;
      if (projectFilter !== "ALL" && projectFilter !== "UNASSIGNED" && w.projectId !== projectFilter) {
        return false;
      }
      if (locationFilter !== "ALL" && w.location !== locationFilter) return false;
      if (departmentFilter !== "ALL" && w.department !== departmentFilter) return false;
      if (!q) return true;
      return (
        w.workerCode.toLowerCase().includes(q) ||
        w.fullName.toLowerCase().includes(q) ||
        (w.fullNameAmharic || "").toLowerCase().includes(q) ||
        w.trade.toLowerCase().includes(q) ||
        (w.phone || "").toLowerCase().includes(q)
      );
    });
  }, [workers, statusFilter, projectFilter, locationFilter, departmentFilter, searchQuery]);

  // Attendance lookup for selected `workDate`
  const attendanceByWorkerOnDate = useMemo(() => {
    const map: Record<string, SerializedDailyWorkerAttendance> = {};
    for (const a of attendances) {
      if (a.workDateKey === workDate) {
        map[a.workerId] = a;
      }
    }
    return map;
  }, [attendances, workDate]);

  // Report filtered attendances
  const reportAttendances = useMemo(() => {
    return attendances.filter((a) => {
      if (projectFilter === "UNASSIGNED" && a.projectId !== null) return false;
      if (projectFilter !== "ALL" && projectFilter !== "UNASSIGNED" && a.projectId !== projectFilter) {
        return false;
      }
      if (locationFilter !== "ALL" && a.location !== locationFilter) return false;
      if (departmentFilter !== "ALL" && a.department !== departmentFilter) return false;
      if (reportMode === "daily") {
        return a.workDateKey === reportDate;
      }
      // monthly & project reports use YYYY-MM prefix
      return a.workDateKey.startsWith(reportMonth);
    });
  }, [attendances, projectFilter, locationFilter, departmentFilter, reportMode, reportDate, reportMonth]);

  // Aggregated Monthly / Project Summary Rows
  const workerMonthlyRollup = useMemo(() => {
    const byWorker: Record<
      string,
      {
        workerId: string;
        workerCode: string;
        workerName: string;
        trade: string;
        department: string;
        location: string;
        projectName: string;
        daysApproved: number;
        presentDays: number;
        halfDays: number;
        otHours: number;
        totalWage: number;
        pendingWage: number;
        approvedWage: number;
        paidWage: number;
      }
    > = {};

    for (const a of reportAttendances) {
      if (!byWorker[a.workerId]) {
        byWorker[a.workerId] = {
          workerId: a.workerId,
          workerCode: a.workerCode,
          workerName: a.workerName,
          trade: a.trade,
          department: a.department,
          location: a.location,
          projectName: a.projectName || "General / Overhead",
          daysApproved: 0,
          presentDays: 0,
          halfDays: 0,
          otHours: 0,
          totalWage: 0,
          pendingWage: 0,
          approvedWage: 0,
          paidWage: 0,
        };
      }
      const r = byWorker[a.workerId];
      r.daysApproved += a.approvedDays;
      if (a.attendanceStatus === "PRESENT") r.presentDays += 1;
      if (a.attendanceStatus === "HALF_DAY") r.halfDays += 1;
      r.otHours += a.otHours;
      r.totalWage += a.calculatedWage;
      if (a.approvalStatus === "PENDING") r.pendingWage += a.calculatedWage;
      else if (a.approvalStatus === "APPROVED") r.approvedWage += a.calculatedWage;
      else if (a.approvalStatus === "PAID") r.paidWage += a.calculatedWage;
    }

    return Object.values(byWorker).sort((a, b) => a.workerCode.localeCompare(b.workerCode));
  }, [reportAttendances]);

  const projectSummaryRollup = useMemo(() => {
    const byProj: Record<
      string,
      {
        key: string;
        projectName: string;
        location: string;
        department: string;
        workerIds: Set<string>;
        totalDays: number;
        totalOtHours: number;
        totalWage: number;
        approvedOrPaidWage: number;
      }
    > = {};

    for (const a of reportAttendances) {
      const pName = a.projectName || "Unassigned / Head Office Overhead";
      const key = `${a.projectId || "NONE"}::${a.location}::${a.department}`;
      if (!byProj[key]) {
        byProj[key] = {
          key,
          projectName: pName,
          location: a.location,
          department: a.department,
          workerIds: new Set<string>(),
          totalDays: 0,
          totalOtHours: 0,
          totalWage: 0,
          approvedOrPaidWage: 0,
        };
      }
      byProj[key].workerIds.add(a.workerId);
      byProj[key].totalDays += a.approvedDays;
      byProj[key].totalOtHours += a.otHours;
      byProj[key].totalWage += a.calculatedWage;
      if (a.approvalStatus === "APPROVED" || a.approvalStatus === "PAID") {
        byProj[key].approvedOrPaidWage += a.calculatedWage;
      }
    }

    return Object.values(byProj).sort((a, b) => b.totalWage - a.totalWage);
  }, [reportAttendances]);

  const reportKpis = useMemo(() => {
    const uniqueWorkers = new Set<string>();
    let totalDays = 0;
    let totalOtHours = 0;
    let totalWage = 0;
    let pendingWage = 0;
    let approvedWage = 0;
    let paidWage = 0;
    for (const a of reportAttendances) {
      if (a.approvedDays > 0) uniqueWorkers.add(a.workerId);
      totalDays += a.approvedDays;
      totalOtHours += a.otHours;
      totalWage += a.calculatedWage;
      if (a.approvalStatus === "PENDING") pendingWage += a.calculatedWage;
      else if (a.approvalStatus === "APPROVED") approvedWage += a.calculatedWage;
      else if (a.approvalStatus === "PAID") paidWage += a.calculatedWage;
    }
    return {
      workerCount: uniqueWorkers.size,
      totalDays,
      totalOtHours,
      totalWage,
      pendingWage,
      approvedWage,
      paidWage,
    };
  }, [reportAttendances]);

  const openNewWorkerModal = () => {
    setEditingWorker(null);
    setWCode("");
    setWFullName("");
    setWFullNameAm("");
    setWPhone("");
    setWNationalId("");
    setWTrade(DAILY_WORKER_TRADES[0]);
    setWSkill("UNSKILLED");
    setWDepartment(departmentFilter !== "ALL" ? departmentFilter : "Site Operations");
    setWLocation(locationFilter !== "ALL" ? locationFilter : availableLocations[0] || "Addis Ababa Head Office");
    setWProjectId(projectFilter !== "ALL" && projectFilter !== "UNASSIGNED" ? projectFilter : "");
    setWDailyRate("350");
    setWOtRate("65");
    setWHireDate(todayStr);
    setWNotes("");
    setIsWorkerModalOpen(true);
  };

  const openEditWorkerModal = (w: SerializedDailyWorker) => {
    setEditingWorker(w);
    setWCode(w.workerCode);
    setWFullName(w.fullName);
    setWFullNameAm(w.fullNameAmharic || "");
    setWPhone(w.phone || "");
    setWNationalId(w.nationalId || "");
    setWTrade(w.trade);
    setWSkill(w.skillLevel);
    setWDepartment(w.department);
    setWLocation(w.location);
    setWProjectId(w.projectId || "");
    setWDailyRate(String(w.dailyWageRate));
    setWOtRate(String(w.overtimeHourlyRate));
    setWHireDate(w.hireDate.split("T")[0]);
    setWNotes(w.notes || "");
    setIsWorkerModalOpen(true);
  };

  const handleSaveWorker = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const payload = {
        workerCode: wCode || undefined,
        fullName: wFullName,
        fullNameAmharic: wFullNameAm || null,
        phone: wPhone || null,
        nationalId: wNationalId || null,
        trade: wTrade,
        skillLevel: wSkill,
        department: wDepartment,
        location: wLocation,
        projectId: wProjectId || null,
        dailyWageRate: parseFloat(wDailyRate) || 0,
        overtimeHourlyRate: parseFloat(wOtRate) || 0,
        hireDate: wHireDate,
        notes: wNotes || null,
      };
      const res = editingWorker
        ? await updateDailyWorker(editingWorker.id, payload)
        : await registerDailyWorker(payload);
      if (res.success) {
        const createdCode =
          "workerCode" in res && res.workerCode ? ` (${res.workerCode})` : "";
        setFeedback({
          type: "ok",
          text: editingWorker
            ? `Updated worker ${wFullName}.`
            : `Registered daily worker ${wFullName}${createdCode}.`,
        });
        setIsWorkerModalOpen(false);
        router.refresh();
      } else {
        setFeedback({ type: "err", text: res.error || "Operation failed." });
      }
    });
  };

  const handleMarkAttendance = (
    w: SerializedDailyWorker,
    status: "PRESENT" | "HALF_DAY" | "ABSENT"
  ) => {
    setFeedback(null);
    const existing = attendanceByWorkerOnDate[w.id];
    const otVal = parseFloat(
      otDraftByWorker[w.id] !== undefined
        ? otDraftByWorker[w.id]
        : String(existing?.otHours ?? 0)
    ) || 0;

    startTransition(async () => {
      const res = await recordDailyWorkerAttendance({
        workerId: w.id,
        workDate,
        attendanceStatus: status,
        otHours: status === "ABSENT" ? 0 : otVal,
        projectId: w.projectId,
        location: w.location,
        department: w.department,
      });
      if (res.success) {
        setFeedback({
          type: "ok",
          text: `${w.fullName} marked ${status.replace("_", " ")} (${workDate}) • Wage: ${fmt(res.calculatedWage || 0)} ETB`,
        });
        router.refresh();
      } else {
        setFeedback({ type: "err", text: res.error || "Failed to record attendance." });
      }
    });
  };

  const handleBulkPresent = () => {
    const activeIds = filteredWorkers.filter((w) => w.status === "ACTIVE").map((w) => w.id);
    if (!activeIds.length) {
      setFeedback({ type: "err", text: "No active filtered workers to mark present." });
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const res = await bulkMarkDailyAttendance({
        workerIds: activeIds,
        workDate,
        attendanceStatus: "PRESENT",
      });
      if (res.success) {
        setFeedback({ type: "ok", text: `Marked ${res.count} workers PRESENT for ${workDate}.` });
        router.refresh();
      } else {
        setFeedback({ type: "err", text: res.error || "Bulk attendance failed." });
      }
    });
  };

  const handleApprovePendingOnDate = () => {
    const ids = filteredWorkers
      .map((w) => attendanceByWorkerOnDate[w.id])
      .filter((a): a is SerializedDailyWorkerAttendance => Boolean(a && a.approvalStatus === "PENDING"))
      .map((a) => a.id);
    if (!ids.length) {
      setFeedback({ type: "err", text: "No PENDING attendance rows on this date to approve." });
      return;
    }
    startTransition(async () => {
      const res = await approveDailyAttendance(ids);
      if (res.success) {
        setFeedback({ type: "ok", text: `Approved ${res.count} attendance record(s).` });
        router.refresh();
      } else {
        setFeedback({ type: "err", text: res.error || "Approval failed." });
      }
    });
  };

  const handlePayApprovedOnDate = () => {
    const ids = filteredWorkers
      .map((w) => attendanceByWorkerOnDate[w.id])
      .filter((a): a is SerializedDailyWorkerAttendance => Boolean(a && a.approvalStatus === "APPROVED"))
      .map((a) => a.id);
    if (!ids.length) {
      setFeedback({ type: "err", text: "No APPROVED attendance rows on this date to mark paid." });
      return;
    }
    startTransition(async () => {
      const res = await markDailyAttendancePaid(ids);
      if (res.success) {
        setFeedback({ type: "ok", text: `Marked ${res.count} approved wage record(s) as PAID.` });
        router.refresh();
      } else {
        setFeedback({ type: "err", text: res.error || "Payment update failed." });
      }
    });
  };

  const handleExportReportCsv = () => {
    const headers =
      reportMode === "daily"
        ? ["Code", "Worker Name", "Trade", "Project", "Location", "Department", "Date", "Status", "Approved Days", "OT Hours", "Daily Rate", "Wage (ETB)", "Approval"]
        : reportMode === "monthly"
        ? ["Code", "Worker Name", "Trade", "Project", "Location", "Department", "Approved Days", "OT Hours", "Total Wage (ETB)", "Pending (ETB)", "Approved (ETB)", "Paid (ETB)"]
        : ["Project", "Location", "Department", "Workers Count", "Total Approved Days", "OT Hours", "Total Wage (ETB)", "Approved/Paid Wage (ETB)"];

    const rows =
      reportMode === "daily"
        ? reportAttendances.map((a) => [
            a.workerCode,
            `"${a.workerName}"`,
            `"${a.trade}"`,
            `"${a.projectName || "Overhead"}"`,
            `"${a.location}"`,
            `"${a.department}"`,
            a.workDateKey,
            a.attendanceStatus,
            a.approvedDays.toFixed(2),
            a.otHours.toFixed(2),
            a.dailyRateApplied.toFixed(2),
            a.calculatedWage.toFixed(2),
            a.approvalStatus,
          ])
        : reportMode === "monthly"
        ? workerMonthlyRollup.map((r) => [
            r.workerCode,
            `"${r.workerName}"`,
            `"${r.trade}"`,
            `"${r.projectName}"`,
            `"${r.location}"`,
            `"${r.department}"`,
            r.daysApproved.toFixed(2),
            r.otHours.toFixed(2),
            r.totalWage.toFixed(2),
            r.pendingWage.toFixed(2),
            r.approvedWage.toFixed(2),
            r.paidWage.toFixed(2),
          ])
        : projectSummaryRollup.map((p) => [
            `"${p.projectName}"`,
            `"${p.location}"`,
            `"${p.department}"`,
            String(p.workerIds.size),
            p.totalDays.toFixed(2),
            p.totalOtHours.toFixed(2),
            p.totalWage.toFixed(2),
            p.approvedOrPaidWage.toFixed(2),
          ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Daily_Manpower_${reportMode}_${reportMode === "daily" ? reportDate : reportMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header & Action Bar */}
      <div className="print:hidden bg-white dark:bg-slate-900 rounded-2xl p-5 border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              Individual Daily Manpower Registry
            </span>
            <span className="text-xs text-gray-500">
              {workers.filter((w) => w.status === "ACTIVE").length} Active Registered Daily Workers
            </span>
          </div>
          <h2 className="text-lg font-black text-gray-900 dark:text-white">
            Registered Daily Workers, Attendance &amp; Wage Calculation
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Maintain individual daily worker profiles, track attendance by project/location/department/workday, calculate wages from approved days, and export daily/monthly/project reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ImportDailyWorkersExcelModal />
          <button
            type="button"
            onClick={openNewWorkerModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Register Daily Worker
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`print:hidden p-3 rounded-xl border text-xs font-medium flex items-center justify-between ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
              : "bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter Bar (Location, Department, Optional Project, Search) */}
      <div className="print:hidden bg-white dark:bg-slate-900 rounded-2xl p-4 border border-gray-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
            Location Filter
          </label>
          <SearchableSelect
            size="sm"
            clearable={false}
            value={locationFilter}
            onChange={(v) => setLocationFilter(v || "ALL")}
            options={[
              { value: "ALL", label: "All Locations" },
              ...availableLocations.map((loc) => ({ value: loc, label: loc })),
            ]}
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
            Department Filter
          </label>
          <SearchableSelect
            size="sm"
            clearable={false}
            value={departmentFilter}
            onChange={(v) => setDepartmentFilter(v || "ALL")}
            options={[
              { value: "ALL", label: "All Departments" },
              ...availableDepartments.map((d) => ({ value: d, label: d })),
            ]}
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
            Project (Optional)
          </label>
          <SearchableSelect
            size="sm"
            clearable={false}
            value={projectFilter}
            onChange={(v) => setProjectFilter(v || "ALL")}
            options={[
              { value: "ALL", label: "All Projects & Overhead" },
              { value: "UNASSIGNED", label: "No Project (Head Office / Yard)" },
              ...projects.map((p) => ({ value: p.id, label: `${p.code} — ${p.name}` })),
            ]}
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
            Worker Status
          </label>
          <SearchableSelect
            size="sm"
            clearable={false}
            value={statusFilter}
            onChange={(v) => setStatusFilter(v || "ACTIVE")}
            options={[
              { value: "ACTIVE", label: "Active Workers Only" },
              { value: "ALL", label: "All Statuses" },
              { value: "INACTIVE", label: "Inactive" },
              { value: "TERMINATED", label: "Terminated" },
            ]}
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
            Search Worker / Trade
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Code, name, trade..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="print:hidden flex flex-wrap items-center gap-2 border-b border-gray-200 dark:border-slate-800 pb-2">
        {[
          { id: "attendance", label: "Daily Attendance & Wage Sheet", icon: Calendar },
          { id: "registry", label: `Registered Workers (${filteredWorkers.length})`, icon: Users },
          { id: "reports", label: "Daily, Monthly & Project Reports", icon: FileSpreadsheet },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as WorkerSubTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                active
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: DAILY ATTENDANCE & WAGE SHEET */}
      {subTab === "attendance" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-gray-500 mb-0.5">
                  Workday Date
                </label>
                <input
                  type="date"
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                  className="px-3 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>
              <div className="text-xs text-gray-500 pt-4">
                Showing <strong>{filteredWorkers.length}</strong> registered workers for{" "}
                <strong className="font-mono">{workDate}</strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={handleBulkPresent}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Mark All Present (1.0d)
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleApprovePendingOnDate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                Approve Logged Days
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handlePayApprovedOnDate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer disabled:opacity-50"
              >
                <DollarSign className="w-3.5 h-3.5" />
                Mark Approved Paid
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/70 text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Worker</th>
                  <th className="py-3 px-3">Trade &amp; Placement</th>
                  <th className="py-3 px-3 text-right">Daily / OT Rate</th>
                  <th className="py-3 px-3 text-center">OT Hours</th>
                  <th className="py-3 px-3 text-center">Mark Attendance ({workDate})</th>
                  <th className="py-3 px-3 text-right">Approved Days</th>
                  <th className="py-3 px-3 text-right">Calculated Wage</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredWorkers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-gray-400 italic">
                      No registered daily workers match your filters. Click &ldquo;Register Daily Worker&rdquo; to add one.
                    </td>
                  </tr>
                ) : (
                  filteredWorkers.map((w) => {
                    const att = attendanceByWorkerOnDate[w.id];
                    const otValue =
                      otDraftByWorker[w.id] !== undefined
                        ? otDraftByWorker[w.id]
                        : String(att?.otHours ?? 0);
                    return (
                      <tr key={w.id} className="hover:bg-gray-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900 dark:text-white">{w.fullName}</div>
                          <div className="text-[10px] font-mono text-gray-500">
                            {w.workerCode} {w.phone ? `• ${w.phone}` : ""}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-gray-800 dark:text-gray-200">{w.trade}</div>
                          <div className="text-[10px] text-gray-500">
                            {w.location} • {w.department}
                            {w.projectName ? ` • ${w.projectName}` : ""}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono">
                          <div>{fmt(w.dailyWageRate)} ETB/d</div>
                          <div className="text-[10px] text-gray-400">OT: {fmt(w.overtimeHourlyRate)}/hr</div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <input
                            type="number"
                            min="0"
                            max="16"
                            step="0.5"
                            disabled={att?.approvalStatus === "PAID"}
                            value={otValue}
                            onChange={(e) =>
                              setOtDraftByWorker((prev) => ({ ...prev, [w.id]: e.target.value }))
                            }
                            className="w-16 px-2 py-1 text-center font-mono border border-gray-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                          />
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center justify-center gap-1">
                            {(["PRESENT", "HALF_DAY", "ABSENT"] as const).map((st) => {
                              const selected = att?.attendanceStatus === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={isPending || att?.approvalStatus === "PAID"}
                                  onClick={() => handleMarkAttendance(w, st)}
                                  className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer transition ${
                                    selected
                                      ? st === "PRESENT"
                                        ? "bg-emerald-600 border-emerald-600 text-white"
                                        : st === "HALF_DAY"
                                        ? "bg-amber-500 border-amber-500 text-white"
                                        : "bg-rose-600 border-rose-600 text-white"
                                      : "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100"
                                  } disabled:opacity-50`}
                                >
                                  {st === "PRESENT" ? "Present" : st === "HALF_DAY" ? "Half (0.5)" : "Absent"}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold">
                          {att ? `${att.approvedDays.toFixed(2)} d` : "—"}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600">
                          {att ? `${fmt(att.calculatedWage)} ETB` : "0.00 ETB"}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {att ? (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                att.approvalStatus === "PAID"
                                  ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                                  : att.approvalStatus === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              }`}
                            >
                              {att.approvalStatus}
                            </span>
                          ) : (
                            <span className="text-[10px] text-gray-400">Not Logged</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: REGISTERED DAILY WORKERS DIRECTORY */}
      {subTab === "registry" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/70 text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Code &amp; Worker Name</th>
                  <th className="py-3 px-3">Trade &amp; Skill</th>
                  <th className="py-3 px-3">Location / Dept / Project</th>
                  <th className="py-3 px-3 text-right">Daily Rate</th>
                  <th className="py-3 px-3 text-right">OT Rate/hr</th>
                  <th className="py-3 px-3 text-right">Days Worked</th>
                  <th className="py-3 px-3 text-right">Earned Wage</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredWorkers.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-gray-400 italic">
                      No daily workers found matching current filters.
                    </td>
                  </tr>
                ) : (
                  filteredWorkers.map((w) => (
                    <tr key={w.id} className="hover:bg-gray-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">
                          {w.fullName}{" "}
                          {w.fullNameAmharic && (
                            <span className="text-gray-400 font-normal">({w.fullNameAmharic})</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-gray-500">
                          {w.workerCode} {w.phone ? `• ${w.phone}` : ""}{" "}
                          {w.nationalId ? `• ID: ${w.nationalId}` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-gray-800 dark:text-gray-200">{w.trade}</div>
                        <div className="text-[10px] text-gray-500">{w.skillLevel}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-gray-800 dark:text-gray-200">{w.location}</div>
                        <div className="text-[10px] text-gray-500">
                          {w.department}
                          {w.projectName ? ` • ${w.projectName}` : " • Unassigned"}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold">
                        {fmt(w.dailyWageRate)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-gray-500">
                        {fmt(w.overtimeHourlyRate)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        {(w.totalDaysWorked || 0).toFixed(1)} d
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600">
                        {fmt(w.totalEarnedWage || 0)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            w.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-300"
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditWorkerModal(w)}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                            title="Edit Daily Worker"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              startTransition(async () => {
                                await toggleDailyWorkerStatus(
                                  w.id,
                                  w.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"
                                );
                                router.refresh();
                              })
                            }
                            className="p-1.5 rounded-lg text-gray-500 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"
                            title={w.status === "ACTIVE" ? "Deactivate Worker" : "Reactivate Worker"}
                          >
                            <Power className="w-3.5 h-3.5" />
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

      {/* SUB-TAB 3: DAILY, MONTHLY & PROJECT-BASED REPORTS */}
      {subTab === "reports" && (
        <div className="space-y-4">
          <div className="print:hidden bg-white dark:bg-slate-900 rounded-2xl p-4 border border-gray-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "daily", label: "Daily Report" },
                  { id: "monthly", label: "Monthly Worker Report" },
                  { id: "project", label: "Project-Based Report" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setReportMode(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    reportMode === m.id
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300"
                  }`}
                >
                  {m.label}
                </button>
              ))}

              {reportMode === "daily" ? (
                <input
                  type="date"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              ) : (
                <input
                  type="month"
                  value={reportMonth}
                  onChange={(e) => setReportMonth(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportReportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Report
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-5 space-y-4">
            {letterheadSettings && (
              <div className="hidden print:flex items-center justify-between border-b-2 border-slate-800 pb-3 mb-3">
                <div>
                  <div className="text-base font-black uppercase text-slate-900">
                    {letterheadSettings.companyNameEn || "TNT Construction & Trading"}
                  </div>
                  {letterheadSettings.companyNameAm && (
                    <div className="text-xs font-bold text-slate-700">
                      {letterheadSettings.companyNameAm}
                    </div>
                  )}
                </div>
                <div className="text-right text-[10px] font-mono text-slate-600">
                  {letterheadSettings.tinNumber && <div>TIN: {letterheadSettings.tinNumber}</div>}
                  {letterheadSettings.phone && <div>Tel: {letterheadSettings.phone}</div>}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-black text-gray-900 dark:text-white uppercase">
                  {reportMode === "daily"
                    ? `Daily Manpower Attendance & Wage Report (${reportDate})`
                    : reportMode === "monthly"
                    ? `Monthly Daily-Manpower Wage Summary (${reportMonth})`
                    : `Project & Location Manpower Utilization Report (${reportMonth})`}
                </h3>
                <p className="text-[11px] text-gray-500">
                  Location: {locationFilter === "ALL" ? "All Locations" : locationFilter} • Department:{" "}
                  {departmentFilter === "ALL" ? "All Departments" : departmentFilter} • Project:{" "}
                  {projectFilter === "ALL"
                    ? "All Projects"
                    : projectFilter === "UNASSIGNED"
                    ? "Unassigned"
                    : projects.find((p) => p.id === projectFilter)?.name || projectFilter}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-mono">
                <span>
                  Workers: <strong>{reportKpis.workerCount}</strong>
                </span>
                <span>
                  Approved Days: <strong>{reportKpis.totalDays.toFixed(2)}</strong>
                </span>
                <span>
                  OT Hrs: <strong>{reportKpis.totalOtHours.toFixed(1)}</strong>
                </span>
                <span className="text-emerald-600">
                  Total Wage: <strong>{fmt(reportKpis.totalWage)} ETB</strong>
                </span>
              </div>
            </div>

            {reportMode === "daily" && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50 dark:bg-slate-800/70 text-[10px] font-bold uppercase text-gray-500">
                    <tr>
                      <th className="py-2.5 px-3">Code &amp; Worker</th>
                      <th className="py-2.5 px-3">Trade</th>
                      <th className="py-2.5 px-3">Location / Dept / Project</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 text-right">Approved Days</th>
                      <th className="py-2.5 px-3 text-right">OT Hrs</th>
                      <th className="py-2.5 px-3 text-right">Wage (ETB)</th>
                      <th className="py-2.5 px-3 text-center">Approval</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {reportAttendances.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-gray-400 italic">
                          No attendance logs recorded for {reportDate}.
                        </td>
                      </tr>
                    ) : (
                      reportAttendances.map((a) => (
                        <tr key={a.id}>
                          <td className="py-2 px-3 font-semibold">
                            {a.workerCode} — {a.workerName}
                          </td>
                          <td className="py-2 px-3">{a.trade}</td>
                          <td className="py-2 px-3 text-gray-600 dark:text-gray-300">
                            {a.location} • {a.department}
                            {a.projectName ? ` • ${a.projectName}` : ""}
                          </td>
                          <td className="py-2 px-3 text-center font-bold">{a.attendanceStatus}</td>
                          <td className="py-2 px-3 text-right font-mono">{a.approvedDays.toFixed(2)}</td>
                          <td className="py-2 px-3 text-right font-mono">{a.otHours.toFixed(1)}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold">
                            {fmt(a.calculatedWage)}
                          </td>
                          <td className="py-2 px-3 text-center">{a.approvalStatus}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {reportMode === "monthly" && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50 dark:bg-slate-800/70 text-[10px] font-bold uppercase text-gray-500">
                    <tr>
                      <th className="py-2.5 px-3">Worker</th>
                      <th className="py-2.5 px-3">Trade</th>
                      <th className="py-2.5 px-3">Location / Dept / Project</th>
                      <th className="py-2.5 px-3 text-right">Approved Days</th>
                      <th className="py-2.5 px-3 text-right">OT Hrs</th>
                      <th className="py-2.5 px-3 text-right">Pending</th>
                      <th className="py-2.5 px-3 text-right">Approved</th>
                      <th className="py-2.5 px-3 text-right">Paid</th>
                      <th className="py-2.5 px-3 text-right font-bold">Total Wage (ETB)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {workerMonthlyRollup.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-gray-400 italic">
                          No daily manpower attendance logs found for {reportMonth}.
                        </td>
                      </tr>
                    ) : (
                      workerMonthlyRollup.map((r) => (
                        <tr key={r.workerId}>
                          <td className="py-2 px-3 font-semibold">
                            {r.workerCode} — {r.workerName}
                          </td>
                          <td className="py-2 px-3">{r.trade}</td>
                          <td className="py-2 px-3 text-gray-600 dark:text-gray-300">
                            {r.location} • {r.department} • {r.projectName}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">{r.daysApproved.toFixed(2)}</td>
                          <td className="py-2 px-3 text-right font-mono">{r.otHours.toFixed(1)}</td>
                          <td className="py-2 px-3 text-right font-mono text-amber-600">
                            {fmt(r.pendingWage)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-emerald-600">
                            {fmt(r.approvedWage)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-indigo-600">
                            {fmt(r.paidWage)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold">{fmt(r.totalWage)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {reportMode === "project" && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50 dark:bg-slate-800/70 text-[10px] font-bold uppercase text-gray-500">
                    <tr>
                      <th className="py-2.5 px-3">Project</th>
                      <th className="py-2.5 px-3">Location</th>
                      <th className="py-2.5 px-3">Department</th>
                      <th className="py-2.5 px-3 text-right">Unique Workers</th>
                      <th className="py-2.5 px-3 text-right">Approved Days</th>
                      <th className="py-2.5 px-3 text-right">OT Hrs</th>
                      <th className="py-2.5 px-3 text-right">Approved / Paid (ETB)</th>
                      <th className="py-2.5 px-3 text-right font-bold">Total Wage (ETB)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {projectSummaryRollup.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-gray-400 italic">
                          No project manpower data found for {reportMonth}.
                        </td>
                      </tr>
                    ) : (
                      projectSummaryRollup.map((p) => (
                        <tr key={p.key}>
                          <td className="py-2 px-3 font-bold">{p.projectName}</td>
                          <td className="py-2 px-3">{p.location}</td>
                          <td className="py-2 px-3">{p.department}</td>
                          <td className="py-2 px-3 text-right font-mono">{p.workerIds.size}</td>
                          <td className="py-2 px-3 text-right font-mono">{p.totalDays.toFixed(2)}</td>
                          <td className="py-2 px-3 text-right font-mono">{p.totalOtHours.toFixed(1)}</td>
                          <td className="py-2 px-3 text-right font-mono text-emerald-600">
                            {fmt(p.approvedOrPaidWage)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold">{fmt(p.totalWage)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {letterheadSettings && (
              <div className="hidden print:flex items-center justify-between pt-4 border-t border-slate-300 text-[10px] text-slate-500">
                <span>{letterheadSettings.companyNameEn} • Daily Manpower Report</span>
                <span>Printed: {todayStr}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* REGISTER / EDIT DAILY WORKER MODAL */}
      {isWorkerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 border border-gray-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                {editingWorker ? `Edit Daily Worker: ${editingWorker.workerCode}` : "Register Individual Daily Worker"}
              </h3>
              <button
                type="button"
                onClick={() => setIsWorkerModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWorker} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={wFullName}
                    onChange={(e) => setWFullName(e.target.value)}
                    placeholder="e.g. Bekele Tadesse"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Amharic Name (Optional)</label>
                  <input
                    type="text"
                    value={wFullNameAm}
                    onChange={(e) => setWFullNameAm(e.target.value)}
                    placeholder="በቀለ ታደሰ"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Worker Code</label>
                  <input
                    type="text"
                    value={wCode}
                    disabled={Boolean(editingWorker)}
                    onChange={(e) => setWCode(e.target.value)}
                    placeholder="Auto (DW-0001)"
                    className="w-full px-3 py-2 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={wPhone}
                    onChange={(e) => setWPhone(e.target.value)}
                    placeholder="0911-..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">National / Kebele ID</label>
                  <input
                    type="text"
                    value={wNationalId}
                    onChange={(e) => setWNationalId(e.target.value)}
                    placeholder="ID number"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Trade / Role *</label>
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    allowCustom
                    value={wTrade}
                    onChange={(v) => setWTrade(v || DAILY_WORKER_TRADES[0])}
                    options={DAILY_WORKER_TRADES.map((t) => ({ value: t, label: t }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Skill Level</label>
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    value={wSkill}
                    onChange={(v) => setWSkill(v || "UNSKILLED")}
                    options={[
                      { value: "UNSKILLED", label: "Unskilled Daily Laborer" },
                      { value: "SEMI_SKILLED", label: "Semi-Skilled Helper" },
                      { value: "SKILLED", label: "Skilled Artisan / Mason" },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Location *</label>
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    allowCustom
                    value={wLocation}
                    onChange={(v) => setWLocation(v || "Addis Ababa Head Office")}
                    options={availableLocations.map((l) => ({ value: l, label: l }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Department *</label>
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    allowCustom
                    value={wDepartment}
                    onChange={(v) => setWDepartment(v || "Site Operations")}
                    options={availableDepartments.map((d) => ({ value: d, label: d }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Project (Optional)</label>
                  <SearchableSelect
                    size="sm"
                    clearable={false}
                    value={wProjectId}
                    onChange={(v) => setWProjectId(v || "")}
                    options={[
                      { value: "", label: "No Project / Head Office" },
                      ...projects.map((p) => ({ value: p.id, label: `${p.code} — ${p.name}` })),
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Daily Wage Rate (ETB) *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={wDailyRate}
                    onChange={(e) => setWDailyRate(e.target.value)}
                    className="w-full px-3 py-2 font-mono font-bold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">OT Hourly Rate (ETB)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={wOtRate}
                    onChange={(e) => setWOtRate(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Hire Date</label>
                  <input
                    type="date"
                    value={wHireDate}
                    onChange={(e) => setWHireDate(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Notes</label>
                <input
                  type="text"
                  value={wNotes}
                  onChange={(e) => setWNotes(e.target.value)}
                  placeholder="Optional contract / site notes"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsWorkerModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50"
                >
                  {isPending ? "Saving..." : editingWorker ? "Save Changes" : "Register Worker"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
