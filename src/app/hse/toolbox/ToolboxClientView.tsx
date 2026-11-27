"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  HardHat,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
  Printer,
  ShieldCheck,
  FileText,
  FileSpreadsheet,
  Users,
  Activity,
  MapPin,
  Search,
  Filter,
  Download,
  Plus,
  RefreshCw,
  AlertOctagon,
  Eye,
  SlidersHorizontal,
  ChevronRight,
  TrendingUp,
  Flame,
  Zap,
  Hammer,
  Truck,
  ThumbsUp,
  XCircle,
  Edit,
  Trash2,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  TOPIC_CATEGORIES,
  NewToolboxTalkModal,
  NewHazardObservationModal,
  NewPpeAuditModal,
  OfficialToolboxPrintModal,
  EditToolboxTalkModal,
  DeleteToolboxTalkButton,
  DeleteHazardCardButton,
} from "./ToolboxModals";
import { updateHazardCardStatus } from "./actions";

export function ToolboxClientView({
  initialToolboxTalks,
  initialHazardCards,
  initialPpeAudits,
  projects,
}: {
  initialToolboxTalks: any[];
  initialHazardCards: any[];
  initialPpeAudits: any[];
  projects: any[];
}) {
  const [activeTab, setActiveTab] = useState<"tbts" | "hocs" | "ppe" | "matrix">("tbts");

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProjectFilter, setSelectedProjectFilter] = useState("ALL");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("ALL");
  const [selectedHocTypeFilter, setSelectedHocTypeFilter] = useState("ALL");
  const [selectedHocSeverityFilter, setSelectedHocSeverityFilter] = useState("ALL");

  // Modals
  const [showTbtModal, setShowTbtModal] = useState(false);
  const [showHocModal, setShowHocModal] = useState(false);
  const [showPpeModal, setShowPpeModal] = useState(false);
  const [selectedPrintTbt, setSelectedPrintTbt] = useState<any | null>(null);
  const [editingTbt, setEditingTbt] = useState<any | null>(null);

  // Status mutation loading
  const [updatingHocId, setUpdatingHocId] = useState<string | null>(null);

  // KPI calculations
  const totalTbtCount = initialToolboxTalks.length;
  const totalWorkersBriefed = useMemo(() => {
    return initialToolboxTalks.reduce((acc, t) => acc + (t.attendeesCount || 0), 0);
  }, [initialToolboxTalks]);

  const activeStopWorkCards = useMemo(() => {
    return initialHazardCards.filter(
      (c) => c.stopWorkIssued && c.status !== "VERIFIED_CLOSED"
    );
  }, [initialHazardCards]);

  const openHocCount = useMemo(() => {
    return initialHazardCards.filter((c) => c.status !== "VERIFIED_CLOSED").length;
  }, [initialHazardCards]);

  const averagePpeScore = useMemo(() => {
    if (initialPpeAudits.length === 0) return 100;
    const sum = initialPpeAudits.reduce((acc, p) => acc + Number(p.overallScore), 0);
    return (sum / initialPpeAudits.length).toFixed(1);
  }, [initialPpeAudits]);

  // Filtered TBTs
  const filteredTbts = useMemo(() => {
    return initialToolboxTalks.filter((tbt) => {
      const matchesSearch =
        tbt.tbtNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tbt.topicTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tbt.tradeCrew.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tbt.siteLocation.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tbt.leaderName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesProject =
        selectedProjectFilter === "ALL" || tbt.projectId === selectedProjectFilter;

      const matchesCategory =
        selectedCategoryFilter === "ALL" || tbt.topicCategory === selectedCategoryFilter;

      return matchesSearch && matchesProject && matchesCategory;
    });
  }, [initialToolboxTalks, searchTerm, selectedProjectFilter, selectedCategoryFilter]);

  // Filtered HOCs
  const filteredHocs = useMemo(() => {
    return initialHazardCards.filter((hoc) => {
      const matchesSearch =
        hoc.cardReference.toLowerCase().includes(searchTerm.toLowerCase()) ||
        hoc.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        hoc.siteLocation.toLowerCase().includes(searchTerm.toLowerCase()) ||
        hoc.actionAssignedTo.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesProject =
        selectedProjectFilter === "ALL" || hoc.projectId === selectedProjectFilter;

      const matchesType =
        selectedHocTypeFilter === "ALL" || hoc.observationType === selectedHocTypeFilter;

      const matchesSeverity =
        selectedHocSeverityFilter === "ALL" || hoc.riskSeverity === selectedHocSeverityFilter;

      return matchesSearch && matchesProject && matchesType && matchesSeverity;
    });
  }, [initialHazardCards, searchTerm, selectedProjectFilter, selectedHocTypeFilter, selectedHocSeverityFilter]);

  // Quick status update for HOC
  const handleUpdateHoc = async (cardId: string, nextStatus: string, clearStopWork?: boolean) => {
    setUpdatingHocId(cardId);
    await updateHazardCardStatus({
      cardId,
      status: nextStatus,
      closedBy: "Eng. Samuel Getachew (PM / HSE Verification)",
      clearStopWork,
    });
    setUpdatingHocId(null);
  };

  // CSV Exporter
  const handleExportCSV = () => {
    const headers = [
      "TBT Number",
      "Date",
      "Project",
      "Site Location",
      "Trade Crew",
      "Topic Category",
      "Topic Title",
      "Attendees Count",
      "Leader Name",
      "Supervisor Name",
      "Safety Pledge",
    ];

    const rows = filteredTbts.map((t) => [
      t.tbtNumber,
      formatDeterministicDate(new Date(t.talkDate)),
      `"${t.project?.name || ""}"`,
      `"${t.siteLocation}"`,
      `"${t.tradeCrew}"`,
      t.topicCategory,
      `"${t.topicTitle}"`,
      t.attendeesCount,
      `"${t.leaderName}"`,
      `"${t.supervisorName}"`,
      t.safetyPledgeSigned ? "YES" : "NO",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `aga_toolbox_talks_log_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 1. EXECUTIVE COMMAND HEADER & KPIS */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950/40 to-slate-900 border border-slate-800 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl shadow-lg shadow-amber-500/20 text-white">
              <HardHat className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight">
                  Site Safety Audit, Hazard Observations & Toolbox Talks
                </h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  ISO Form OF-071
                </span>
              </div>
              <p className="text-xs text-slate-400 font-amharic">
                የዕለት የደህንነት ውይይት (TBT)፣ የአደጋ ስጋት ምልከታ (HOC) እና የግል ደህንነት (PPE) ኦዲት
              </p>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/hse/incidents/reports/of-071"
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-400" />
              OF-071 Dossier
            </Link>
            <button
              onClick={() => setShowTbtModal(true)}
              className="px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-amber-600/20 transition-all hover:scale-[1.02]"
            >
              <Plus className="w-4 h-4" /> New Toolbox Talk (OF-071)
            </button>
            <button
              onClick={() => setShowHocModal(true)}
              className="px-3.5 py-2 bg-red-600/90 hover:bg-red-600 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
            >
              <ShieldAlert className="w-4 h-4" /> Log Hazard Card (HOC)
            </button>
            <button
              onClick={() => setShowPpeModal(true)}
              className="px-3.5 py-2 bg-blue-600/90 hover:bg-blue-600 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
            >
              <Eye className="w-4 h-4" /> Record PPE Audit
            </button>
          </div>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-800/80 border border-slate-700/80 rounded-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Toolbox Talks Conducted</span>
              <HardHat className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black font-mono text-white">
              {totalTbtCount}{" "}
              <span className="text-xs font-normal text-slate-400">Sessions</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Operatives Briefed: <strong className="text-amber-300">{totalWorkersBriefed}</strong>
            </div>
          </div>

          <div className="p-4 bg-slate-800/80 border border-slate-700/80 rounded-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Open Hazard Cards</span>
              <AlertTriangle className="w-4 h-4 text-orange-400" />
            </div>
            <div className="text-2xl font-black font-mono text-white">
              {openHocCount}{" "}
              <span className="text-xs font-normal text-slate-400">Active</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Total Logged: <strong className="text-slate-200">{initialHazardCards.length} Cards</strong>
            </div>
          </div>

          <div className="p-4 bg-slate-800/80 border border-slate-700/80 rounded-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Stop-Work Orders Active</span>
              <AlertOctagon className="w-4 h-4 text-red-400" />
            </div>
            <div className="text-2xl font-black font-mono text-red-400">
              {activeStopWorkCards.length}{" "}
              <span className="text-xs font-normal text-slate-400">Stoppages</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              {activeStopWorkCards.length > 0 ? "🚨 Critical site shutdown" : "✓ Zero stop-works active"}
            </div>
          </div>

          <div className="p-4 bg-slate-800/80 border border-slate-700/80 rounded-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Site PPE Compliance</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black font-mono text-emerald-400">
              {averagePpeScore}%
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Audits Conducted: <strong className="text-slate-200">{initialPpeAudits.length}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 2. CRITICAL STOP-WORK ORDER BANNER (IF ACTIVE) */}
      {activeStopWorkCards.length > 0 && (
        <div className="bg-red-500/10 dark:bg-red-950/40 border-2 border-red-500 rounded-2xl p-4 text-red-950 dark:text-red-200 shadow-lg space-y-3">
          <div className="flex items-center gap-2 font-black text-sm text-red-700 dark:text-red-400 uppercase tracking-wider">
            <AlertOctagon className="w-5 h-5 text-red-600 animate-bounce" />
            Active Immediate Stop-Work Orders Enforced ({activeStopWorkCards.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeStopWorkCards.map((card) => (
              <div
                key={card.id}
                className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 rounded-xl p-3 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-red-800 dark:text-red-400">
                      {card.cardReference}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300">
                      Work Halted
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                    {card.siteLocation}
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
                    {card.description}
                  </p>
                </div>
                <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">
                    Assigned: <strong>{card.actionAssignedTo}</strong>
                  </span>
                  <button
                    onClick={() => handleUpdateHoc(card.id, "VERIFIED_CLOSED", true)}
                    disabled={updatingHocId === card.id}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold shadow-sm transition-colors"
                  >
                    {updatingHocId === card.id ? "Clearing..." : "Authorize Resume Work"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. OPERATIONAL DESKS TABS */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        {/* Navigation Tabs Header */}
        <div className="flex flex-wrap items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 pt-3 bg-slate-50/50 dark:bg-slate-900/50 gap-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab("tbts")}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
                activeTab === "tbts"
                  ? "border-amber-600 text-amber-600 dark:text-amber-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <HardHat className="w-4 h-4" /> Daily Toolbox Talks (Form OF-071)
              <span className="ml-1 px-1.5 py-0.2 bg-slate-200 dark:bg-slate-800 rounded-full text-[10px]">
                {initialToolboxTalks.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("hocs")}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
                activeTab === "hocs"
                  ? "border-red-600 text-red-600 dark:text-red-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <ShieldAlert className="w-4 h-4" /> Hazard Observation Cards (HOC)
              <span className="ml-1 px-1.5 py-0.2 bg-slate-200 dark:bg-slate-800 rounded-full text-[10px]">
                {initialHazardCards.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("ppe")}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
                activeTab === "ppe"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <Eye className="w-4 h-4" /> Daily PPE Compliance Audits
              <span className="ml-1 px-1.5 py-0.2 bg-slate-200 dark:bg-slate-800 rounded-full text-[10px]">
                {initialPpeAudits.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("matrix")}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
                activeTab === "matrix"
                  ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <ShieldCheck className="w-4 h-4" /> ISO 45001 Safety Culture Matrix
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            className="mb-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>

        {/* ========================================== */}
        {/* DESK 1: TOOLBOX TALKS REGISTER (OF-071) */}
        {/* ========================================== */}
        {activeTab === "tbts" && (
          <div className="p-6 space-y-4">
            {/* Filter controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search TBT ref, topic, trade crew, location..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>

              <div>
                <select
                  value={selectedProjectFilter}
                  onChange={(e) => setSelectedProjectFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium"
                >
                  <option value="ALL">All Construction Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium"
                >
                  <option value="ALL">All Safety Topic Domains</option>
                  {Object.entries(TOPIC_CATEGORIES).map(([key, val]) => (
                    <option key={key} value={key}>
                      {val.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* TBT Table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">TBT Ref No</th>
                    <th className="p-3">Date & Time</th>
                    <th className="p-3">Project & Location</th>
                    <th className="p-3">Trade Crew</th>
                    <th className="p-3">Safety Topic</th>
                    <th className="p-3 text-center">Attendees</th>
                    <th className="p-3">TBT Leader</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredTbts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        No toolbox talks found matching your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredTbts.map((tbt) => (
                      <tr
                        key={tbt.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-3 font-mono font-bold text-amber-700 dark:text-amber-400">
                          {tbt.tbtNumber}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatDeterministicDate(new Date(tbt.talkDate))} ({tbt.timeOfDay})
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {tbt.project?.name || "Corporate Project"}
                          </div>
                          <div className="text-[10px] text-slate-500">{tbt.siteLocation}</div>
                        </td>
                        <td className="p-3 text-slate-700 dark:text-slate-300 font-medium">
                          {tbt.tradeCrew}
                        </td>
                        <td className="p-3 max-w-[240px]">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {tbt.topicTitle}
                          </div>
                          <span className="text-[9.5px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.2 rounded font-semibold">
                            {TOPIC_CATEGORIES[tbt.topicCategory]?.label || tbt.topicCategory}
                          </span>
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-slate-900 dark:text-white">
                          {tbt.attendeesCount} Operatives
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-400 truncate max-w-[140px]">
                          {tbt.leaderName}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setSelectedPrintTbt(tbt)}
                              className="px-2.5 py-1 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 shadow-sm transition-colors"
                              title="Print Model OF-071 TBT Sheet"
                            >
                              <Printer className="w-3 h-3" /> Form OF-071
                            </button>
                            <button
                              onClick={() => setEditingTbt(tbt)}
                              className="p-1.5 text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-lg transition-colors border border-slate-200 dark:border-slate-700"
                              title="Edit Toolbox Talk Record"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <DeleteToolboxTalkButton id={tbt.id} tbtNumber={tbt.tbtNumber} />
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

        {/* ========================================== */}
        {/* DESK 2: HAZARD OBSERVATION CARDS (HOC) */}
        {/* ========================================== */}
        {activeTab === "hocs" && (
          <div className="p-6 space-y-4">
            {/* Filter controls */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search hazard card ref, description, assignee..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs"
                />
              </div>

              <div>
                <select
                  value={selectedHocTypeFilter}
                  onChange={(e) => setSelectedHocTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium"
                >
                  <option value="ALL">All Observation Types</option>
                  <option value="UNSAFE_CONDITION">Unsafe Condition</option>
                  <option value="UNSAFE_ACT">Unsafe Act</option>
                  <option value="NEAR_MISS">Near-Miss Incident</option>
                  <option value="POSITIVE_PRACTICE">Positive Practice</option>
                </select>
              </div>

              <div>
                <select
                  value={selectedHocSeverityFilter}
                  onChange={(e) => setSelectedHocSeverityFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium"
                >
                  <option value="ALL">All Risk Severities</option>
                  <option value="LOW">Low Risk</option>
                  <option value="MEDIUM">Medium Risk</option>
                  <option value="HIGH">High Risk</option>
                  <option value="CRITICAL_STOP_WORK">CRITICAL STOP-WORK</option>
                </select>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => setShowHocModal(true)}
                  className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Log Hazard Card
                </button>
              </div>
            </div>

            {/* HOC Table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">Card Ref</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Severity</th>
                    <th className="p-3">Site Location & Description</th>
                    <th className="p-3">Immediate Action</th>
                    <th className="p-3">Assigned Owner</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredHocs.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400">
                        No hazard observation cards found matching your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredHocs.map((hoc) => {
                      const isStop = hoc.stopWorkIssued;
                      const isClosed = hoc.status === "VERIFIED_CLOSED";
                      const isAction = hoc.status === "ACTION_TAKEN";

                      return (
                        <tr
                          key={hoc.id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="p-3 font-mono font-bold text-red-700 dark:text-red-400">
                            {hoc.cardReference}
                          </td>
                          <td className="p-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {formatDeterministicDate(new Date(hoc.observationDate))}
                          </td>
                          <td className="p-3">
                            <span
                              className={`text-[9.5px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                hoc.observationType === "UNSAFE_ACT"
                                  ? "bg-red-50 text-red-700 border border-red-200"
                                  : hoc.observationType === "UNSAFE_CONDITION"
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : hoc.observationType === "NEAR_MISS"
                                  ? "bg-orange-50 text-orange-700 border border-orange-200"
                                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              }`}
                            >
                              {hoc.observationType.replace("_", " ")}
                            </span>
                          </td>
                          <td className="p-3 font-bold">
                            <span
                              className={`text-[9.5px] uppercase px-2 py-0.5 rounded-full ${
                                isStop
                                  ? "bg-red-600 text-white font-black animate-pulse"
                                  : hoc.riskSeverity === "HIGH"
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              }`}
                            >
                              {isStop ? "🚨 STOP WORK" : hoc.riskSeverity}
                            </span>
                          </td>
                          <td className="p-3 max-w-[260px]">
                            <div className="font-bold text-slate-900 dark:text-white truncate">
                              {hoc.siteLocation}
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                              {hoc.description}
                            </div>
                          </td>
                          <td className="p-3 max-w-[200px] text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                            {hoc.immediateActionTaken}
                          </td>
                          <td className="p-3 text-slate-700 dark:text-slate-300 font-medium">
                            {hoc.actionAssignedTo}
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`text-[9.5px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                isClosed
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : isAction
                                  ? "bg-blue-50 text-blue-700 border border-blue-200"
                                  : "bg-red-50 text-red-700 border border-red-200"
                              }`}
                            >
                              {hoc.status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {!isClosed && (
                                <button
                                  onClick={() =>
                                    handleUpdateHoc(
                                      hoc.id,
                                      isAction ? "VERIFIED_CLOSED" : "ACTION_TAKEN",
                                      isAction && hoc.stopWorkIssued
                                    )
                                  }
                                  disabled={updatingHocId === hoc.id}
                                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-[10px] font-bold transition-colors"
                                >
                                  {isAction ? "✓ Verify & Close" : "Mark Action Taken"}
                                </button>
                              )}
                              <DeleteHazardCardButton id={hoc.id} cardReference={hoc.cardReference} />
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
        )}

        {/* ========================================== */}
        {/* DESK 3: DAILY PPE AUDITS */}
        {/* ========================================== */}
        {activeTab === "ppe" && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Site-Wide Personal Protective Equipment (PPE) Compliance Audits
                </h3>
                <p className="text-xs text-slate-500 font-amharic">
                  የግል ደህንነት መጠበቂያ አልባሳት (PPE) ተገዢነት እና የቁጥጥር መዝገብ
                </p>
              </div>
              <button
                onClick={() => setShowPpeModal(true)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Record New PPE Audit
              </button>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">Audit Code</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Project & Sector</th>
                    <th className="p-3 text-center">Inspected</th>
                    <th className="p-3 text-center">Helmets</th>
                    <th className="p-3 text-center">Vests</th>
                    <th className="p-3 text-center">Boots</th>
                    <th className="p-3 text-center">Gloves</th>
                    <th className="p-3 text-center">Eye Shield</th>
                    <th className="p-3 text-center">Harnesses</th>
                    <th className="p-3 text-right">Score</th>
                    <th className="p-3 text-center">Warnings</th>
                    <th className="p-3">Auditor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {initialPpeAudits.map((audit) => {
                    const score = Number(audit.overallScore);
                    return (
                      <tr
                        key={audit.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-3 font-mono font-bold text-blue-700 dark:text-blue-400">
                          {audit.auditCode}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatDeterministicDate(new Date(audit.auditDate))}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {audit.project?.name || "Corporate Site"}
                          </div>
                          <div className="text-[10px] text-slate-500">{audit.siteSector}</div>
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-slate-900 dark:text-white">
                          {audit.totalWorkersInspected}
                        </td>
                        <td className="p-3 text-center font-mono text-slate-700 dark:text-slate-300">
                          {audit.helmetCompliant}
                        </td>
                        <td className="p-3 text-center font-mono text-slate-700 dark:text-slate-300">
                          {audit.vestCompliant}
                        </td>
                        <td className="p-3 text-center font-mono text-slate-700 dark:text-slate-300">
                          {audit.bootsCompliant}
                        </td>
                        <td className="p-3 text-center font-mono text-slate-700 dark:text-slate-300">
                          {audit.glovesCompliant}
                        </td>
                        <td className="p-3 text-center font-mono text-slate-700 dark:text-slate-300">
                          {audit.eyeProtectionCompliant}
                        </td>
                        <td className="p-3 text-center font-mono text-slate-700 dark:text-slate-300">
                          {audit.harnessCompliant}
                        </td>
                        <td className="p-3 text-right font-mono font-black text-sm">
                          <span
                            className={
                              score >= 95
                                ? "text-emerald-700 dark:text-emerald-400"
                                : score >= 85
                                ? "text-amber-700 dark:text-amber-400"
                                : "text-red-700 dark:text-red-400"
                            }
                          >
                            {score.toFixed(1)}%
                          </span>
                        </td>
                        <td className="p-3 text-center font-mono text-slate-600 dark:text-slate-400">
                          {audit.warningsIssued > 0 ? (
                            <span className="text-amber-700 font-bold">{audit.warningsIssued}</span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-400 truncate max-w-[120px]">
                          {audit.auditorName}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* DESK 4: ISO 45001 SAFETY CULTURE MATRIX */}
        {/* ========================================== */}
        {activeTab === "matrix" && (
          <div className="p-6 space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                ISO 45001:2018 Construction Safety Culture & Control Protocols
              </h3>
              <p className="text-xs text-slate-500 font-amharic">
                የዓለም አቀፍ የሙያ ደህንነትና ጤና አስተዳደር (ISO 45001) መመሪያዎች
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Object.entries(TOPIC_CATEGORIES).map(([key, meta]) => (
                <div
                  key={key}
                  className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-2 hover:border-amber-400 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-amber-100 dark:bg-amber-950/60 rounded-lg text-amber-700 dark:text-amber-300">
                      <HardHat className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                        {meta.label}
                      </h4>
                      <span className="text-[10px] text-slate-500 font-amharic">{meta.amharic}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed pt-1 border-t border-slate-200 dark:border-slate-700">
                    {meta.defaultControls}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MODALS */}
      <NewToolboxTalkModal
        isOpen={showTbtModal}
        onClose={() => setShowTbtModal(false)}
        projects={projects}
      />

      <NewHazardObservationModal
        isOpen={showHocModal}
        onClose={() => setShowHocModal(false)}
        projects={projects}
        toolboxTalks={initialToolboxTalks}
      />

      <NewPpeAuditModal
        isOpen={showPpeModal}
        onClose={() => setShowPpeModal(false)}
        projects={projects}
      />

      <OfficialToolboxPrintModal
        isOpen={!!selectedPrintTbt}
        onClose={() => setSelectedPrintTbt(null)}
        tbt={selectedPrintTbt}
      />

      {editingTbt && (
        <EditToolboxTalkModal
          isOpen={!!editingTbt}
          onClose={() => setEditingTbt(null)}
          tbt={editingTbt}
        />
      )}
    </div>
  );
}
