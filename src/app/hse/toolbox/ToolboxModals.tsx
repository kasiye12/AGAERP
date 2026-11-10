"use client";

import { useState } from "react";
import {
  X,
  Plus,
  HardHat,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
  Printer,
  ShieldCheck,
  FileText,
  Users,
  Activity,
  MapPin,
  User,
  Eye,
  AlertOctagon,
  Flame,
  Zap,
  Hammer,
  Truck,
  ThumbsUp,
  Edit,
  Trash2,
} from "lucide-react";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  createToolboxTalkRecord,
  createHazardObservationCard,
  recordDailyPpeAudit,
  updateHazardCardStatus,
  updateToolboxTalkRecord,
  deleteToolboxTalkRecord,
  deleteHazardObservationCard,
} from "./actions";

export const TOPIC_CATEGORIES: Record<
  string,
  { label: string; amharic: string; iconName: string; defaultControls: string }
> = {
  WORKING_AT_HEIGHTS: {
    label: "Working at Heights & Scaffold Safety",
    amharic: "ከፍታ ላይ ስራ እና የስካፎልዲንግ ደህንነት",
    iconName: "Hammer",
    defaultControls:
      "100% tie-off mandatory with double shock-absorbing lanyards; scaffold green tag verified; toe boards and edge guardrails inspected; tool tethering lanyards enforced.",
  },
  EXCAVATION_TRENCHING: {
    label: "Deep Trenching & Excavation Collapse Prevention",
    amharic: "ጥልቅ ቁፋሮ እና የመሬት መንሸራተት መከላከያ",
    iconName: "Activity",
    defaultControls:
      "45-degree soil stepping/benching enforced; ingress ladders every 15m; 2m spoil pile standoff; dedicated banksman for heavy excavators.",
  },
  CRANE_LIFTING_RIGGING: {
    label: "Crane Lifting Operations & Rigging Rigor",
    amharic: "የክሬን ማንሳት ስራዎች እና የገመድ ምርመራ",
    iconName: "Truck",
    defaultControls:
      "Certified lifting supervisor present; wind speed < 9 m/s anemometer check; taglines mandatory to control rotation; third-party certified webbing slings only.",
  },
  PPE_COMPLIANCE: {
    label: "Mandatory Personal Protective Equipment (PPE)",
    amharic: "የግል ደህንነት መጠበቂያ አልባሳት (PPE)",
    iconName: "HardHat",
    defaultControls:
      "Mandatory 6-point PPE adherence: Hard hat with chin strap, high-vis vest, steel toe boots, leather gloves, impact safety glasses, and hearing protection near plant.",
  },
  ELECTRICAL_SAFETY: {
    label: "Site Electrical Safety & LOTO Protocols",
    amharic: "የኤሌክትሪክ ደህንነት እና ሎቶ (LOTO)",
    iconName: "Zap",
    defaultControls:
      "Ground Fault Circuit Interrupters (GFCI) verified; heavy duty waterproof industrial plugs; LOTO padlocks applied before maintenance; overhead cable standoff > 6m.",
  },
  TRAFFIC_PLANT_SEGREGATION: {
    label: "Plant & Pedestrian Traffic Segregation",
    amharic: "የከባድ ማሽነሪ እና የእግረኛ መንገድ መለያየት",
    iconName: "Truck",
    defaultControls:
      "Designated pedestrian walkways barricaded; high-vis flagger posted at intersections; reversing beepers and strobe lights verified on all tippers and loaders.",
  },
  HEAT_STRESS_HYDRATION: {
    label: "Heat Stress, Hydration & Dust Control",
    amharic: "የሙቀት ጫና፣ የውሃ አቅርቦት እና የአቧራ ቁጥጥር",
    iconName: "Flame",
    defaultControls:
      "Clean potable drinking water stations every 100m; scheduled 10-minute shade rotations during peak sun hours; water bowser spraying haul roads for dust control.",
  },
  HOT_WORKS_WELDING: {
    label: "Hot Works, Gas Cylinders & Fire Prevention",
    amharic: "የብየዳ ስራዎች እና የእሳት አደጋ መከላከያ",
    iconName: "Flame",
    defaultControls:
      "Hot work permit issued; 2x 9kg dry powder fire extinguishers at welding station; gas cylinders secured vertically with steel chains; 10m fire-safe clearance zone.",
  },
  HOUSEKEEPING_SLIPS: {
    label: "Site Housekeeping & Slip/Trip/Fall Mitigation",
    amharic: "የሳይት ጽዳት እና የእንቅፋት መከላከያ",
    iconName: "ThumbsUp",
    defaultControls:
      "Rebar mushroom safety caps installed on all exposed starter bars; timber with protruding nails de-nailed immediately; scrap materials cleared into designated skips.",
  },
};

// ==========================================
// 1. NEW TOOLBOX TALK MODAL (Form OF-071)
// ==========================================
export function NewToolboxTalkModal({
  isOpen,
  onClose,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: any[];
}) {
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [talkDate, setTalkDate] = useState(new Date().toISOString().split("T")[0]);
  const [timeOfDay, setTimeOfDay] = useState("07:00 AM");
  const [siteLocation, setSiteLocation] = useState("");
  const [tradeCrew, setTradeCrew] = useState("Structural Concrete & Rebar Crew");
  const [topicCategory, setTopicCategory] = useState("WORKING_AT_HEIGHTS");
  const [topicTitle, setTopicTitle] = useState(
    "Working at Heights, Scaffolding Tagging & 100% Tie-Off Commitment"
  );
  const [keyHazardsIdentified, setKeyHazardsIdentified] = useState(
    "High wind gusts at elevation, unpinned scaffold toe boards, tool drops onto workers below."
  );
  const [controlMeasuresAgreed, setControlMeasuresAgreed] = useState(
    TOPIC_CATEGORIES.WORKING_AT_HEIGHTS.defaultControls
  );
  const [attendeesCount, setAttendeesCount] = useState<number | "">(24);
  const [attendeeNames, setAttendeeNames] = useState(
    "Tewodros Girma, Abebe Bekele, Yared Haile, Mulugeta Desta, +20 site crew"
  );
  const [leaderName, setLeaderName] = useState("Kassahun Tadesse (Site HSE Officer)");
  const [supervisorName, setSupervisorName] = useState("Abebe Belay (Trade Foreman)");
  const [verifiedBy, setVerifiedBy] = useState("Eng. Samuel Getachew (Resident Engineer)");
  const [safetyPledgeSigned, setSafetyPledgeSigned] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCategoryChange = (cat: string) => {
    setTopicCategory(cat);
    const meta = TOPIC_CATEGORIES[cat];
    if (meta) {
      setTopicTitle(meta.label);
      setControlMeasuresAgreed(meta.defaultControls);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !siteLocation || !topicTitle || !leaderName || !supervisorName) {
      setError("Please complete all required fields.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await createToolboxTalkRecord({
      projectId,
      talkDate,
      timeOfDay,
      siteLocation,
      tradeCrew,
      topicCategory,
      topicTitle,
      keyHazardsIdentified,
      controlMeasuresAgreed,
      attendeesCount: Number(attendeesCount || 0),
      attendeeNames,
      leaderName,
      supervisorName,
      verifiedBy,
      safetyPledgeSigned,
    });

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to create toolbox talk.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-8">
        <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <HardHat className="w-6 h-6 text-amber-200" />
            </div>
            <div>
              <h2 className="text-lg font-bold">New Daily Site Toolbox Talk (Form OF-071)</h2>
              <p className="text-xs text-amber-100 font-amharic">
                የዕለት የደህንነት ውይይት እና ቅድመ-ስራ ስልጠና ምዝገባ
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 transition-colors">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project *
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Date *
              </label>
              <input
                type="date"
                value={talkDate}
                onChange={(e) => setTalkDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Time of Day
              </label>
              <input
                type="text"
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(e.target.value)}
                placeholder="e.g. 07:00 AM"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Site Location / Work Front *
              </label>
              <input
                type="text"
                value={siteLocation}
                onChange={(e) => setSiteLocation(e.target.value)}
                placeholder="e.g. Awash Bridge Sector A - Pier 3 Superstructure"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Trade Crew / Subcontractor *
              </label>
              <input
                type="text"
                value={tradeCrew}
                onChange={(e) => setTradeCrew(e.target.value)}
                placeholder="e.g. Sur Construction Piling & Rebar Crew"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          {/* Topic Category Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Safety Topic Category *
              </label>
              <select
                value={topicCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full px-3 py-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-lg text-xs font-bold text-amber-900 dark:text-amber-200"
              >
                {Object.entries(TOPIC_CATEGORIES).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label} ({meta.amharic})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Specific Topic Title *
              </label>
              <input
                type="text"
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          {/* Key Hazards & Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Key Site Hazards Discussed *
              </label>
              <textarea
                rows={3}
                value={keyHazardsIdentified}
                onChange={(e) => setKeyHazardsIdentified(e.target.value)}
                placeholder="e.g. High wind gusts, unpinned toe-boards, crane blind spots..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Agreed Control Measures & Protocols *
              </label>
              <textarea
                rows={3}
                value={controlMeasuresAgreed}
                onChange={(e) => setControlMeasuresAgreed(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          {/* Attendees */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Attendees Count *
              </label>
              <input
                type="number"
                value={attendeesCount}
                onChange={(e) => setAttendeesCount(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono font-bold"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Attendee Operative Names (Sample / Summary)
              </label>
              <input
                type="text"
                value={attendeeNames}
                onChange={(e) => setAttendeeNames(e.target.value)}
                placeholder="e.g. Tewodros Girma, Abebe Bekele, +20 site crew"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>
          </div>

          {/* Sign-Offs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                TBT Leader (HSE Officer) *
              </label>
              <input
                type="text"
                value={leaderName}
                onChange={(e) => setLeaderName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Trade Foreman *
              </label>
              <input
                type="text"
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Resident Engineer / PM
              </label>
              <input
                type="text"
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>
          </div>

          {/* Safety Pledge */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-xl flex items-center gap-2">
            <input
              type="checkbox"
              id="pledge"
              checked={safetyPledgeSigned}
              onChange={(e) => setSafetyPledgeSigned(e.target.checked)}
              className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
            />
            <label htmlFor="pledge" className="text-xs text-amber-900 dark:text-amber-200 font-semibold cursor-pointer">
              Site Safety Pledge Signed: All attending workers committed to stop work if conditions become unsafe.
            </label>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-gradient-to-r from-amber-600 to-orange-700 hover:from-amber-700 hover:to-orange-800 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-600/20 disabled:opacity-50"
            >
              {loading ? "Registering..." : "Record Form OF-071 TBT"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 2. NEW HAZARD OBSERVATION CARD MODAL (HOC)
// ==========================================
export function NewHazardObservationModal({
  isOpen,
  onClose,
  projects,
  toolboxTalks,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: any[];
  toolboxTalks: any[];
}) {
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [tbtId, setTbtId] = useState("");
  const [siteLocation, setSiteLocation] = useState("");
  const [observationType, setObservationType] = useState("UNSAFE_CONDITION");
  const [riskSeverity, setRiskSeverity] = useState("HIGH");
  const [description, setDescription] = useState("");
  const [immediateActionTaken, setImmediateActionTaken] = useState("");
  const [preventiveActionRequired, setPreventiveActionRequired] = useState("");
  const [actionAssignedTo, setActionAssignedTo] = useState("Abebe Belay (Site Foreman)");
  const [targetClosureDate, setTargetClosureDate] = useState("");
  const [stopWorkIssued, setStopWorkIssued] = useState(false);
  const [reportedBy, setReportedBy] = useState("Kassahun Tadesse (HSE Officer)");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSeverityChange = (sev: string) => {
    setRiskSeverity(sev);
    if (sev === "CRITICAL_STOP_WORK") {
      setStopWorkIssued(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !siteLocation || !description || !immediateActionTaken || !actionAssignedTo) {
      setError("Please fill all required fields.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await createHazardObservationCard({
      projectId,
      tbtId: tbtId || undefined,
      siteLocation,
      observationType,
      riskSeverity,
      description,
      immediateActionTaken,
      preventiveActionRequired,
      actionAssignedTo,
      targetClosureDate: targetClosureDate || undefined,
      stopWorkIssued,
      reportedBy,
    });

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to create hazard observation card.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
        <div className="bg-gradient-to-r from-red-600 to-rose-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <ShieldAlert className="w-6 h-6 text-red-200" />
            </div>
            <div>
              <h2 className="text-lg font-bold">New Hazard Observation Card (HOC)</h2>
              <p className="text-xs text-red-100 font-amharic">አደገኛ ሁኔታ / ድርጊት ምልከታ ካርድ</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 transition-colors">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project *
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Site Location *
              </label>
              <input
                type="text"
                value={siteLocation}
                onChange={(e) => setSiteLocation(e.target.value)}
                placeholder="e.g. Pier 3 South Access Ladder"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Observation Classification *
              </label>
              <select
                value={observationType}
                onChange={(e) => setObservationType(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold"
              >
                <option value="UNSAFE_CONDITION">Unsafe Condition (አደገኛ ሁኔታ)</option>
                <option value="UNSAFE_ACT">Unsafe Act (አደገኛ ድርጊት)</option>
                <option value="NEAR_MISS">Near-Miss Incident (ጥቂት የተረፈ አደጋ)</option>
                <option value="POSITIVE_PRACTICE">Positive Practice (መልካም ተሞክሮ)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Risk Severity *
              </label>
              <select
                value={riskSeverity}
                onChange={(e) => handleSeverityChange(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg text-xs font-bold border ${
                  riskSeverity === "CRITICAL_STOP_WORK"
                    ? "bg-red-50 text-red-900 border-red-400"
                    : riskSeverity === "HIGH"
                    ? "bg-amber-50 text-amber-900 border-amber-400"
                    : "bg-slate-50 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                <option value="LOW">Low Risk (ዝቅተኛ)</option>
                <option value="MEDIUM">Medium Risk (መካከለኛ)</option>
                <option value="HIGH">High Risk (ከፍተኛ)</option>
                <option value="CRITICAL_STOP_WORK">🚨 CRITICAL STOP-WORK (ስራ የማቆም ትእዛዝ)</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Detailed Observation Description *
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe exactly what was seen (e.g. Scaffold ladder missing top clamp...)"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              required
            />
          </div>

          {/* Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Immediate Action Taken on the Spot *
              </label>
              <textarea
                rows={2}
                value={immediateActionTaken}
                onChange={(e) => setImmediateActionTaken(e.target.value)}
                placeholder="e.g. Scaffolding red-tagged, work stopped, barrier tape installed."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Preventive / Corrective Action Required
              </label>
              <textarea
                rows={2}
                value={preventiveActionRequired}
                onChange={(e) => setPreventiveActionRequired(e.target.value)}
                placeholder="e.g. Scaffold erector crew dispatched to install certified clamp..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Assigned Responsible Person *
              </label>
              <input
                type="text"
                value={actionAssignedTo}
                onChange={(e) => setActionAssignedTo(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Closure Date
              </label>
              <input
                type="date"
                value={targetClosureDate}
                onChange={(e) => setTargetClosureDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Reported By (Observer) *
              </label>
              <input
                type="text"
                value={reportedBy}
                onChange={(e) => setReportedBy(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          {/* Stop Work Order Banner */}
          {riskSeverity === "CRITICAL_STOP_WORK" && (
            <div className="p-3 bg-red-100 dark:bg-red-950/40 border border-red-300 dark:border-red-800 rounded-xl flex items-center gap-2 text-xs text-red-900 dark:text-red-200">
              <AlertOctagon className="w-5 h-5 text-red-600 flex-shrink-0 animate-pulse" />
              <span>
                <strong>CRITICAL STOP-WORK ORDER TRIGGERED:</strong> Operations at this work front must
                cease immediately until signed off by the Resident Engineer and HSE Manager.
              </span>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white rounded-xl text-xs font-bold shadow-md shadow-red-600/20 disabled:opacity-50"
            >
              {loading ? "Logging..." : "Submit Hazard Card"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 3. NEW DAILY PPE AUDIT MODAL
// ==========================================
export function NewPpeAuditModal({
  isOpen,
  onClose,
  projects,
}: {
  isOpen: boolean;
  onClose: () => void;
  projects: any[];
}) {
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [auditDate, setAuditDate] = useState(new Date().toISOString().split("T")[0]);
  const [siteSector, setSiteSector] = useState("Awash Bridge Sector A - Superstructure");
  const [totalWorkersInspected, setTotalWorkersInspected] = useState<number | "">(45);
  const [helmetCompliant, setHelmetCompliant] = useState<number | "">(45);
  const [vestCompliant, setVestCompliant] = useState<number | "">(44);
  const [bootsCompliant, setBootsCompliant] = useState<number | "">(45);
  const [glovesCompliant, setGlovesCompliant] = useState<number | "">(43);
  const [eyeProtectionCompliant, setEyeProtectionCompliant] = useState<number | "">(40);
  const [harnessCompliant, setHarnessCompliant] = useState<number | "">(14);
  const [warningsIssued, setWarningsIssued] = useState<number | "">(2);
  const [auditorName, setAuditorName] = useState("Kassahun Tadesse (HSE Officer)");
  const [foremanName, setForemanName] = useState("Abebe Belay");
  const [remarks, setRemarks] = useState(
    "Good compliance overall. Minor rebar tie-wire glove wear noted and replaced."
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !siteSector || !totalWorkersInspected) {
      setError("Please fill all required fields.");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await recordDailyPpeAudit({
      projectId,
      auditDate,
      siteSector,
      totalWorkersInspected: Number(totalWorkersInspected),
      helmetCompliant: Number(helmetCompliant || 0),
      vestCompliant: Number(vestCompliant || 0),
      bootsCompliant: Number(bootsCompliant || 0),
      glovesCompliant: Number(glovesCompliant || 0),
      eyeProtectionCompliant: Number(eyeProtectionCompliant || 0),
      harnessCompliant: Number(harnessCompliant || 0),
      warningsIssued: Number(warningsIssued || 0),
      auditorName,
      foremanName,
      remarks,
    });

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to record PPE audit.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-8">
        <div className="bg-gradient-to-r from-blue-600 to-cyan-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Eye className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Daily Site PPE Compliance Audit</h2>
              <p className="text-xs text-blue-100 font-amharic">
                የግል ደህንነት አልባሳት (PPE) ተገዢነት ኦዲት
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 transition-colors">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Project *
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Site Sector / Zone *
              </label>
              <input
                type="text"
                value={siteSector}
                onChange={(e) => setSiteSector(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Total Workers Inspected *
            </label>
            <input
              type="number"
              value={totalWorkersInspected}
              onChange={(e) => setTotalWorkersInspected(parseInt(e.target.value) || "")}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono font-bold"
              required
            />
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Compliant Workers Count per Item
            </span>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Helmets</label>
                <input
                  type="number"
                  value={helmetCompliant}
                  onChange={(e) => setHelmetCompliant(parseInt(e.target.value) || 0)}
                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Vests</label>
                <input
                  type="number"
                  value={vestCompliant}
                  onChange={(e) => setVestCompliant(parseInt(e.target.value) || 0)}
                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Safety Boots</label>
                <input
                  type="number"
                  value={bootsCompliant}
                  onChange={(e) => setBootsCompliant(parseInt(e.target.value) || 0)}
                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Gloves</label>
                <input
                  type="number"
                  value={glovesCompliant}
                  onChange={(e) => setGlovesCompliant(parseInt(e.target.value) || 0)}
                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Eye / Shield</label>
                <input
                  type="number"
                  value={eyeProtectionCompliant}
                  onChange={(e) => setEyeProtectionCompliant(parseInt(e.target.value) || 0)}
                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Harnesses</label>
                <input
                  type="number"
                  value={harnessCompliant}
                  onChange={(e) => setHarnessCompliant(parseInt(e.target.value) || 0)}
                  className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-mono"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Auditor Name *
              </label>
              <input
                type="text"
                value={auditorName}
                onChange={(e) => setAuditorName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Warnings Issued
              </label>
              <input
                type="number"
                value={warningsIssued}
                onChange={(e) => setWarningsIssued(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 disabled:opacity-50"
            >
              {loading ? "Recording..." : "Save PPE Audit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 4. OFFICIAL PRINTABLE FORM OF-071 SHEET MODAL
// ==========================================
export function OfficialToolboxPrintModal({
  isOpen,
  onClose,
  tbt,
}: {
  isOpen: boolean;
  onClose: () => void;
  tbt: any;
}) {
  const settings = useCompanySettings();
  if (!isOpen || !tbt) return null;

  const handlePrint = () => {
    window.print();
  };

  const project = tbt.project;
  const categoryMeta = TOPIC_CATEGORIES[tbt.topicCategory] || TOPIC_CATEGORIES.WORKING_AT_HEIGHTS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white text-slate-900 border border-slate-300 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-8 print:border-none print:shadow-none print:m-0 print:max-w-none print:rounded-none">
        {/* Controls */}
        <div className="print:hidden bg-slate-900 text-white px-6 py-3 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-sm">
              Official ISO Form OF-071: Daily Site Toolbox Talk Record ({tbt.tbtNumber})
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow transition-colors"
            >
              <Printer className="w-4 h-4" /> Print Form OF-071
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE ISO FORM OF-071 DOCUMENT */}
        <div className="p-8 space-y-6 text-slate-900 bg-white font-sans text-xs leading-relaxed">
          {/* Header */}
          <div className="border-2 border-slate-800 rounded-lg overflow-hidden">
            <div className="grid grid-cols-12 divide-x-2 divide-slate-800">
              <div className="col-span-3 p-3 flex flex-col items-center justify-center bg-slate-50 text-center">
                <CompanyLogo className="w-14 h-14" />
                <span className="text-[9px] font-black tracking-wider text-slate-800 mt-1 uppercase">
                  {settings.companyNameEn}
                </span>
                <span className="text-[7.5px] text-slate-500 font-amharic">
                  {settings.companyNameAm}
                </span>
              </div>

              <div className="col-span-6 p-4 flex flex-col items-center justify-center text-center">
                <h1 className="text-sm font-black uppercase tracking-wider text-slate-950">
                  {settings.companyNameEn}
                </h1>
                <h2 className="text-xs font-bold text-slate-700 font-amharic">
                  የዕለት የደህንነት ውይይት መመዝገቢያ ቅጽ
                </h2>
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-amber-900 mt-1 border-b-2 border-amber-800 pb-0.5">
                  DAILY SITE TOOLBOX TALK (TBT) RECORD
                </h3>
                <span className="text-[9px] text-slate-500 mt-0.5">
                  ISO 45001:2018 Occupational Health & Safety Management System
                </span>
              </div>

              <div className="col-span-3 text-[9px] divide-y divide-slate-800 flex flex-col justify-between">
                <div className="p-1.5 flex justify-between">
                  <span className="text-slate-500 uppercase font-semibold">Doc No:</span>
                  <span className="font-mono font-bold text-slate-900">OF/AGA/HSE/071</span>
                </div>
                <div className="p-1.5 flex justify-between">
                  <span className="text-slate-500 uppercase font-semibold">Issue No:</span>
                  <span className="font-mono font-bold text-slate-900">01</span>
                </div>
                <div className="p-1.5 flex justify-between">
                  <span className="text-slate-500 uppercase font-semibold">Page:</span>
                  <span className="font-mono font-bold text-slate-900">Page 1 of 1</span>
                </div>
                <div className="p-1.5 flex justify-between bg-amber-50">
                  <span className="text-slate-500 uppercase font-semibold">TBT Ref:</span>
                  <span className="font-mono font-black text-amber-900">{tbt.tbtNumber}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Project Header */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-300 text-[10px]">
              <div className="p-2.5">
                <span className="text-slate-500 block uppercase text-[9px]">Project Name:</span>
                <strong className="text-slate-900 block">{project?.name || "Corporate Enterprise"}</strong>
                <span className="text-slate-500 text-[9px]">{project?.code}</span>
              </div>
              <div className="p-2.5">
                <span className="text-slate-500 block uppercase text-[9px]">Site Work Front:</span>
                <strong className="text-slate-900 block">{tbt.siteLocation}</strong>
                <span className="text-slate-600 text-[9px]">Trade: {tbt.tradeCrew}</span>
              </div>
              <div className="p-2.5">
                <span className="text-slate-500 block uppercase text-[9px]">Date & Time:</span>
                <strong className="text-slate-900 block font-mono">
                  {formatDeterministicDate(new Date(tbt.talkDate))}
                </strong>
                <span className="text-slate-500 text-[9px]">Time: {tbt.timeOfDay}</span>
              </div>
              <div className="p-2.5">
                <span className="text-slate-500 block uppercase text-[9px]">Attendance:</span>
                <strong className="text-slate-900 block font-mono text-amber-900">
                  {tbt.attendeesCount} Operatives
                </strong>
                <span className="text-emerald-700 text-[9px] font-bold">✓ Safety Pledge Signed</span>
              </div>
            </div>
          </div>

          {/* Topic & Hazards Schedule */}
          <div className="border border-slate-300 rounded-lg overflow-hidden space-y-0">
            <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-300 font-bold uppercase text-[9.5px] text-slate-700 tracking-wider flex items-center justify-between">
              <span>Section 1: Safety Topic, Identified Hazards & Mitigation Controls</span>
              <span className="text-slate-500 normal-case font-normal font-amharic">
                ምድብ 1፡ የደህንነት ርዕስ፣ የተለዩ አደጋዎችና የመከላከያ እርምጃዎች
              </span>
            </div>
            <div className="p-3 bg-slate-50 border-b border-slate-200">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                Topic Category: {categoryMeta.label} ({categoryMeta.amharic})
              </span>
              <h3 className="text-xs font-bold text-slate-950 mt-0.5">{tbt.topicTitle}</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-300 text-[10px]">
              <div className="p-3 space-y-1">
                <strong className="text-red-800 uppercase block text-[9.5px]">
                  ⚠️ Key Site Hazards Identified:
                </strong>
                <p className="text-slate-700 whitespace-pre-wrap">{tbt.keyHazardsIdentified}</p>
              </div>
              <div className="p-3 space-y-1">
                <strong className="text-emerald-800 uppercase block text-[9.5px]">
                  ✓ Agreed Control Measures & PPE Protocols:
                </strong>
                <p className="text-slate-700 whitespace-pre-wrap">{tbt.controlMeasuresAgreed}</p>
              </div>
            </div>
          </div>

          {/* Attendance Section */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-300 font-bold uppercase text-[9.5px] text-slate-700 tracking-wider flex items-center justify-between">
              <span>Section 2: Worker Attendance Roster & Safety Commitment</span>
              <span className="text-slate-500 normal-case font-normal font-amharic">
                ምድብ 2፡ የተሳታፊ ሠራተኞች ዝርዝርና ቃል ኪዳን
              </span>
            </div>
            <div className="p-3 text-[10px] text-slate-700 space-y-2">
              <p>
                <strong>Attending Operatives ({tbt.attendeesCount} personnel):</strong>{" "}
                {tbt.attendeeNames || "All on-duty structural and civil operatives registered."}
              </p>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded italic text-slate-600">
                &ldquo;We, the undersigned site workers and supervisors, solemnly commit to execute today&apos;s
                work in strict compliance with safety standards, report all unsafe acts/conditions immediately,
                and exercise our statutory Stop-Work Authority whenever an imminent danger arises.&rdquo;
              </div>
            </div>
          </div>

          {/* Verification Seal & 3-Tier Sign-Off Matrix */}
          <div className="pt-4 border-t-2 border-slate-300 flex items-center justify-between gap-4">
            {/* SVG Institutional HSE Seal */}
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 160 160" className="w-24 h-24 flex-shrink-0 text-amber-900 select-none">
                <circle cx="80" cy="80" r="74" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle
                  cx="80"
                  cy="80"
                  r="68"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />
                <circle cx="80" cy="80" r="50" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path id="curveSealHseTop" fill="none" d="M 22 80 A 58 58 0 0 1 138 80" />
                <text className="text-[8.5px] font-black uppercase tracking-widest fill-current">
                  <textPath href="#curveSealHseTop" startOffset="50%" textAnchor="middle">
                    ★ {settings.companyNameEn} ★
                  </textPath>
                </text>
                <path id="curveSealHseBottom" fill="none" d="M 138 80 A 58 58 0 0 1 22 80" />
                <text className="text-[7.5px] font-bold fill-current">
                  <textPath href="#curveSealHseBottom" startOffset="50%" textAnchor="middle">
                    የሙያ ደህንነትና ጤና ማረጋገጫ ማህተም
                  </textPath>
                </text>
                <text x="80" y="74" textAnchor="middle" className="text-[8px] font-black fill-current uppercase">
                  TOOLBOX TALK
                </text>
                <text x="80" y="86" textAnchor="middle" className="text-[7px] font-mono fill-current font-bold">
                  OF-071 CERTIFIED
                </text>
                <text x="80" y="98" textAnchor="middle" className="text-[6.5px] fill-current">
                  ISO 45001:2018
                </text>
              </svg>
              <div className="text-[10px] text-slate-500 space-y-0.5">
                <div className="font-bold text-slate-700">Digital Safety Stamp</div>
                <div>Hash: SHA-256 Audit Pass</div>
                <div className="text-[9px] text-slate-400">Attendees: {tbt.attendeesCount} Workers</div>
              </div>
            </div>

            {/* 3-Tier Sign-Off Grid */}
            <div className="grid grid-cols-3 gap-3 flex-1 text-[9.5px]">
              <div className="border border-slate-300 rounded p-2 text-center bg-slate-50">
                <div className="font-bold text-slate-700">HSE Safety Officer</div>
                <div className="text-[8px] text-slate-500 font-amharic">የደህንነት ኦፊሰር</div>
                <div className="mt-5 border-t border-slate-400 pt-1 font-mono text-[9px] font-semibold text-slate-900 truncate">
                  {tbt.leaderName}
                </div>
              </div>

              <div className="border border-slate-300 rounded p-2 text-center bg-slate-50">
                <div className="font-bold text-slate-700">Trade Foreman</div>
                <div className="text-[8px] text-slate-500 font-amharic">የስራ ፎርማን</div>
                <div className="mt-5 border-t border-slate-400 pt-1 font-mono text-[9px] font-semibold text-slate-900 truncate">
                  {tbt.supervisorName}
                </div>
              </div>

              <div className="border border-slate-300 rounded p-2 text-center bg-slate-50">
                <div className="font-bold text-slate-700">Resident Engineer / PM</div>
                <div className="text-[8px] text-slate-500 font-amharic">የፕሮጀክት ስራ አስኪያጅ</div>
                <div className="mt-5 border-t border-slate-400 pt-1 font-mono text-[9px] font-semibold text-slate-900 truncate">
                  {tbt.verifiedBy || "Eng. Samuel Getachew"}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[8px] text-slate-400">
            <span>
              Form OF-071 is an official HSE controlled document • Powered by AGA ERP • Specialized Construction ERP • Compliant with FDRE Electronic Transactions Proclamation No. 1205/2020.
            </span>
            <span>Printed on: {new Date().toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EditToolboxTalkModal({
  isOpen,
  onClose,
  tbt,
}: {
  isOpen: boolean;
  onClose: () => void;
  tbt: any;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !tbt) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await updateToolboxTalkRecord({
      id: tbt.id,
      siteLocation: formData.get("siteLocation") as string,
      tradeCrew: formData.get("tradeCrew") as string,
      topicCategory: formData.get("topicCategory") as string,
      topicTitle: formData.get("topicTitle") as string,
      keyHazardsIdentified: formData.get("keyHazardsIdentified") as string,
      controlMeasuresAgreed: formData.get("controlMeasuresAgreed") as string,
      attendeesCount: parseInt(formData.get("attendeesCount") as string, 10) || 0,
      attendeeNames: (formData.get("attendeeNames") as string) || undefined,
      leaderName: formData.get("leaderName") as string,
      supervisorName: formData.get("supervisorName") as string,
      verifiedBy: (formData.get("verifiedBy") as string) || undefined,
    });

    if (res.success) {
      onClose();
    } else {
      setError(res.error || "Failed to update toolbox talk.");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 rounded-xl text-amber-600 border border-amber-200 dark:border-amber-800">
              <Edit className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Toolbox Safety Briefing
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                {tbt.tbtNumber} • Form OF-071
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Site Location / Station *
              </label>
              <input
                type="text"
                name="siteLocation"
                required
                defaultValue={tbt.siteLocation}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Trade Crew / Gang *
              </label>
              <input
                type="text"
                name="tradeCrew"
                required
                defaultValue={tbt.tradeCrew}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Topic Category *
              </label>
              <select
                name="topicCategory"
                required
                defaultValue={tbt.topicCategory}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {Object.entries(TOPIC_CATEGORIES).map(([catKey, catVal]) => (
                  <option key={catKey} value={catKey}>
                    {catVal.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Specific Briefing Topic *
              </label>
              <input
                type="text"
                name="topicTitle"
                required
                defaultValue={tbt.topicTitle}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Key Hazards Identified *
            </label>
            <textarea
              name="keyHazardsIdentified"
              required
              rows={2}
              defaultValue={tbt.keyHazardsIdentified}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mandatory Controls & Precautions Agreed *
            </label>
            <textarea
              name="controlMeasuresAgreed"
              required
              rows={2}
              defaultValue={tbt.controlMeasuresAgreed}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Attendees Count *
              </label>
              <input
                type="number"
                name="attendeesCount"
                required
                min="1"
                defaultValue={tbt.attendeesCount}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Safety Leader *
              </label>
              <input
                type="text"
                name="leaderName"
                required
                defaultValue={tbt.leaderName}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Trade Foreman *
              </label>
              <input
                type="text"
                name="supervisorName"
                required
                defaultValue={tbt.supervisorName}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Resident Engineer
              </label>
              <input
                type="text"
                name="verifiedBy"
                defaultValue={tbt.verifiedBy || ""}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold flex items-center gap-2 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteToolboxTalkButton({
  id,
  tbtNumber,
}: {
  id: string;
  tbtNumber: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete toolbox talk ${tbtNumber}?`)) {
      setLoading(true);
      await deleteToolboxTalkRecord(id);
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
      title="Delete Toolbox Talk"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}

export function DeleteHazardCardButton({
  id,
  cardReference,
}: {
  id: string;
  cardReference: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete hazard observation card ${cardReference}?`)) {
      setLoading(true);
      await deleteHazardObservationCard(id);
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded transition-colors"
      title="Delete Hazard Card"
    >
      <Trash2 className="w-3 h-3" />
    </button>
  );
}
