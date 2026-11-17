"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  X,
  Printer,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Plus,
  Trash2,
  FileCheck2,
  Building2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  ClipboardList,
  Mail,
  Send,
  Download,
  Gavel,
} from "lucide-react";
import {
  CadWeeklyReportPayload,
  ClaimEventItem,
  DayFlags,
  createCadWeeklyReport,
  updateCadWeeklyReport,
  transitionCadReportStatus,
  deleteCadWeeklyReport,
  escalateCadEventToClaim,
} from "./actions";

export interface ProjectOption {
  id: string;
  name: string;
  code: string;
  location?: string | null;
  clientName?: string | null;
  consultantName?: string | null;
}

export interface ContractOption {
  id: string;
  contractNo: string;
  title: string;
  projectId: string;
  clientName?: string | null;
  consultantName?: string | null;
}

export const DAYS_OF_WEEK = [
  { key: "mon", label: "Monday", labelAm: "ሰኞ" },
  { key: "tue", label: "Tuesday", labelAm: "ማክሰኞ" },
  { key: "wed", label: "Wednesday", labelAm: "ረቡዕ" },
  { key: "thu", label: "Thursday", labelAm: "ሐሙስ" },
  { key: "fri", label: "Friday", labelAm: "አርብ" },
  { key: "sat", label: "Saturday", labelAm: "ቅዳሜ" },
  { key: "sun", label: "Sunday", labelAm: "እሁድ" },
] as const;

export const CAUSE_GROUPS = [
  {
    category: "Design related issues",
    categoryAm: "ከዲዛይን ጋር የተያያዙ ጉዳዮች",
    items: [
      { code: "1.1", label: "Miss drawing", labelAm: "ያልተሟላ ወይም የቀረ ዲዛይን" },
      { code: "1.2", label: "Design discrepancies", labelAm: "የዲዛይን አለመጣጣም / ልዩነት" },
      { code: "1.3", label: "Design modification at site level", labelAm: "በሳይት ደረጃ የተደረገ የዲዛይን ማሻሻያ" },
    ],
  },
  {
    category: "Work Orders",
    categoryAm: "የስራ ትዕዛዞች",
    items: [
      { code: "2.1", label: "Works indicated on drawing and missed in BOQ or vice versa", labelAm: "በፕላን ላይ ተገልፆ በBOQ የቀረ ወይም በተቃራኒው" },
      { code: "2.2", label: "Additional work order given", labelAm: "ተጨማሪ የስራ ትዕዛዝ መሰጠት" },
      { code: "2.3", label: "Change in work item (quality, or shape /dimension or quantity from BOQ)", labelAm: "የስራ አይነት ለውጥ (ጥራት፣ ቅርፅ/መጠን ወይም የብዛት ልዩነት)" },
    ],
  },
  {
    category: "Suspension of works",
    categoryAm: "የስራ ማቆም / መስተጓጎል",
    items: [
      { code: "3.1", label: "Bad Weather conditions and natural hazards", labelAm: "መጥፎ የአየር ሁኔታ እና የተፈጥሮ አደጋዎች" },
      { code: "3.2", label: "Delay due to inspection / approval", labelAm: "በፍተሻ / ማረጋገጫ ምክንያት የደረሰ መዘግየት" },
      { code: "3.3", label: "Force majeure issues", labelAm: "ከአቅም በላይ የሆኑ ሁኔታዎች (ፎርስ ማጆር)" },
      { code: "3.4", label: "Artificial conditions or Physical obstructions", labelAm: "ሰው ሰራሽ ሁኔታዎች ወይም አካላዊ እንቅፋቶች" },
      { code: "3.5", label: "Other external factors", labelAm: "ሌሎች የውጭ ተፅዕኖዎች" },
    ],
  },
];

export const CORRESPONDENCE_GROUPS = [
  {
    category: "In coming Letters",
    categoryAm: "ገቢ ደብዳቤዎች",
    items: [
      { code: "inc_1_0", displayCode: "1.0", label: "From Client", labelAm: "ከአሰሪው (ከክሊየንት)" },
      { code: "inc_2_0", displayCode: "2.0", label: "From Consultant", labelAm: "ከአማካሪ መሀንዲሱ" },
      { code: "inc_3_0", displayCode: "3.0", label: "Others", labelAm: "ከሌሎች አካላት" },
    ],
  },
  {
    category: "Out going Letters",
    categoryAm: "ወጪ ደብዳቤዎች",
    items: [
      { code: "out_1_0", displayCode: "1.0", label: "To Client", labelAm: "ለአሰሪው (ለክሊየንት)" },
      { code: "out_2_0", displayCode: "2.0", label: "To Consultant", labelAm: "ለአማካሪ መሀንዲሱ" },
      { code: "out_3_0", displayCode: "3.0", label: "Others", labelAm: "ለሌሎች አካላት" },
    ],
  },
];

// Helper to get current week start (Monday) and end (Sunday)
function getCurrentWeekDates() {
  const now = new Date();
  const day = now.getDay();
  const diffToMon = now.getDate() - day + (day === 0 ? -6 : 1);
  const mon = new Date(now.setDate(diffToMon));
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  return {
    start: mon.toISOString().split("T")[0],
    end: sun.toISOString().split("T")[0],
  };
}

// =========================================================================
// MODAL 1: NEW / EDIT CAD REPORT MODAL
// =========================================================================
export function CadReportEditorModal({
  isOpen,
  onClose,
  projects,
  contracts,
  initialData,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectOption[];
  contracts: ContractOption[];
  initialData?: any;
  onSuccess?: () => void;
}) {
  const isEditing = !!initialData;
  const initialDates = getCurrentWeekDates();

  const [activeTab, setActiveTab] = useState<"info" | "causes" | "events" | "letters">("info");
  const [projectId, setProjectId] = useState<string>(initialData?.projectId || (projects[0]?.id || ""));
  const [contractId, setContractId] = useState<string>(initialData?.contractId || "");
  const [projectName, setProjectName] = useState<string>(initialData?.projectName || "");
  const [projectLocation, setProjectLocation] = useState<string>(initialData?.projectLocation || "");
  const [clientName, setClientName] = useState<string>(initialData?.clientName || "");
  const [consultantName, setConsultantName] = useState<string>(initialData?.consultantName || "");
  const [contractorName, setContractorName] = useState<string>(initialData?.contractorName || "TNT Construction and Trading");
  const [weekStartDate, setWeekStartDate] = useState<string>(
    initialData ? new Date(initialData.weekStartDate).toISOString().split("T")[0] : initialDates.start
  );
  const [weekEndDate, setWeekEndDate] = useState<string>(
    initialData ? new Date(initialData.weekEndDate).toISOString().split("T")[0] : initialDates.end
  );
  const [preparedBy, setPreparedBy] = useState<string>(initialData?.preparedBy || "Site Contract Engineer");

  // Page 1: Causes matrix
  const [causesMatrix, setCausesMatrix] = useState<Record<string, DayFlags>>(
    initialData?.causesMatrix || {}
  );

  // Page 2: Claim events
  const [claimEvents, setClaimEvents] = useState<ClaimEventItem[]>(
    Array.isArray(initialData?.claimEvents) && initialData.claimEvents.length > 0
      ? initialData.claimEvents
      : []
  );
  const [claimEventsRemark, setClaimEventsRemark] = useState<string>(
    initialData?.claimEventsRemark || ""
  );

  // Page 3: Correspondence matrix
  const [correspondenceMatrix, setCorrespondenceMatrix] = useState<Record<string, DayFlags>>(
    initialData?.correspondenceMatrix || {}
  );
  const [correspondenceRemark, setCorrespondenceRemark] = useState<string>(
    initialData?.correspondenceRemark || ""
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Sync project defaults on selection
  useEffect(() => {
    if (!isEditing && projectId) {
      const proj = projects.find((p) => p.id === projectId);
      if (proj) {
        setProjectName(proj.name);
        setProjectLocation(proj.location || "Addis Ababa");
        setClientName(proj.clientName || "Federal Democratic Republic of Ethiopia");
        setConsultantName(proj.consultantName || "Supervising Consulting Architects & Engineers");

        const matchedContract = contracts.find((c) => c.projectId === projectId);
        if (matchedContract) {
          setContractId(matchedContract.id);
          if (matchedContract.clientName) setClientName(matchedContract.clientName);
          if (matchedContract.consultantName) setConsultantName(matchedContract.consultantName);
        }
      }
    }
  }, [projectId, projects, contracts, isEditing]);

  // Adjust weekEndDate automatically when weekStartDate changes
  const handleStartDateChange = (val: string) => {
    setWeekStartDate(val);
    const start = new Date(val);
    if (!isNaN(start.getTime())) {
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      setWeekEndDate(end.toISOString().split("T")[0]);
    }
  };

  const toggleCauseDay = (itemCode: string, dayKey: keyof DayFlags, value: boolean) => {
    setCausesMatrix((prev) => {
      const row = { ...(prev[itemCode] || {}) };
      row[dayKey] = value;
      return { ...prev, [itemCode]: row };
    });
  };

  const toggleCorrDay = (letterCode: string, dayKey: keyof DayFlags, value: boolean) => {
    setCorrespondenceMatrix((prev) => {
      const row = { ...(prev[letterCode] || {}) };
      row[dayKey] = value;
      return { ...prev, [letterCode]: row };
    });
  };

  const addClaimEventRow = () => {
    setClaimEvents((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substring(7),
        date: weekStartDate,
        issueNo: "1.1",
        description: "",
        effect: "",
        actionTaken: "",
        remark: "",
      },
    ]);
  };

  const updateClaimEventRow = (index: number, field: keyof ClaimEventItem, val: string) => {
    setClaimEvents((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: val };
      return updated;
    });
  };

  const removeClaimEventRow = (index: number) => {
    setClaimEvents((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const payload: CadWeeklyReportPayload = {
        projectId,
        contractId: contractId || null,
        projectName,
        projectLocation,
        clientName,
        consultantName,
        contractorName,
        weekStartDate,
        weekEndDate,
        causesMatrix,
        claimEvents,
        claimEventsRemark: claimEventsRemark || null,
        correspondenceMatrix,
        correspondenceRemark: correspondenceRemark || null,
        preparedBy,
      };

      let res;
      if (isEditing) {
        res = await updateCadWeeklyReport(initialData.id, payload);
      } else {
        res = await createCadWeeklyReport(payload);
      }

      if (!res.success) {
        setErrorMsg(res.error || "Operation failed");
      } else {
        onSuccess?.();
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-emerald-700/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white/10 ring-1 ring-white/20">
              <ClipboardList className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono tracking-widest bg-emerald-500/20 text-emerald-200 px-2 py-0.5 rounded font-semibold uppercase">
                  OF/TNT/CAD/01 • Issue № 1
                </span>
                <span className="text-[11px] text-emerald-200/80">3-Page Follow-up Dossier</span>
              </div>
              <h2 className="text-lg font-bold">
                {isEditing ? `Edit Weekly Follow-up Report (${initialData.reportNo})` : "New Weekly Contractual Follow-up Report"}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3 gap-2 overflow-x-auto text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("info")}
            className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "info"
                ? "border-emerald-600 text-emerald-700 font-semibold"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            1. Project & Period Metadata
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("causes")}
            className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "causes"
                ? "border-emerald-600 text-emerald-700 font-semibold"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            2. Causes of Claim (Page 1)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("events")}
            className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "events"
                ? "border-emerald-600 text-emerald-700 font-semibold"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            3. Claim Events Details (Page 2)
            {claimEvents.length > 0 && (
              <span className="ml-1 bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-full text-[10px] font-bold">
                {claimEvents.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("letters")}
            className={`pb-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "letters"
                ? "border-emerald-600 text-emerald-700 font-semibold"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            4. Site Correspondence (Page 3)
          </button>
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: PROJECT & PERIOD INFO */}
          {activeTab === "info" && (
            <div className="space-y-4">
              <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-xl p-4 text-xs text-emerald-900">
                <span className="font-bold block mb-1">Standard Construction Contract Administration Record</span>
                This form (Model OF/TNT/CAD/01) records weekly contemporary evidence for claims, design clarifications, work orders, site delays, and communications under FIDIC Cl. 20.1 & Cl. 8.4.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Project Site *
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    required
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 bg-white text-slate-900 focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.code}] {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Associated Prime Contract (Optional)
                  </label>
                  <select
                    value={contractId}
                    onChange={(e) => setContractId(e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 bg-white text-slate-900 focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="">-- No specific contract linked --</option>
                    {contracts
                      .filter((c) => c.projectId === projectId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.contractNo} • {c.title}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Project Location *
                  </label>
                  <input
                    type="text"
                    value={projectLocation}
                    onChange={(e) => setProjectLocation(e.target.value)}
                    required
                    placeholder="e.g. Modjo - Meki Road Project, Km 22+400"
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                    placeholder="e.g. Ethiopian Roads Administration (ERA)"
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Consultant Name *
                  </label>
                  <input
                    type="text"
                    value={consultantName}
                    onChange={(e) => setConsultantName(e.target.value)}
                    required
                    placeholder="e.g. Core Consulting Engineers Plc"
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Contractor Name *
                  </label>
                  <input
                    type="text"
                    value={contractorName}
                    onChange={(e) => setContractorName(e.target.value)}
                    required
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-emerald-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Week Start Date (Monday) *
                  </label>
                  <input
                    type="date"
                    value={weekStartDate}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    required
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Week End Date (Sunday) *
                  </label>
                  <input
                    type="date"
                    value={weekEndDate}
                    onChange={(e) => setWeekEndDate(e.target.value)}
                    required
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Prepared By (Site Contract Engineer / QS) *
                  </label>
                  <input
                    type="text"
                    value={preparedBy}
                    onChange={(e) => setPreparedBy(e.target.value)}
                    required
                    placeholder="Engineer's Full Name & Designation"
                    className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("causes")}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
                >
                  Proceed to Causes of Claim Matrix
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: CAUSES OF CLAIM MATRIX (PAGE 1) */}
          {activeTab === "causes" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Causes of Claim - Follow up Form (Page 1 Checklist)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Check Yes for any day an event/issue was encountered at site. Unchecked defaults to No.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCausesMatrix({})}
                  className="text-xs text-slate-600 hover:text-rose-600 underline"
                >
                  Clear All Checkmarks
                </button>
              </div>

              <div className="border border-slate-300 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                        <th className="p-2.5 text-left font-bold min-w-[280px]" rowSpan={2}>
                          Claim Issues encountered throughout the week
                        </th>
                        {DAYS_OF_WEEK.map((day) => (
                          <th
                            key={day.key}
                            colSpan={2}
                            className="p-1.5 text-center font-bold border-l border-slate-300"
                          >
                            {day.label}
                          </th>
                        ))}
                      </tr>
                      <tr className="bg-slate-50 border-b border-slate-300 text-[10px] text-slate-600">
                        {DAYS_OF_WEEK.map((day) => (
                          <React.Fragment key={day.key}>
                            <th className="p-1 text-center border-l border-slate-300 w-10 text-emerald-700 font-bold">
                              Yes
                            </th>
                            <th className="p-1 text-center border-l border-slate-200 w-10 text-slate-500">
                              No
                            </th>
                          </React.Fragment>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {CAUSE_GROUPS.map((group) => (
                        <React.Fragment key={group.category}>
                          <tr className="bg-emerald-50/70 font-bold text-emerald-950">
                            <td colSpan={15} className="p-2 pl-3">
                              {group.category} <span className="font-normal text-emerald-800 text-[11px]">({group.categoryAm})</span>
                            </td>
                          </tr>
                          {group.items.map((item) => {
                            const rowState = causesMatrix[item.code] || {};
                            return (
                              <tr key={item.code} className="hover:bg-slate-50/80">
                                <td className="p-2 pl-6 font-medium text-slate-800">
                                  <span className="font-bold text-slate-900 mr-1.5">{item.code}</span>
                                  {item.label}
                                </td>
                                {DAYS_OF_WEEK.map((day) => {
                                  const isYes = rowState[day.key] === true;
                                  return (
                                    <React.Fragment key={day.key}>
                                      <td className="p-1 text-center border-l border-slate-200">
                                        <input
                                          type="checkbox"
                                          checked={isYes}
                                          onChange={(e) =>
                                            toggleCauseDay(item.code, day.key, e.target.checked)
                                          }
                                          className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                                        />
                                      </td>
                                      <td className="p-1 text-center border-l border-slate-100">
                                        <input
                                          type="checkbox"
                                          checked={!isYes}
                                          onChange={(e) =>
                                            toggleCauseDay(item.code, day.key, !e.target.checked)
                                          }
                                          className="w-4 h-4 text-slate-400 rounded border-slate-200 focus:ring-slate-400 cursor-pointer"
                                        />
                                      </td>
                                    </React.Fragment>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-900">
                <span className="font-bold">N.B:-</span> Detailed information of any claim case encountered must be filled and submitted weekly on Format TNT/CAD/01 Page 02.
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("info")}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Back to Metadata
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("events")}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
                >
                  Proceed to Claim Events Log (Page 2)
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: CLAIM EVENTS DETAILS (PAGE 2) */}
          {activeTab === "events" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Detailed Information of the Claim Event (Page 2 of 3)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Enter details for each flagged claim issue: cause, effect on progress, and action taken.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addClaimEventRow}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Event Row
                </button>
              </div>

              {claimEvents.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl">
                  <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2 opacity-80" />
                  <p className="text-xs font-bold text-slate-700">No claim events added yet</p>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto mt-0.5 mb-3">
                    If any claim issue occurred during the week, log the date, cause description, progress effect, and contractor action taken.
                  </p>
                  <button
                    type="button"
                    onClick={addClaimEventRow}
                    className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-semibold"
                  >
                    + Add First Claim Event
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {claimEvents.map((evt, idx) => (
                    <div
                      key={evt.id || idx}
                      className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3 relative hover:border-slate-300"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <span className="text-xs font-bold text-slate-800">
                          Claim Event #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeClaimEventRow(idx)}
                          className="text-rose-600 hover:text-rose-800 text-xs flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Date of Event *
                          </label>
                          <input
                            type="date"
                            value={evt.date}
                            onChange={(e) => updateClaimEventRow(idx, "date", e.target.value)}
                            required
                            className="w-full text-xs rounded-lg border border-slate-300 p-2 bg-white text-slate-900 focus:ring-emerald-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Issues enc. (No) *
                          </label>
                          <select
                            value={evt.issueNo}
                            onChange={(e) => updateClaimEventRow(idx, "issueNo", e.target.value)}
                            required
                            className="w-full text-xs rounded-lg border border-slate-300 p-2 bg-white text-slate-900 focus:ring-emerald-500 font-semibold"
                          >
                            <optgroup label="1.0 Design related issues">
                              <option value="1.1">1.1 Miss drawing</option>
                              <option value="1.2">1.2 Design discrepancies</option>
                              <option value="1.3">1.3 Design modification at site level</option>
                            </optgroup>
                            <optgroup label="2.0 Work Orders">
                              <option value="2.1">2.1 Indicated on drawing & missed in BOQ (or v.v)</option>
                              <option value="2.2">2.2 Additional work order given</option>
                              <option value="2.3">2.3 Change in work item (quality/dim/qty)</option>
                            </optgroup>
                            <optgroup label="3.0 Suspension of works">
                              <option value="3.1">3.1 Bad Weather conditions & natural hazards</option>
                              <option value="3.2">3.2 Delay due to inspection / approval</option>
                              <option value="3.3">3.3 Force majeure issues</option>
                              <option value="3.4">3.4 Artificial conditions or physical obstructions</option>
                              <option value="3.5">3.5 Other external factors</option>
                            </optgroup>
                          </select>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Remark / Reference
                          </label>
                          <input
                            type="text"
                            value={evt.remark || ""}
                            onChange={(e) => updateClaimEventRow(idx, "remark", e.target.value)}
                            placeholder="e.g. Letter Ref: TNT/ERA/MOD/2026/044"
                            className="w-full text-xs rounded-lg border border-slate-300 p-2 bg-white text-slate-900 focus:ring-emerald-500"
                          />
                        </div>

                        <div className="md:col-span-4">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Detail description of the cause *
                          </label>
                          <textarea
                            rows={2}
                            value={evt.description}
                            onChange={(e) => updateClaimEventRow(idx, "description", e.target.value)}
                            required
                            placeholder="State exact facts, chainage/location, drawings or obstruction description..."
                            className="w-full text-xs rounded-lg border border-slate-300 p-2 bg-white text-slate-900 focus:ring-emerald-500"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Effect on the progress *
                          </label>
                          <textarea
                            rows={2}
                            value={evt.effect}
                            onChange={(e) => updateClaimEventRow(idx, "effect", e.target.value)}
                            required
                            placeholder="e.g. Critical path earthwork stopped at Km 14+200; 2 excavators & 5 dump trucks idled."
                            className="w-full text-xs rounded-lg border border-slate-300 p-2 bg-white text-slate-900 focus:ring-emerald-500"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Action taken *
                          </label>
                          <textarea
                            rows={2}
                            value={evt.actionTaken}
                            onChange={(e) => updateClaimEventRow(idx, "actionTaken", e.target.value)}
                            required
                            placeholder="e.g. Notice of claim served to Resident Engineer; labor reallocated to Culvert 3."
                            className="w-full text-xs rounded-lg border border-slate-300 p-2 bg-white text-slate-900 focus:ring-emerald-500"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  General Remark (Page 2 Footer)
                </label>
                <textarea
                  rows={2}
                  value={claimEventsRemark}
                  onChange={(e) => setClaimEventsRemark(e.target.value)}
                  placeholder="Additional observations or cumulative delay impact summary..."
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("causes")}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  Back to Causes Matrix
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("letters")}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
                >
                  Proceed to Site Correspondence (Page 3)
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: SITE CORRESPONDENCE (PAGE 3) */}
          {activeTab === "letters" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Site Correspondence - Follow up Form (Page 3 Checklist)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Record whether incoming or outgoing letters occurred with Client, Consultant, or Others throughout the week.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCorrespondenceMatrix({})}
                  className="text-xs text-slate-600 hover:text-rose-600 underline"
                >
                  Clear All Checkmarks
                </button>
              </div>

              <div className="border border-slate-300 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                        <th className="p-2.5 text-left font-bold min-w-[280px]" rowSpan={2}>
                          Correspondences
                        </th>
                        {DAYS_OF_WEEK.map((day) => (
                          <th
                            key={day.key}
                            colSpan={2}
                            className="p-1.5 text-center font-bold border-l border-slate-300"
                          >
                            {day.label}
                          </th>
                        ))}
                      </tr>
                      <tr className="bg-slate-50 border-b border-slate-300 text-[10px] text-slate-600">
                        {DAYS_OF_WEEK.map((day) => (
                          <React.Fragment key={day.key}>
                            <th className="p-1 text-center border-l border-slate-300 w-10 text-emerald-700 font-bold">
                              Yes
                            </th>
                            <th className="p-1 text-center border-l border-slate-200 w-10 text-slate-500">
                              No
                            </th>
                          </React.Fragment>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {CORRESPONDENCE_GROUPS.map((group) => (
                        <React.Fragment key={group.category}>
                          <tr className="bg-sky-50/70 font-bold text-sky-950">
                            <td colSpan={15} className="p-2 pl-3">
                              {group.category} <span className="font-normal text-sky-800 text-[11px]">({group.categoryAm})</span>
                            </td>
                          </tr>
                          {group.items.map((item) => {
                            const rowState = correspondenceMatrix[item.code] || {};
                            return (
                              <tr key={item.code} className="hover:bg-slate-50/80">
                                <td className="p-2 pl-6 font-medium text-slate-800">
                                  <span className="font-bold text-slate-900 mr-1.5">{item.displayCode}</span>
                                  {item.label}
                                </td>
                                {DAYS_OF_WEEK.map((day) => {
                                  const isYes = rowState[day.key] === true;
                                  return (
                                    <React.Fragment key={day.key}>
                                      <td className="p-1 text-center border-l border-slate-200">
                                        <input
                                          type="checkbox"
                                          checked={isYes}
                                          onChange={(e) =>
                                            toggleCorrDay(item.code, day.key, e.target.checked)
                                          }
                                          className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                                        />
                                      </td>
                                      <td className="p-1 text-center border-l border-slate-100">
                                        <input
                                          type="checkbox"
                                          checked={!isYes}
                                          onChange={(e) =>
                                            toggleCorrDay(item.code, day.key, !e.target.checked)
                                          }
                                          className="w-4 h-4 text-slate-400 rounded border-slate-200 focus:ring-slate-400 cursor-pointer"
                                        />
                                      </td>
                                    </React.Fragment>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Remark (Page 3 Footer)
                </label>
                <textarea
                  rows={2}
                  value={correspondenceRemark}
                  onChange={(e) => setCorrespondenceRemark(e.target.value)}
                  placeholder="Reference incoming or outgoing letter numbers, transmittal slips, or attachments..."
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 focus:ring-emerald-500"
                />
              </div>

              <div className="p-3 bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-700 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  <strong>Note:</strong> The Letters shall be attached with this weekly follow-up submission to the head office Contracts Administration Department.
                </span>
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Form Code: <span className="font-mono font-bold text-slate-700">OF/TNT/CAD/01</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-lg text-xs font-bold shadow-md hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>Saving Report...</>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    {isEditing ? "Save Changes" : "Save Weekly Report (OF/TNT/CAD/01)"}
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

// =========================================================================
// MODAL 2: PRINT OFFICIAL DOSSIER (OF/TNT/CAD/01 - 3 PAGES)
// =========================================================================
export function PrintCadReportModal({
  isOpen,
  onClose,
  report,
}: {
  isOpen: boolean;
  onClose: () => void;
  report: any;
}) {
  if (!isOpen || !report) return null;

  const causesMatrix: Record<string, DayFlags> = report.causesMatrix || {};
  const corrMatrix: Record<string, DayFlags> = report.correspondenceMatrix || {};
  const events: ClaimEventItem[] = Array.isArray(report.claimEvents) ? report.claimEvents : [];

  const handlePrint = () => {
    window.print();
  };

  const formatDateDisplay = (dateVal?: string | Date | null) => {
    if (!dateVal) return "___________";
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "___________";
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Reusable Header Component for each page
  const DocumentHeader = ({ pageNo }: { pageNo: string }) => (
    <div className="border border-black w-full mb-2 text-black">
      <div className="grid grid-cols-12 divide-x divide-black border-b border-black">
        {/* Left Column: Logo */}
        <div className="col-span-2 flex items-center justify-center p-2">
          <div className="relative w-16 h-16">
            <Image
              src="/images/company/tnt-logo-icon.png"
              alt="TNT Logo"
              width={64}
              height={64}
              className="object-contain"
              priority
            />
          </div>
        </div>

        {/* Center Column: Company Name & Title */}
        <div className="col-span-7 flex flex-col justify-between">
          <div className="p-1.5 border-b border-black">
            <span className="text-[9px] text-gray-600 block">Company name:</span>
            <div className="text-center">
              <h2 className="text-sm font-bold font-serif leading-tight">
                ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች
              </h2>
              <h1 className="text-xs font-black tracking-wide leading-tight">
                TNT CONSTRUCTION AND TRADING
              </h1>
            </div>
          </div>
          <div className="grid grid-cols-12 divide-x divide-black">
            <div className="col-span-2 p-1 text-[9px] text-gray-600 font-semibold flex items-center">
              Title:
            </div>
            <div className="col-span-10 p-1 text-center font-bold text-xs flex items-center justify-center">
              Weekly Contractual Follow-up Reporting Form
            </div>
          </div>
        </div>

        {/* Right Column: Doc No, Issue No, Page No */}
        <div className="col-span-3 flex flex-col justify-between text-[10px]">
          <div className="p-1.5 border-b border-black flex-1">
            <span className="text-[9px] text-gray-600 block">Document №:</span>
            <div className="text-center font-bold font-mono text-xs pt-1">
              {report.docRef || "OF/TNT/CAD/01"}
            </div>
          </div>
          <div className="grid grid-cols-2 divide-x divide-black border-t border-black bg-white">
            <div className="p-1 text-center">
              <span className="text-[8px] text-gray-600 block">Issue №:</span>
              <span className="font-bold">{report.issueNo || "1"}</span>
            </div>
            <div className="p-1 text-center">
              <span className="text-[8px] text-gray-600 block">Page №:</span>
              <span className="font-bold">{pageNo}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Reusable Project Metadata Block
  const MetadataBlock = ({ isPage3 = false }: { isPage3?: boolean }) => (
    <div className="text-[11px] mb-3 text-black">
      <div className="grid grid-cols-12 gap-y-1">
        <div className="col-span-8 space-y-1">
          {!isPage3 && (
            <div className="flex items-baseline">
              <span className="font-bold w-32 shrink-0">Project:</span>
              <span className="border-b border-dotted border-black flex-1 pb-0.5 font-medium">
                {report.projectName || "__________________________________________________"}
              </span>
            </div>
          )}
          <div className="flex items-baseline">
            <span className="font-bold w-32 shrink-0">Project Location:</span>
            <span className="border-b border-dotted border-black flex-1 pb-0.5">
              {report.projectLocation || "__________________________________________________"}
            </span>
          </div>
          <div className="flex items-baseline">
            <span className="font-bold w-32 shrink-0">Client:</span>
            <span className="border-b border-dotted border-black flex-1 pb-0.5">
              {report.clientName || "__________________________________________________"}
            </span>
          </div>
          <div className="flex items-baseline">
            <span className="font-bold w-32 shrink-0">Consultant:</span>
            <span className="border-b border-dotted border-black flex-1 pb-0.5">
              {report.consultantName || "__________________________________________________"}
            </span>
          </div>
          <div className="flex items-baseline">
            <span className="font-bold w-32 shrink-0">Contractor:</span>
            <span className="border-b border-dotted border-black flex-1 pb-0.5 font-semibold">
              {report.contractorName || "TNT Construction and Trading"}
            </span>
          </div>
        </div>

        <div className="col-span-4 flex flex-col justify-end items-end pr-2">
          <div className="text-[11px] font-bold">
            Date: From <span className="border-b border-black px-2">{formatDateDisplay(report.weekStartDate)}</span> To <span className="border-b border-black px-2">{formatDateDisplay(report.weekEndDate)}</span>
          </div>
        </div>
      </div>
    </div>
  );

  // Signatures Row
  const SignaturesBlock = () => (
    <div className="grid grid-cols-3 gap-6 pt-6 text-[10px] text-black">
      <div className="flex flex-col">
        <div className="flex items-baseline gap-1">
          <span className="font-bold shrink-0">Prepared By:</span>
          <span className="border-b border-dotted border-black flex-1 pb-0.5 text-center font-medium">
            {report.preparedBy || "___________________"}
          </span>
        </div>
        <span className="text-[8px] text-gray-500 text-center mt-0.5">Site Contract Engineer</span>
      </div>

      <div className="flex flex-col">
        <div className="flex items-baseline gap-1">
          <span className="font-bold shrink-0">Checked By:</span>
          <span className="border-b border-dotted border-black flex-1 pb-0.5 text-center font-medium">
            {report.checkedBy || "___________________"}
          </span>
        </div>
        <span className="text-[8px] text-gray-500 text-center mt-0.5">Project Manager / Resident Eng.</span>
      </div>

      <div className="flex flex-col">
        <div className="flex items-baseline gap-1">
          <span className="font-bold shrink-0">Approved By:</span>
          <span className="border-b border-dotted border-black flex-1 pb-0.5 text-center font-medium">
            {report.approvedBy || "___________________"}
          </span>
        </div>
        <span className="text-[8px] text-gray-500 text-center mt-0.5">CAD Department Head</span>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[96vh]">
        {/* Modal Controls Bar */}
        <div className="bg-slate-900 text-white px-6 py-3.5 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/20 text-emerald-300 font-mono text-xs px-2 py-0.5 rounded font-bold">
              OF/TNT/CAD/01
            </span>
            <h3 className="text-sm font-bold">
              Official Printable Dossier • {report.reportNo}
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow"
            >
              <Printer className="w-4 h-4" />
              Print / Save as PDF
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE PAGES WRAPPER */}
        <div className="flex-1 overflow-y-auto p-8 print:p-0 print:overflow-visible bg-slate-100 print:bg-white space-y-8 print:space-y-0">
          {/* ========================================================= */}
          {/* PAGE 1 OF 3: CAUSES OF CLAIM - FOLLOW UP FORM */}
          {/* ========================================================= */}
          <div className="bg-white p-8 print:p-8 shadow-sm print:shadow-none mx-auto max-w-4xl border border-slate-300 print:border-none print:break-after-page min-h-[1050px] flex flex-col justify-between">
            <div>
              <DocumentHeader pageNo="Page 1 of 3" />
              <MetadataBlock />

              {/* Section Header */}
              <div className="text-left font-black text-sm my-2 text-black">
                Causes of Claim - Follow up Form
              </div>

              {/* Matrix Table */}
              <table className="w-full text-[10px] border-collapse border border-black text-black">
                <thead>
                  <tr className="border-b border-black font-bold">
                    <th className="p-1.5 text-left border-r border-black w-[45%]" rowSpan={2}>
                      Claim Issues encountered throughout the week
                    </th>
                    {DAYS_OF_WEEK.map((day) => (
                      <th
                        key={day.key}
                        colSpan={2}
                        className="p-1 text-center border-r border-black last:border-r-0"
                      >
                        {day.label}
                      </th>
                    ))}
                  </tr>
                  <tr className="border-b border-black text-[9px] font-bold">
                    {DAYS_OF_WEEK.map((day) => (
                      <React.Fragment key={day.key}>
                        <th className="p-0.5 text-center border-r border-black w-7">Yes</th>
                        <th className="p-0.5 text-center border-r border-black w-7 last:border-r-0">No</th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black">
                  {CAUSE_GROUPS.map((group) => (
                    <React.Fragment key={group.category}>
                      <tr className="bg-gray-100 font-bold border-t border-b border-black">
                        <td colSpan={15} className="p-1 pl-2">
                          {group.category}
                        </td>
                      </tr>
                      {group.items.map((item) => {
                        const row = causesMatrix[item.code] || {};
                        return (
                          <tr key={item.code} className="border-b border-gray-400 last:border-b-black">
                            <td className="p-1 pl-3 border-r border-black">
                              <span className="font-semibold mr-1">{item.code}</span>
                              {item.label}
                            </td>
                            {DAYS_OF_WEEK.map((day) => {
                              const isYes = row[day.key] === true;
                              return (
                                <React.Fragment key={day.key}>
                                  <td className="p-0.5 text-center border-r border-black font-bold font-mono">
                                    {isYes ? "✓" : ""}
                                  </td>
                                  <td className="p-0.5 text-center border-r border-black last:border-r-0 font-bold font-mono text-gray-500">
                                    {!isYes ? "✓" : ""}
                                  </td>
                                </React.Fragment>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>

              <div className="text-[9.5px] italic text-gray-700 mt-2">
                N.B:- Detailed information of the claim case encountered has to be filled and submitted weekly on the Format TNT/CAD/01 Page 02.
              </div>
            </div>

            <SignaturesBlock />
          </div>

          {/* ========================================================= */}
          {/* PAGE 2 OF 3: DETAILED INFORMATION OF THE CLAIM EVENT */}
          {/* ========================================================= */}
          <div className="bg-white p-8 print:p-8 shadow-sm print:shadow-none mx-auto max-w-4xl border border-slate-300 print:border-none print:break-after-page min-h-[1050px] flex flex-col justify-between">
            <div>
              <DocumentHeader pageNo="Page 2 of 3" />
              <MetadataBlock />

              {/* Section Header */}
              <div className="text-left font-black text-sm my-2 text-black">
                Detailed Information of the Claim Event
              </div>

              {/* Detail Table */}
              <table className="w-full text-[10px] border-collapse border border-black text-black">
                <thead>
                  <tr className="border-b border-black font-bold bg-gray-100">
                    <th className="p-1.5 text-center border-r border-black w-20">Date</th>
                    <th className="p-1.5 text-center border-r border-black w-24">Issues enc. (No)</th>
                    <th className="p-1.5 text-left border-r border-black">Detail description of the cause</th>
                    <th className="p-1.5 text-left border-r border-black w-36">Effect on the progress</th>
                    <th className="p-1.5 text-left border-r border-black w-36">Action taken</th>
                    <th className="p-1.5 text-left w-24">Remark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black">
                  {events.map((evt, idx) => (
                    <tr key={idx} className="border-b border-black align-top">
                      <td className="p-1.5 text-center border-r border-black font-mono">
                        {formatDateDisplay(evt.date)}
                      </td>
                      <td className="p-1.5 text-center border-r border-black font-bold">
                        {evt.issueNo}
                      </td>
                      <td className="p-1.5 border-r border-black">
                        {evt.description}
                      </td>
                      <td className="p-1.5 border-r border-black">
                        {evt.effect}
                      </td>
                      <td className="p-1.5 border-r border-black">
                        {evt.actionTaken}
                      </td>
                      <td className="p-1.5">
                        {evt.remark || ""}
                      </td>
                    </tr>
                  ))}

                  {/* Fill empty blank lines to match printed paper layout */}
                  {Array.from({ length: Math.max(5, 7 - events.length) }).map((_, i) => (
                    <tr key={`blank-${i}`} className="border-b border-black h-12">
                      <td className="border-r border-black">&nbsp;</td>
                      <td className="border-r border-black">&nbsp;</td>
                      <td className="border-r border-black">&nbsp;</td>
                      <td className="border-r border-black">&nbsp;</td>
                      <td className="border-r border-black">&nbsp;</td>
                      <td>&nbsp;</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-4 text-[10px]">
                <div className="flex items-baseline">
                  <span className="font-bold mr-2">Remark:</span>
                  <span className="border-b border-dotted border-black flex-1 pb-1">
                    {report.claimEventsRemark || ""}
                  </span>
                </div>
              </div>
            </div>

            <SignaturesBlock />
          </div>

          {/* ========================================================= */}
          {/* PAGE 3 OF 3: SITE CORRESPONDENCE - FOLLOW UP FORM */}
          {/* ========================================================= */}
          <div className="bg-white p-8 print:p-8 shadow-sm print:shadow-none mx-auto max-w-4xl border border-slate-300 print:border-none min-h-[1050px] flex flex-col justify-between">
            <div>
              <DocumentHeader pageNo="Page 3 of 3" />
              <MetadataBlock isPage3={true} />

              {/* Section Header */}
              <div className="text-left font-black text-sm my-2 text-black">
                Site Correspondence - Follow up Form
              </div>

              {/* Matrix Table */}
              <table className="w-full text-[10px] border-collapse border border-black text-black">
                <thead>
                  <tr className="border-b border-black font-bold">
                    <th className="p-1.5 text-left border-r border-black w-[45%]" rowSpan={2}>
                      Correspondences
                    </th>
                    {DAYS_OF_WEEK.map((day) => (
                      <th
                        key={day.key}
                        colSpan={2}
                        className="p-1 text-center border-r border-black last:border-r-0"
                      >
                        {day.label}
                      </th>
                    ))}
                  </tr>
                  <tr className="border-b border-black text-[9px] font-bold">
                    {DAYS_OF_WEEK.map((day) => (
                      <React.Fragment key={day.key}>
                        <th className="p-0.5 text-center border-r border-black w-7">Yes</th>
                        <th className="p-0.5 text-center border-r border-black w-7 last:border-r-0">No</th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black">
                  {CORRESPONDENCE_GROUPS.map((group) => (
                    <React.Fragment key={group.category}>
                      <tr className="bg-gray-100 font-bold border-t border-b border-black">
                        <td colSpan={15} className="p-1 pl-2">
                          {group.category}
                        </td>
                      </tr>
                      {group.items.map((item) => {
                        const row = corrMatrix[item.code] || {};
                        return (
                          <tr key={item.code} className="border-b border-gray-400 last:border-b-black">
                            <td className="p-1 pl-3 border-r border-black">
                              <span className="font-semibold mr-1">{item.displayCode}</span>
                              {item.label}
                            </td>
                            {DAYS_OF_WEEK.map((day) => {
                              const isYes = row[day.key] === true;
                              return (
                                <React.Fragment key={day.key}>
                                  <td className="p-0.5 text-center border-r border-black font-bold font-mono">
                                    {isYes ? "✓" : ""}
                                  </td>
                                  <td className="p-0.5 text-center border-r border-black last:border-r-0 font-bold font-mono text-gray-500">
                                    {!isYes ? "✓" : ""}
                                  </td>
                                </React.Fragment>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>

              <div className="mt-4 text-[10px] space-y-2">
                <div className="flex items-baseline">
                  <span className="font-bold mr-2">Remark:</span>
                  <span className="border-b border-dotted border-black flex-1 pb-1">
                    {report.correspondenceRemark || ""}
                  </span>
                </div>
                <div className="text-[9.5px] italic font-semibold text-gray-800">
                  Note: The Letters shall be attached
                </div>
              </div>
            </div>

            <SignaturesBlock />
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// MODAL 3: STATUS WORKFLOW & SIGNING MODAL
// =========================================================================
export function SignCadReportModal({
  isOpen,
  onClose,
  report,
  targetStatus,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  report: any;
  targetStatus: "SUBMITTED" | "CHECKED" | "APPROVED";
  onSuccess?: () => void;
}) {
  const [signerName, setSignerName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (targetStatus === "SUBMITTED") {
      setSignerName(report?.preparedBy || "Site Contract Engineer");
    } else if (targetStatus === "CHECKED") {
      setSignerName(report?.checkedBy || "Project Manager");
    } else if (targetStatus === "APPROVED") {
      setSignerName(report?.approvedBy || "CAD Department Head");
    }
  }, [targetStatus, report]);

  if (!isOpen || !report) return null;

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signerName.trim()) {
      setErrorMsg("Signer name is required");
      return;
    }
    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const res = await transitionCadReportStatus(report.id, targetStatus, signerName.trim());
      if (!res.success) {
        setErrorMsg(res.error || "Failed to sign report");
      } else {
        onSuccess?.();
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to sign report");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusTitle = () => {
    if (targetStatus === "SUBMITTED") return "Submit Weekly Report (OF/TNT/CAD/01)";
    if (targetStatus === "CHECKED") return "Check & Endorse Weekly Report";
    return "Approve & Seal Weekly Follow-up Dossier";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-300" />
            <h3 className="text-sm font-bold">{getStatusTitle()}</h3>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSign} className="p-5 space-y-4 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Report №:</span>
              <span className="font-mono font-bold text-slate-800">{report.reportNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Project:</span>
              <span className="font-medium text-slate-800">{report.projectName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Target State:</span>
              <span className="font-bold text-emerald-700">{targetStatus}</span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Signer Name & Designation *
            </label>
            <input
              type="text"
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              required
              className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold disabled:opacity-50"
            >
              {isSubmitting ? "Processing..." : `Confirm ${targetStatus}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================================================================
// MODAL 4: DELETE CONFIRMATION MODAL
// =========================================================================
export function DeleteCadReportModal({
  isOpen,
  onClose,
  report,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  report: any;
  onSuccess?: () => void;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen || !report) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorMsg("");
    try {
      const res = await deleteCadWeeklyReport(report.id);
      if (!res.success) {
        setErrorMsg(res.error || "Failed to delete");
      } else {
        onSuccess?.();
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to delete");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full border border-slate-200 overflow-hidden">
        <div className="bg-rose-700 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trash2 className="w-4 h-4" />
            <h3 className="text-sm font-bold">Delete Weekly Report</h3>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <p className="text-slate-600">
            Are you sure you want to permanently delete report{" "}
            <strong className="text-slate-900">{report.reportNo}</strong>? This action cannot be undone.
          </p>

          {errorMsg && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold disabled:opacity-50"
            >
              {isDeleting ? "Deleting..." : "Confirm Delete"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// MODAL 5: ESCALATE WEEKLY EVENT TO FORMAL NOTICE OF CLAIM (FIDIC 20.1)
// =========================================================================
export function EscalateToClaimModal({
  isOpen,
  onClose,
  report,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  report: any;
  onSuccess?: (claim: any) => void;
}) {
  const events: ClaimEventItem[] = Array.isArray(report?.claimEvents) ? report.claimEvents : [];
  const [selectedEventIndex, setSelectedEventIndex] = useState(0);

  const [claimTitle, setClaimTitle] = useState("");
  const [claimCategory, setClaimCategory] = useState("LATE_DRAWINGS_INSTRUCTIONS");
  const [eotDaysClaimed, setEotDaysClaimed] = useState<number>(0);
  const [financialAmountClaimed, setFinancialAmountClaimed] = useState<number>(0);
  const [noticeRef, setNoticeRef] = useState("");
  const [justification, setJustification] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const mapIssueCategory = (issueNo: string) => {
    if (issueNo.startsWith("1.")) return "LATE_DRAWINGS_INSTRUCTIONS";
    if (issueNo.startsWith("2.")) return "VARIATION_IMPACT";
    if (issueNo === "3.1") return "ADVERSE_WEATHER";
    if (issueNo === "3.2") return "LATE_DRAWINGS_INSTRUCTIONS";
    if (issueNo === "3.3") return "FORCE_MAJEURE";
    if (issueNo === "3.4") return "RIGHT_OF_WAY_DELAY";
    return "EMPLOYER_SUSPENSION";
  };

  useEffect(() => {
    if (events.length > 0 && events[selectedEventIndex]) {
      const evt = events[selectedEventIndex];
      setClaimTitle(`EOT & Standby Cost Claim - ${evt.description.slice(0, 70)}...`);
      setClaimCategory(mapIssueCategory(evt.issueNo));
      setNoticeRef(evt.remark || "");
      setJustification(
        `Pursuant to FIDIC Red Book 1999 Sub-Clause 20.1 and 8.4, the Contractor hereby gives formal notice of claim for event encountered on ${evt.date}. Cause: ${evt.description}. Site Impact: ${evt.effect}. Mitigation: ${evt.actionTaken}.`
      );
    }
  }, [selectedEventIndex, report]);

  if (!isOpen || !report) return null;

  const currentEvent = events[selectedEventIndex];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimTitle.trim() || !justification.trim()) {
      setErrorMsg("Claim Title and Justification are required.");
      return;
    }
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const res = await escalateCadEventToClaim({
        reportId: report.id,
        eventIndex: selectedEventIndex,
        claimTitle: claimTitle.trim(),
        claimCategory,
        eotDaysClaimed: Number(eotDaysClaimed) || 0,
        financialAmountClaimed: Number(financialAmountClaimed) || 0,
        justification: justification.trim(),
        noticeRef: noticeRef.trim() || undefined,
      });

      if (!res.success) {
        setErrorMsg(res.error || "Failed to escalate claim");
      } else {
        onSuccess?.(res.claim);
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to escalate claim");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-700 via-amber-800 to-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/10 ring-1 ring-white/20">
              <Gavel className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono tracking-widest bg-amber-500/30 text-amber-200 px-2 py-0.5 rounded font-bold uppercase">
                  FIDIC Red Book Sub-Clause 20.1 & 8.4
                </span>
                <span className="text-[11px] text-amber-200/80">Statutory Notice of Claim</span>
              </div>
              <h2 className="text-base font-bold">
                Escalate Weekly Event to Formal Notice of Claim
              </h2>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-xs flex-1">
          {events.length === 0 ? (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-center">
              <AlertTriangle className="w-6 h-6 mx-auto mb-1 text-amber-600" />
              <p className="font-bold">No Claim Events Logged on Page 02</p>
              <p className="text-[11px] text-amber-700 mt-1">
                Please edit this weekly report and add at least one detailed event row on Page 02 before escalating to a formal claim.
              </p>
            </div>
          ) : (
            <>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">Select Event to Escalate:</span>
                  <span className="text-[11px] text-slate-500">
                    Source: {report.reportNo} (Issue 1)
                  </span>
                </div>
                <select
                  value={selectedEventIndex}
                  onChange={(e) => setSelectedEventIndex(Number(e.target.value))}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2 bg-white text-slate-900 font-semibold"
                >
                  {events.map((evt, idx) => (
                    <option key={idx} value={idx}>
                      Event #{idx + 1} ({evt.issueNo}) • {evt.date} • {evt.description.slice(0, 60)}...
                    </option>
                  ))}
                </select>

                {currentEvent && (
                  <div className="text-[11px] bg-white p-2.5 rounded border border-slate-200 space-y-1 text-slate-700">
                    <div><strong>Cause:</strong> {currentEvent.description}</div>
                    <div><strong>Effect on Progress:</strong> {currentEvent.effect}</div>
                    <div><strong>Site Action Taken:</strong> {currentEvent.actionTaken}</div>
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Formal Claim Title *
                  </label>
                  <input
                    type="text"
                    value={claimTitle}
                    onChange={(e) => setClaimTitle(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Claim Category *
                  </label>
                  <select
                    value={claimCategory}
                    onChange={(e) => setClaimCategory(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900 focus:ring-amber-500 font-semibold"
                  >
                    <option value="LATE_DRAWINGS_INSTRUCTIONS">Late Drawings / Instructions (Cl. 1.9 / 3.3)</option>
                    <option value="VARIATION_IMPACT">Variation Order / Scope Change (Cl. 13)</option>
                    <option value="ADVERSE_WEATHER">Exceptionally Adverse Weather (Cl. 8.4(d))</option>
                    <option value="RIGHT_OF_WAY_DELAY">Delayed Site Possession / RoW Obstruction (Cl. 2.1)</option>
                    <option value="EMPLOYER_SUSPENSION">Suspension of Works by Employer (Cl. 8.8)</option>
                    <option value="FORCE_MAJEURE">Force Majeure Event (Cl. 19)</option>
                    <option value="PRICE_ADJUSTMENT">Price Escalation / Market Shock (Cl. 13.8)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Formal Notice Ref (Letter №)
                  </label>
                  <input
                    type="text"
                    value={noticeRef}
                    onChange={(e) => setNoticeRef(e.target.value)}
                    placeholder="e.g. TNT/ERA/MOD/2026/089"
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Estimated EOT Days Claimed
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={eotDaysClaimed}
                    onChange={(e) => setEotDaysClaimed(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Estimated Financial Quantum (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={financialAmountClaimed}
                    onChange={(e) => setFinancialAmountClaimed(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900 focus:ring-amber-500 font-mono"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Contractual Justification & Substantive Grounds *
                  </label>
                  <textarea
                    rows={3}
                    value={justification}
                    onChange={(e) => setJustification(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-900 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Contemporary Proof Citation Banner */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1 text-[11px] text-amber-900">
                <span className="font-bold flex items-center gap-1 text-amber-950">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                  Automatic Contemporary Records Citation (FIDIC 20.1):
                </span>
                <p className="italic text-slate-700 bg-white/70 p-2 rounded border border-amber-200/60 font-mono text-[10px]">
                  Official Form Model OF/TNT/CAD/01 ({report.reportNo}, Issue 1, Page 02 Event #{currentEvent?.issueNo || "1.1"}) recorded on {currentEvent?.date || report.weekStartDate}.
                </p>
              </div>
            </>
          )}

          {/* Footer buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || events.length === 0}
              className="px-5 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white rounded-lg font-bold shadow disabled:opacity-50 flex items-center gap-1.5"
            >
              {isSubmitting ? (
                "Submitting Notice..."
              ) : (
                <>
                  <Gavel className="w-4 h-4" />
                  File Notice of Claim (Cl. 20.1)
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
