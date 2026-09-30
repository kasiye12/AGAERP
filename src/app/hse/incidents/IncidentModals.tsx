"use client";

import React, { useState } from "react";
import {
  Plus,
  AlertTriangle,
  FileCheck2,
  Trash2,
  X,
  Loader2,
  ShieldAlert,
  Building,
  User,
  Calendar,
  Clock,
  HeartPulse,
  Scale,
  Send,
  CheckCircle2,
} from "lucide-react";
import {
  recordSafetyIncident,
  updateInvestigationStatus,
  recordMoLSANotification,
  deleteSafetyIncident,
} from "./actions";
import {
  INCIDENT_SEVERITY_LEVELS,
  INJURY_NATURE_CATEGORIES,
  BODY_PARTS_AFFECTED,
  IMMEDIATE_CAUSES,
  ROOT_CAUSES,
  calculateStatutoryIncidentCompensation,
} from "@/lib/statutorySafety";

export interface IncidentEmployeeOption {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  nameAmharic?: string | null;
  department: string;
  position: string;
  basicSalary: number;
  projectId?: string | null;
}

export interface IncidentProjectOption {
  id: string;
  name: string;
  code: string;
}

export function LogIncidentModal({
  employees,
  projects,
}: {
  employees: IncidentEmployeeOption[];
  projects: IncidentProjectOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state for dynamic statutory computation
  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id || "");
  const [severity, setSeverity] = useState<string>("FIRST_AID");
  const [disabilityPercent, setDisabilityPercent] = useState<number>(0);
  const [lostWorkDays, setLostWorkDays] = useState<number>(0);

  const selectedEmployee = employees.find((e) => e.id === selectedEmpId) || employees[0];
  const basicSalary = selectedEmployee ? selectedEmployee.basicSalary : 15000;

  const liveComp = calculateStatutoryIncidentCompensation(
    basicSalary,
    severity,
    disabilityPercent,
    lostWorkDays
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await recordSafetyIncident(formData);

    if (res.success) {
      setIsOpen(false);
    } else {
      setError(res.message || "Failed to record incident.");
    }
    setLoading(false);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>Log Site Incident (Model SAF-01)</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
          <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-red-50 dark:bg-red-950/40">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-red-600 text-white rounded-lg">
                  <ShieldAlert className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Statutory Site Incident &amp; Accident Intake (Model SAF-01)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                    የሥራ ላይ አደጋ እና ጉዳት መመዝገቢያ ሰነድ (አዋጅ ቁጥር 1156/2019 ክፍል 7)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              {error && (
                <div className="p-3 bg-red-100 border border-red-300 text-red-800 rounded-lg">
                  {error}
                </div>
              )}

              {/* SECTION 1: INJURED EMPLOYEE & PROJECT */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Injured Employee (የተጎዳው ሠራተኛ) *
                  </label>
                  <select
                    name="employeeId"
                    value={selectedEmpId}
                    onChange={(e) => setSelectedEmpId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-medium"
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.employeeCode} - {emp.firstName} {emp.lastName} ({emp.department} - {emp.position})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Project Site / Location (የግንባታ ፕሮጀክት)
                  </label>
                  <select
                    name="projectId"
                    defaultValue={selectedEmployee?.projectId || ""}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-medium"
                  >
                    <option value="">-- Enterprise General / Yard Operations --</option>
                    {projects.map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.code} - {proj.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* SECTION 2: TIMING & OCCURRENCE LOCATION */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Date (Gregorian) *
                  </label>
                  <input
                    type="date"
                    name="incidentDate"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Date (Ethiopian) *
                  </label>
                  <input
                    type="text"
                    name="incidentDateEth"
                    defaultValue="18/01/2016 ዓ.ም"
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-serif"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Time of Day
                  </label>
                  <input
                    type="text"
                    name="timeOfDay"
                    defaultValue="10:30 AM"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Shift Type
                  </label>
                  <select
                    name="shiftType"
                    defaultValue="DAY"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    <option value="DAY">Day Shift (08:00 - 17:00)</option>
                    <option value="NIGHT">Night Shift (20:00 - 05:00)</option>
                    <option value="OVERTIME">Overtime Shift</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Exact Incident Location (የተከሰተበት ትክክለኛ ቦታ) *
                </label>
                <input
                  type="text"
                  name="exactLocation"
                  placeholder="e.g. Pier 3 Scaffolding Elevation +14.5m, Central Girder Assembly"
                  required
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>

              {/* SECTION 3: SEVERITY, NATURE & BODY PART */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Severity Degree (የአደጋው ክብደት) *
                  </label>
                  <select
                    name="severity"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold"
                  >
                    {Object.values(INCIDENT_SEVERITY_LEVELS).map((lvl) => (
                      <option key={lvl.code} value={lvl.code}>
                        {lvl.nameEn} ({lvl.nameAm})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nature of Injury (የጉዳቱ ዓይነት)
                  </label>
                  <select
                    name="injuryNature"
                    defaultValue="NONE_NEAR_MISS"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    {Object.entries(INJURY_NATURE_CATEGORIES).map(([code, def]) => (
                      <option key={code} value={code}>
                        {def.nameEn} ({def.nameAm})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Body Part Affected (የተጎዳው የሰውነት ክፍል)
                  </label>
                  <select
                    name="bodyPartAffected"
                    defaultValue="NONE"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    {Object.entries(BODY_PARTS_AFFECTED).map(([code, def]) => (
                      <option key={code} value={code}>
                        {def.nameEn} ({def.nameAm})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* SECTION 4: NARRATIVE, IMMEDIATE & ROOT CAUSES */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Incident Description &amp; Chronology (የአደጋው ዝርዝር ሁኔታ) *
                </label>
                <textarea
                  name="incidentDescription"
                  rows={2}
                  placeholder="Provide precise chronological account of what occurred, sequence of work, equipment involved, and immediate aftermath..."
                  required
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Immediate Cause (ቀጥተኛ መንስኤ)
                  </label>
                  <select
                    name="immediateCauses"
                    defaultValue="UNSAFE_ACT"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    {Object.entries(IMMEDIATE_CAUSES).map(([code, def]) => (
                      <option key={code} value={code}>
                        {def.nameEn} ({def.nameAm})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Root / Systemic Cause (መሰረታዊ መንስኤ)
                  </label>
                  <select
                    name="rootCauses"
                    defaultValue="SUPERVISORY_LAPSE"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    {Object.entries(ROOT_CAUSES).map(([code, def]) => (
                      <option key={code} value={code}>
                        {def.nameEn} ({def.nameAm})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* SECTION 5: MEDICAL EVALUATION & COMPENSATION TELEMETRY */}
              <div className="p-3 bg-red-50/60 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-900/60 space-y-2">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <HeartPulse className="w-4 h-4 text-red-600" />
                  <span>Medical Treatment &amp; Statutory Compensation Telemetry (Articles 102 &amp; 107–109)</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                      Treating Hospital / Clinic
                    </label>
                    <input
                      type="text"
                      name="treatingHospital"
                      placeholder="e.g. Yekatit 12 Hospital Medical College"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                      Attending Physician &amp; Cert No.
                    </label>
                    <input
                      type="text"
                      name="medicalCertificateNo"
                      placeholder="e.g. MC-YK-2024-8841"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                      Attending Physician Name
                    </label>
                    <input
                      type="text"
                      name="attendingPhysician"
                      placeholder="e.g. Dr. Daniel Bekele"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                      Lost Work Days (የጠፉ የስራ ቀናት)
                    </label>
                    <input
                      type="number"
                      name="lostWorkDays"
                      min={0}
                      value={lostWorkDays}
                      onChange={(e) => setLostWorkDays(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-0.5">
                      Medical Board Disability % (የአካል ጉዳት መጠን %)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={100}
                      name="disabilityPercentage"
                      value={disabilityPercent}
                      onChange={(e) => setDisabilityPercent(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-mono font-bold"
                    />
                  </div>

                  <div className="p-2 bg-white dark:bg-slate-800 rounded border border-red-200 dark:border-red-800">
                    <span className="block text-[10px] text-slate-500 font-sans uppercase">Statutory Compensation:</span>
                    <span className="font-mono font-black text-red-700 dark:text-red-400 text-sm">
                      ETB {liveComp.totalEstimatedLiability.toLocaleString()}
                    </span>
                    <span className="block text-[9px] text-slate-400 truncate font-mono">
                      {liveComp.legalArticle}
                    </span>
                  </div>
                </div>
              </div>

              {/* SECTION 6: CORRECTIVE ACTIONS & SIGN-OFF NAMES */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Immediate Corrective Actions Enforced *
                  </label>
                  <textarea
                    name="correctiveActions"
                    rows={2}
                    defaultValue="Suspended overhead work immediately; cordoned off danger zone with barricade tape."
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Long-term Preventative Measures *
                  </label>
                  <textarea
                    name="preventativeMeasures"
                    rows={2}
                    defaultValue="Conducted mandatory tool-box retraining for all scaffolding riggers; reinforced secondary safety harness tethering."
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Site Safety Officer Name *
                  </label>
                  <input
                    type="text"
                    name="safetyOfficerName"
                    defaultValue="Inspector Dawit Alemayehu"
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Resident Project Engineer Name *
                  </label>
                  <input
                    type="text"
                    name="residentEngineerName"
                    defaultValue="Eng. Michael Tadesse"
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 px-5 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-bold rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldAlert className="w-4 h-4" />}
                  <span>Save &amp; Generate Model SAF-01</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function InvestigationActionModal({
  incidentId,
  incidentNo,
  currentStatus,
}: {
  incidentId: string;
  incidentNo: string;
  currentStatus: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<any>(currentStatus);
  const [correctiveActions, setCorrectiveActions] = useState("");
  const [preventativeMeasures, setPreventativeMeasures] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await updateInvestigationStatus(
      incidentId,
      status,
      correctiveActions || undefined,
      preventativeMeasures || undefined
    );
    setLoading(false);
    setIsOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 rounded-md border border-blue-200 dark:border-blue-800 transition-colors"
      >
        Update Status
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                Update OSH Investigation Status ({incidentNo})
              </h4>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">New Workflow Stage</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg"
                >
                  <option value="REPORTED">REPORTED (Initial Notification)</option>
                  <option value="UNDER_INVESTIGATION">UNDER_INVESTIGATION (Technical Inspection)</option>
                  <option value="CORRECTIVE_ACTIONS_ENFORCED">CORRECTIVE_ACTIONS_ENFORCED (Measures Implemented)</option>
                  <option value="CLOSED_CERTIFIED">CLOSED_CERTIFIED (Fully Signed &amp; Audited)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Updated Corrective Actions (Optional)</label>
                <textarea
                  value={correctiveActions}
                  onChange={(e) => setCorrectiveActions(e.target.value)}
                  rows={2}
                  placeholder="Record additional corrective measures enforced on site..."
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 bg-blue-700 text-white font-bold rounded-lg hover:bg-blue-800 disabled:opacity-50"
                >
                  {loading ? "Updating..." : "Commit Status"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function MoLSANoticeButton({
  incidentId,
  incidentNo,
  molsaNotified,
  molsaReferenceNo,
}: {
  incidentId: string;
  incidentNo: string;
  molsaNotified: boolean;
  molsaReferenceNo?: string | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refNo, setRefNo] = useState(molsaReferenceNo || `MOLS/OSH/2016/${incidentNo.replace("SAF-", "")}`);
  const [noticeDate, setNoticeDate] = useState(new Date().toISOString().split("T")[0]);

  if (molsaNotified) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
        <span>MoLS Filed: {molsaReferenceNo}</span>
      </span>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await recordMoLSANotification(incidentId, refNo, noticeDate);
    setLoading(false);
    setIsOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 rounded-md border border-amber-300 dark:border-amber-700 transition-colors"
      >
        <Send className="w-3 h-3 text-amber-700" />
        <span>Lodge MoLS Notice (Art. 110)</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  Statutory MoLS Notification Registration
                </h4>
                <p className="text-[11px] text-slate-500 font-serif">
                  የሥራና ክህሎት ሚኒስቴር ይፋዊ ማሳወቂያ መዝገብ (አንቀጽ 110)
                </p>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 rounded-lg text-amber-800 dark:text-amber-200 text-[11px]">
                Under Proclamation 1156/2019 Article 110, employers must report disabling occupational injuries within 30 days of occurrence.
              </div>

              <div>
                <label className="block font-semibold mb-1">Ministry Filing Reference No. *</label>
                <input
                  type="text"
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Notice Lodged Date *</label>
                <input
                  type="date"
                  value={noticeDate}
                  onChange={(e) => setNoticeDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 bg-amber-700 text-white font-bold rounded-lg hover:bg-amber-800 disabled:opacity-50"
                >
                  {loading ? "Registering..." : "Certify Statutory Notice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteIncidentButton({
  incidentId,
  incidentNo,
}: {
  incidentId: string;
  incidentNo: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete incident ${incidentNo}? This action is irreversible.`)) {
      setLoading(true);
      await deleteSafetyIncident(incidentId);
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
      title="Delete Incident Record"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
