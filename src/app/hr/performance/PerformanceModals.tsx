"use client";

import React, { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Plus,
  Scale,
  DollarSign,
  TrendingUp,
  User,
  Building,
  Calendar,
  CheckCircle2,
  X,
  AlertTriangle,
  FileText,
  Trash2,
  MessageSquare,
  Sparkles,
  ShieldCheck,
  Check,
  Clock,
} from "lucide-react";
import {
  COMPETENCY_DIMENSIONS,
  RATING_BRACKETS,
  calculateWeightedAppraisalScore,
  calculateMeritCompensation,
} from "@/lib/performanceAppraisal";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import {
  createPerformanceAppraisal,
  submitEmployeeComments,
  deletePerformanceAppraisal,
} from "./actions";

export interface PerformanceEmployeeOption {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  nameAmharic?: string | null;
  department: string;
  position: string;
  grade?: string | null;
  hireDate: string;
  basicSalary: number;
}

export function NewAppraisalModal({
  employees,
}: {
  employees: PerformanceEmployeeOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(employees[0]?.id || "");
  const [reviewPeriod, setReviewPeriod] = useState("2024 / 2016 E.C. Annual");
  const [cycleType, setCycleType] = useState("ANNUAL");

  // 5 Scores
  const [qualityScore, setQualityScore] = useState<number>(4.2);
  const [timelinessScore, setTimelinessScore] = useState<number>(4.0);
  const [safetyScore, setSafetyScore] = useState<number>(4.5);
  const [leadershipScore, setLeadershipScore] = useState<number>(3.8);
  const [resourceScore, setResourceScore] = useState<number>(4.0);

  // Recommendations
  const [recommendedAction, setRecommendedAction] = useState("SALARY_INCREMENT");
  const [customIncrement, setCustomIncrement] = useState<string>("");
  const [customBonus, setCustomBonus] = useState<string>("");
  const [proposedGrade, setProposedGrade] = useState("");

  // Evaluator & Narrative
  const [evaluatorName, setEvaluatorName] = useState("Eng. Dawit Tadesse");
  const [evaluatorTitle, setEvaluatorTitle] = useState("Project Manager / Senior Resident Engineer");
  const [feedback, setFeedback] = useState("");
  const [strengths, setStrengths] = useState("");
  const [improvements, setImprovements] = useState("");

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const selectedEmployee = useMemo(() => {
    return employees.find((e) => e.id === selectedEmployeeId) || employees[0];
  }, [employees, selectedEmployeeId]);

  // Live scoring
  const scoring = useMemo(() => {
    return calculateWeightedAppraisalScore({
      qualityScore,
      timelinessScore,
      safetyScore,
      leadershipScore,
      resourceScore,
    });
  }, [qualityScore, timelinessScore, safetyScore, leadershipScore, resourceScore]);

  // Live merit calculation
  const merit = useMemo(() => {
    if (!selectedEmployee) return null;
    const inc = customIncrement !== "" ? parseFloat(customIncrement) : undefined;
    const bon = customBonus !== "" ? parseFloat(customBonus) : undefined;
    return calculateMeritCompensation(
      selectedEmployee.basicSalary,
      scoring.overallScore,
      isNaN(inc as number) ? undefined : inc,
      isNaN(bon as number) ? undefined : bon
    );
  }, [selectedEmployee, scoring.overallScore, customIncrement, customBonus]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeId) {
      setError("Please select an employee.");
      return;
    }
    if (!feedback.trim()) {
      setError("Qualitative evaluator feedback is required.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("employeeId", selectedEmployeeId);
      formData.set("reviewPeriod", reviewPeriod);
      formData.set("cycleType", cycleType);
      formData.set("qualityScore", String(qualityScore));
      formData.set("timelinessScore", String(timelinessScore));
      formData.set("safetyScore", String(safetyScore));
      formData.set("leadershipScore", String(leadershipScore));
      formData.set("resourceScore", String(resourceScore));
      formData.set("feedback", feedback);
      if (strengths.trim()) formData.set("strengths", strengths);
      if (improvements.trim()) formData.set("improvements", improvements);
      formData.set("recommendedAction", recommendedAction);
      if (customIncrement !== "") formData.set("incrementPercent", customIncrement);
      if (customBonus !== "") formData.set("bonusAmount", customBonus);
      if (proposedGrade.trim()) formData.set("proposedGrade", proposedGrade);
      formData.set("evaluatorName", evaluatorName);
      formData.set("evaluatorTitle", evaluatorTitle);

      const res = await createPerformanceAppraisal(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to create performance appraisal.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        New Performance Appraisal (አዲስ ምዘና)
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 rounded-lg">
                  <Award className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold">New Performance Appraisal (Model PR-01)</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    360° Competency Scoring & Merit Review • የሥራ አፈጻጸም ምዘና ማዘጋጃ
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6 text-xs sm:text-sm">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* 1. Employee Selection & Period */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                  <User className="w-4 h-4" />
                  1. Appraisee Employee & Review Scope
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Select Employee *
                    </label>
                    <select
                      value={selectedEmployeeId}
                      onChange={(e) => setSelectedEmployeeId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500 font-sans"
                    >
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.firstName} {emp.lastName} ({emp.employeeCode}) — {emp.position} [{emp.department}]
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Cycle Type
                    </label>
                    <select
                      value={cycleType}
                      onChange={(e) => setCycleType(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="ANNUAL">Annual (ዓመታዊ)</option>
                      <option value="MID_YEAR">Mid-Year (የግማሽ ዓመት)</option>
                      <option value="PROBATION">Probation (የሙከራ ጊዜ)</option>
                      <option value="QUARTERLY">Quarterly (የሩብ ዓመት)</option>
                      <option value="PROJECT_CLOSEOUT">Project Closeout</option>
                    </select>
                  </div>
                </div>

                {selectedEmployee && (
                  <div className="p-3 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Department</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">{selectedEmployee.department}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Current Position</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">{selectedEmployee.position}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Basic Salary</span>
                      <span className="font-bold font-mono text-purple-700 dark:text-purple-400">
                        {selectedEmployee.basicSalary.toLocaleString()} ETB
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Grade / Step</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {selectedEmployee.grade || "Scale Grade III"}
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Review Period Title
                  </label>
                  <input
                    type="text"
                    value={reviewPeriod}
                    onChange={(e) => setReviewPeriod(e.target.value)}
                    placeholder="e.g. 2024 / 2016 E.C. Annual Performance Evaluation"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* 2. 5-Dimension Competency Scorecard */}
              <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                    <Scale className="w-4 h-4" />
                    2. 5-Dimension Competency Scoring (1.0 to 5.0)
                  </h4>
                  <span className="text-xs font-semibold text-slate-500">
                    Standard Construction Enterprise Rubrics
                  </span>
                </div>

                <div className="space-y-3 bg-slate-50/70 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                  {/* Quality (30%) */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          1. Technical Workmanship & Quality
                        </span>
                        <span className="text-slate-500 ml-1.5">(30% Weight)</span>
                      </div>
                      <span className="font-mono font-bold text-purple-700 dark:text-purple-400 text-sm">
                        {qualityScore.toFixed(1)} / 5.0
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Adherence to drawings, ASTM/EBCS standards, and defect minimization.
                    </p>
                    <input
                      type="range"
                      min="1.0"
                      max="5.0"
                      step="0.1"
                      value={qualityScore}
                      onChange={(e) => setQualityScore(parseFloat(e.target.value))}
                      className="w-full accent-purple-600 cursor-pointer"
                    />
                  </div>

                  {/* Timeliness (25%) */}
                  <div className="space-y-1 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          2. Milestones & CPM Schedule Timeliness
                        </span>
                        <span className="text-slate-500 ml-1.5">(25% Weight)</span>
                      </div>
                      <span className="font-mono font-bold text-purple-700 dark:text-purple-400 text-sm">
                        {timelinessScore.toFixed(1)} / 5.0
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Meeting project target deadlines, critical path adherence, shift handovers.
                    </p>
                    <input
                      type="range"
                      min="1.0"
                      max="5.0"
                      step="0.1"
                      value={timelinessScore}
                      onChange={(e) => setTimelinessScore(parseFloat(e.target.value))}
                      className="w-full accent-purple-600 cursor-pointer"
                    />
                  </div>

                  {/* Safety (15%) */}
                  <div className="space-y-1 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          3. Occupational Safety & Health (HSE)
                        </span>
                        <span className="text-slate-500 ml-1.5">(15% Weight)</span>
                      </div>
                      <span className="font-mono font-bold text-purple-700 dark:text-purple-400 text-sm">
                        {safetyScore.toFixed(1)} / 5.0
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Active PPE usage, zero site hazard infractions, environmental waste care.
                    </p>
                    <input
                      type="range"
                      min="1.0"
                      max="5.0"
                      step="0.1"
                      value={safetyScore}
                      onChange={(e) => setSafetyScore(parseFloat(e.target.value))}
                      className="w-full accent-purple-600 cursor-pointer"
                    />
                  </div>

                  {/* Leadership (15%) */}
                  <div className="space-y-1 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          4. Team Leadership & Professional Conduct
                        </span>
                        <span className="text-slate-500 ml-1.5">(15% Weight)</span>
                      </div>
                      <span className="font-mono font-bold text-purple-700 dark:text-purple-400 text-sm">
                        {leadershipScore.toFixed(1)} / 5.0
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Discipline, mentoring junior staff, collaborative teamwork, client respect.
                    </p>
                    <input
                      type="range"
                      min="1.0"
                      max="5.0"
                      step="0.1"
                      value={leadershipScore}
                      onChange={(e) => setLeadershipScore(parseFloat(e.target.value))}
                      className="w-full accent-purple-600 cursor-pointer"
                    />
                  </div>

                  {/* Resource Stewardship (15%) */}
                  <div className="space-y-1 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          5. Resource Stewardship & Cost Control
                        </span>
                        <span className="text-slate-500 ml-1.5">(15% Weight)</span>
                      </div>
                      <span className="font-mono font-bold text-purple-700 dark:text-purple-400 text-sm">
                        {resourceScore.toFixed(1)} / 5.0
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Wastage prevention (rebar/cement/fuel), machinery SMU preservation.
                    </p>
                    <input
                      type="range"
                      min="1.0"
                      max="5.0"
                      step="0.1"
                      value={resourceScore}
                      onChange={(e) => setResourceScore(parseFloat(e.target.value))}
                      className="w-full accent-purple-600 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Live Cumulative Score Badge */}
                <div className="p-4 bg-slate-900 text-white rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">
                      Weighted Composite Appraisal Score
                    </span>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-2xl font-black font-mono text-purple-400">
                        {scoring.overallScore.toFixed(1)} / 5.0
                      </span>
                      <span className="text-sm font-semibold text-slate-300 font-mono">
                        ({scoring.percentageScore}%)
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 font-serif mt-0.5">
                      {scoring.ratingBracket.labelAm} — {scoring.ratingBracket.labelEn}
                    </p>
                  </div>
                  <span className={`px-3 py-1 text-xs font-black uppercase rounded-lg border ${scoring.ratingBracket.badgeClass}`}>
                    {scoring.ratingBracket.rating}
                  </span>
                </div>
              </div>

              {/* 3. Merit Recommendations */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4" />
                  3. Administrative Merit Decisions & Remuneration
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Administrative Action
                    </label>
                    <select
                      value={recommendedAction}
                      onChange={(e) => setRecommendedAction(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="SALARY_INCREMENT">Salary Increment (የደመወዝ ጭማሪ)</option>
                      <option value="BONUS_ONLY">Incentive Bonus Only (ቦነስ ብቻ)</option>
                      <option value="PROMOTION">Promotion & Grade Step (የደረጃ ዕድገት)</option>
                      <option value="CONTRACT_RENEWAL">Contract Renewal (ውል ማደስ)</option>
                      <option value="PIP_TRAINING">PIP Retraining Plan (የሥራ ማሻሻያ)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Salary Increment % (Optional Override)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="35"
                      value={customIncrement}
                      onChange={(e) => setCustomIncrement(e.target.value)}
                      placeholder={`Default: ${scoring.ratingBracket.defaultIncrementPercent}%`}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Bonus Amount ETB (Optional)
                    </label>
                    <input
                      type="number"
                      step="500"
                      min="0"
                      value={customBonus}
                      onChange={(e) => setCustomBonus(e.target.value)}
                      placeholder={merit ? `${merit.bonusAmount} ETB` : "0"}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                {merit && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Proposed Increment</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        +{merit.incrementPercent}% (+{merit.monthlySalaryIncrease.toLocaleString()} ETB)
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">New Basic Salary</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {merit.newBasicSalary.toLocaleString()} ETB
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Bonus Award</span>
                      <span className="font-bold text-purple-700 dark:text-purple-400">
                        {merit.bonusAmount.toLocaleString()} ETB
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Annual Economic Gain</span>
                      <span className="font-black text-slate-900 dark:text-slate-100">
                        +{merit.annualEconomicGain.toLocaleString()} ETB
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Proposed Advancement Grade / Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={proposedGrade}
                    onChange={(e) => setProposedGrade(e.target.value)}
                    placeholder="e.g. Lead Project Resident Engineer (Grade VIII)"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* 4. Evaluator Information & Qualitative Narrative */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                  <FileText className="w-4 h-4" />
                  4. Evaluator Credentials & Narrative Assessment
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Evaluator Full Name *
                    </label>
                    <input
                      type="text"
                      value={evaluatorName}
                      onChange={(e) => setEvaluatorName(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Evaluator Title / Position *
                    </label>
                    <input
                      type="text"
                      value={evaluatorTitle}
                      onChange={(e) => setEvaluatorTitle(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Evaluator Qualitative Feedback * (የገምጋሚው አስተያየት)
                  </label>
                  <textarea
                    rows={3}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    required
                    placeholder="Provide an overview of the worker's project contribution, site discipline, and technical accomplishments during this cycle..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Key Strengths (አበይት ጥንካሬዎች)
                    </label>
                    <textarea
                      rows={2}
                      value={strengths}
                      onChange={(e) => setStrengths(e.target.value)}
                      placeholder="e.g. Exceptional concrete quality, zero safety incidents, mentoring junior site surveyors..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Developmental Needs (የማሻሻያ መስኮች)
                    </label>
                    <textarea
                      rows={2}
                      value={improvements}
                      onChange={(e) => setImprovements(e.target.value)}
                      placeholder="e.g. Advanced heavy equipment diagnostics, Primavera P6 milestone scheduling..."
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>
              </div>

              {/* Form Footer */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-md transition-all cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Clock className="w-4 h-4 animate-spin" />
                      Recording Appraisal...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Approve & Generate Model PR-01
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </>
  );
}

export function EmployeeFeedbackModal({
  reviewId,
  appraisalNo,
  employeeName,
  currentComments,
}: {
  reviewId: string;
  appraisalNo: string;
  employeeName: string;
  currentComments?: string | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [comments, setComments] = useState(currentComments || "");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comments.trim()) {
      setError("Please enter employee comments or acknowledgment.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const res = await submitEmployeeComments(reviewId, comments);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to submit comments.");
      }
    });
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        title="Add Appraisee Feedback"
        className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 rounded-lg transition-colors cursor-pointer"
      >
        <MessageSquare className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold">Appraisee Feedback & Acknowledgment</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {appraisalNo} • {employeeName}
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 rounded-xl text-xs border border-rose-200 dark:border-rose-900">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Employee Remarks (የሠራተኛው አስተያየት) *
                </label>
                <textarea
                  rows={4}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="I agree with the appraisal evaluation and accept the merit recommendation..."
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  {isPending ? "Saving..." : "Save Remarks"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteAppraisalButton({
  reviewId,
  appraisalNo,
}: {
  reviewId: string;
  appraisalNo: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleDelete = () => {
    if (confirm(`Are you sure you want to delete performance appraisal ${appraisalNo}?`)) {
      startTransition(async () => {
        const res = await deletePerformanceAppraisal(reviewId);
        if (res.success) {
          router.refresh();
        } else {
          alert(res.message || "Failed to delete appraisal.");
        }
      });
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={isPending}
      title="Delete Appraisal"
      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
