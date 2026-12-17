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
  Eye,
  Edit3,
} from "lucide-react";
import {
  COMPETENCY_DIMENSIONS,
  RATING_BRACKETS,
  calculateWeightedAppraisalScore,
  calculateMeritCompensation,
} from "@/lib/performanceAppraisal";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  createPerformanceAppraisal,
  updatePerformanceAppraisal,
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
                    <SearchableSelect
                      required
                      size="sm"
                      allowCustom={false}
                      value={selectedEmployeeId}
                      onChange={(val) => setSelectedEmployeeId(val)}
                      placeholder="-- Search Employee --"
                      searchPlaceholder="Search name, code, position, dept..."
                      options={employees.map((emp) => ({
                        value: emp.id,
                        label: `${emp.firstName} ${emp.lastName} (${emp.employeeCode})`,
                        subLabel: `${emp.position} [${emp.department}]`,
                      }))}
                    />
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

export function ViewPerformanceAppraisalModal({
  review,
}: {
  review: {
    id: string;
    appraisalNo: string;
    employeeName: string;
    employeeNameAmharic?: string | null;
    employeeCode: string;
    department: string;
    position: string;
    grade?: string | null;
    basicSalary: number;
    reviewPeriod: string;
    cycleType: string;
    score: number;
    overallRating: string;
    qualityScore: number;
    timelinessScore: number;
    safetyScore: number;
    leadershipScore: number;
    resourceScore: number;
    feedback: string;
    strengths?: string | null;
    improvements?: string | null;
    recommendedAction?: string | null;
    incrementPercent?: number | null;
    bonusAmount?: number | null;
    proposedGrade?: string | null;
    reviewerId?: string | null;
    evaluatorName?: string | null;
    evaluatorTitle?: string | null;
    employeeComments?: string | null;
    status: string;
    dateConducted?: string;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);

  const ratingBadgeColor = useMemo(() => {
    switch (review.overallRating) {
      case "DISTINGUISHED":
        return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300";
      case "COMMENDABLE":
        return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300";
      case "COMPETENT":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300";
      case "DEVELOPING":
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300";
      default:
        return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300";
    }
  }, [review.overallRating]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 rounded-lg transition-colors cursor-pointer"
        title="View 360° Performance Appraisal Dossier"
      >
        <Eye className="w-4 h-4 text-purple-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      Model PR-01 Performance Appraisal Dossier
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border ${ratingBadgeColor}`}
                    >
                      {review.overallRating}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                    Appraisal No: {review.appraisalNo} • Period: {review.reviewPeriod} ({review.cycleType})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dossier Body */}
            <div className="mt-4 space-y-4 text-xs">
              {/* Employee Header Card */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Appraisee</span>
                  <span className="font-bold text-gray-900 dark:text-white mt-0.5 block truncate">
                    {review.employeeName}
                  </span>
                  <span className="text-[11px] font-mono text-purple-600 dark:text-purple-400 block">
                    {review.employeeCode}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Position</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5 block truncate">
                    {review.position}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {review.department}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Basic Salary</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white mt-0.5 block">
                    {review.basicSalary.toLocaleString()} ETB
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Grade: {review.grade || "Standard"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Overall Score</span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-lg font-black text-purple-700 dark:text-purple-400 font-mono">
                      {review.score.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">/ 5.00</span>
                  </div>
                </div>
              </div>

              {/* 5 Weighted Competency Scorecard */}
              <div className="p-3.5 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Weighted Competency Dimensions Scorecard
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-center">
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 block">Quality (25%)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5 block">
                      {review.qualityScore.toFixed(1)} / 5
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 block">Timeliness (25%)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5 block">
                      {review.timelinessScore.toFixed(1)} / 5
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 block">Safety (20%)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5 block">
                      {review.safetyScore.toFixed(1)} / 5
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 block">Leadership (15%)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5 block">
                      {review.leadershipScore.toFixed(1)} / 5
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 block">Resources (15%)</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5 block">
                      {review.resourceScore.toFixed(1)} / 5
                    </span>
                  </div>
                </div>
              </div>

              {/* Merit Compensation & Career Action */}
              <div className="p-3.5 bg-emerald-50/60 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-800/50 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Merit Reward & Recommended Administrative Action
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {review.recommendedAction?.replace(/_/g, " ") || "Salary Increment"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-center">
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    <span className="text-[10px] text-slate-500 block">Salary Increment</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                      {review.incrementPercent ? `+${review.incrementPercent}%` : "Standard (0%)"}
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    <span className="text-[10px] text-slate-500 block">Merit Bonus</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                      {review.bonusAmount ? `+${review.bonusAmount.toLocaleString()} ETB` : "None"}
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    <span className="text-[10px] text-slate-500 block">Proposed Grade</span>
                    <span className="font-bold text-slate-800 dark:text-white text-sm">
                      {review.proposedGrade || review.grade || "Unchanged"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Feedback, Strengths, Improvements */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Evaluator Assessment</span>
                  <p className="text-gray-800 dark:text-gray-200 italic mt-0.5">
                    &ldquo;{review.feedback}&rdquo;
                  </p>
                </div>
                {(review.strengths || review.improvements) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px]">
                    {review.strengths && (
                      <div className="p-2 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-300">
                        <strong className="block text-[10px] uppercase">Key Strengths:</strong>
                        {review.strengths}
                      </div>
                    )}
                    {review.improvements && (
                      <div className="p-2 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-300">
                        <strong className="block text-[10px] uppercase">Areas for Growth:</strong>
                        {review.improvements}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Employee Comments */}
              {review.employeeComments && (
                <div className="p-3.5 bg-purple-50/50 dark:bg-purple-950/20 rounded-xl border border-purple-200/60 dark:border-purple-900/40 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300 block">
                    Employee Self-Reflection & Acknowledgment
                  </span>
                  <p className="text-purple-950 dark:text-purple-200 italic">
                    &ldquo;{review.employeeComments}&rdquo;
                  </p>
                </div>
              )}

              {/* Evaluator Attestation */}
              <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1">
                <span>Evaluator: {review.evaluatorName || "Resident Engineer"} ({review.evaluatorTitle || "Supervisor"})</span>
                <span>Reviewer: {review.reviewerId || "REV-ADMIN"}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end pt-4 mt-5 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 transition"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function EditPerformanceAppraisalModal({
  review,
}: {
  review: {
    id: string;
    appraisalNo: string;
    employeeName: string;
    employeeCode: string;
    basicSalary: number;
    reviewPeriod: string;
    cycleType: string;
    qualityScore: number;
    timelinessScore: number;
    safetyScore: number;
    leadershipScore: number;
    resourceScore: number;
    feedback: string;
    strengths?: string | null;
    improvements?: string | null;
    recommendedAction?: string | null;
    incrementPercent?: number | null;
    bonusAmount?: number | null;
    proposedGrade?: string | null;
    evaluatorName?: string | null;
    evaluatorTitle?: string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const [reviewPeriod, setReviewPeriod] = useState(review.reviewPeriod);
  const [cycleType, setCycleType] = useState(review.cycleType);
  const [qualityScore, setQualityScore] = useState(review.qualityScore);
  const [timelinessScore, setTimelinessScore] = useState(review.timelinessScore);
  const [safetyScore, setSafetyScore] = useState(review.safetyScore);
  const [leadershipScore, setLeadershipScore] = useState(review.leadershipScore);
  const [resourceScore, setResourceScore] = useState(review.resourceScore);
  const [feedback, setFeedback] = useState(review.feedback);
  const [strengths, setStrengths] = useState(review.strengths || "");
  const [improvements, setImprovements] = useState(review.improvements || "");
  const [recommendedAction, setRecommendedAction] = useState(review.recommendedAction || "SALARY_INCREMENT");
  const [incrementPercent, setIncrementPercent] = useState<number | string>(review.incrementPercent ?? "");
  const [bonusAmount, setBonusAmount] = useState<number | string>(review.bonusAmount ?? "");
  const [proposedGrade, setProposedGrade] = useState(review.proposedGrade || "");
  const [evaluatorName, setEvaluatorName] = useState(review.evaluatorName || "");
  const [evaluatorTitle, setEvaluatorTitle] = useState(review.evaluatorTitle || "");

  const liveScoring = useMemo(() => {
    return calculateWeightedAppraisalScore({
      qualityScore: Number(qualityScore) || 1,
      timelinessScore: Number(timelinessScore) || 1,
      safetyScore: Number(safetyScore) || 1,
      leadershipScore: Number(leadershipScore) || 1,
      resourceScore: Number(resourceScore) || 1,
    });
  }, [qualityScore, timelinessScore, safetyScore, leadershipScore, resourceScore]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.append("id", review.id);
    formData.append("reviewPeriod", reviewPeriod);
    formData.append("cycleType", cycleType);
    formData.append("qualityScore", String(qualityScore));
    formData.append("timelinessScore", String(timelinessScore));
    formData.append("safetyScore", String(safetyScore));
    formData.append("leadershipScore", String(leadershipScore));
    formData.append("resourceScore", String(resourceScore));
    formData.append("feedback", feedback);
    if (strengths) formData.append("strengths", strengths);
    if (improvements) formData.append("improvements", improvements);
    formData.append("recommendedAction", recommendedAction);
    if (incrementPercent !== "") formData.append("incrementPercent", String(incrementPercent));
    if (bonusAmount !== "") formData.append("bonusAmount", String(bonusAmount));
    if (proposedGrade) formData.append("proposedGrade", proposedGrade);
    if (evaluatorName) formData.append("evaluatorName", evaluatorName);
    if (evaluatorTitle) formData.append("evaluatorTitle", evaluatorTitle);

    startTransition(async () => {
      const res = await updatePerformanceAppraisal(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update performance appraisal.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition-colors cursor-pointer"
        title="Edit Appraisal"
      >
        <Edit3 className="w-4 h-4 text-amber-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Edit Performance Appraisal
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {review.appraisalNo} • {review.employeeName} ({review.employeeCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Review Period *
                  </label>
                  <input
                    type="text"
                    required
                    value={reviewPeriod}
                    onChange={(e) => setReviewPeriod(e.target.value)}
                    placeholder="e.g. FY 2016 Annual Review"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Cycle Type *
                  </label>
                  <select
                    value={cycleType}
                    onChange={(e) => setCycleType(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="ANNUAL">Annual Performance Appraisal</option>
                    <option value="MID_YEAR">Mid-Year Performance Review</option>
                    <option value="PROBATION">Probationary Confirmation</option>
                    <option value="PROJECT_CLOSURE">Project Milestone / Closure</option>
                  </select>
                </div>
              </div>

              {/* 5 Competency Scores */}
              <div>
                <span className="block font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Competency Dimension Scores (1.0 - 5.0)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Quality (25%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      max={5}
                      value={qualityScore}
                      onChange={(e) => setQualityScore(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Timeliness (25%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      max={5}
                      value={timelinessScore}
                      onChange={(e) => setTimelinessScore(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Safety (20%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      max={5}
                      value={safetyScore}
                      onChange={(e) => setSafetyScore(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Leadership (15%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      max={5}
                      value={leadershipScore}
                      onChange={(e) => setLeadershipScore(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-1">Resources (15%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      max={5}
                      value={resourceScore}
                      onChange={(e) => setResourceScore(Number(e.target.value))}
                      className="w-full text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-center"
                    />
                  </div>
                </div>
              </div>

              {/* Live Weighted Score Preview */}
              <div className="p-3 bg-purple-50 dark:bg-purple-950/40 rounded-xl border border-purple-200 dark:border-purple-800 flex justify-between items-center font-mono">
                <div>
                  <span className="text-[10px] font-bold uppercase text-purple-800 dark:text-purple-300 block">
                    Calculated Weighted Score
                  </span>
                  <span className="text-sm font-black text-purple-700 dark:text-purple-300">
                    {liveScoring.overallScore.toFixed(2)} / 5.00
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-purple-700 dark:text-purple-300 block">
                    {liveScoring.ratingBracket.labelEn}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {liveScoring.ratingBracket.labelAm}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Qualitative Feedback *
                </label>
                <textarea
                  rows={2}
                  required
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Key Strengths
                  </label>
                  <input
                    type="text"
                    value={strengths}
                    onChange={(e) => setStrengths(e.target.value)}
                    placeholder="Specific achievements..."
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Areas for Growth
                  </label>
                  <input
                    type="text"
                    value={improvements}
                    onChange={(e) => setImprovements(e.target.value)}
                    placeholder="Development targets..."
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Administrative Action */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Administrative Action
                  </label>
                  <select
                    value={recommendedAction}
                    onChange={(e) => setRecommendedAction(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="SALARY_INCREMENT">Salary Increment</option>
                    <option value="MERIT_PROMOTION">Merit Promotion</option>
                    <option value="PERFORMANCE_BONUS">Performance Bonus</option>
                    <option value="TRAINING_INTERVENTION">Training Intervention</option>
                    <option value="PROBATION_EXTENSION">Probation Extension</option>
                    <option value="PERFORMANCE_IMPROVEMENT_PLAN">Improvement Plan (PIP)</option>
                    <option value="DEMOTION_OR_TERMINATION">Demotion or Termination</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Increment %
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={incrementPercent}
                    onChange={(e) => setIncrementPercent(e.target.value)}
                    placeholder="e.g. 10"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Bonus Amount (ETB)
                  </label>
                  <input
                    type="number"
                    step="500"
                    min={0}
                    value={bonusAmount}
                    onChange={(e) => setBonusAmount(e.target.value)}
                    placeholder="e.g. 5000"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Evaluator Name
                  </label>
                  <input
                    type="text"
                    value={evaluatorName}
                    onChange={(e) => setEvaluatorName(e.target.value)}
                    placeholder="Resident Project Engineer"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Evaluator Title
                  </label>
                  <input
                    type="text"
                    value={evaluatorTitle}
                    onChange={(e) => setEvaluatorTitle(e.target.value)}
                    placeholder="Site Supervisor"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Save Changes"}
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
  employeeName,
  reviewPeriod,
  score,
}: {
  reviewId: string;
  appraisalNo: string;
  employeeName?: string;
  reviewPeriod?: string;
  score?: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deletePerformanceAppraisal(reviewId);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to delete appraisal.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        disabled={isPending}
        title="Delete Appraisal"
        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
      >
        <Trash2 className="w-4 h-4 text-rose-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Delete Performance Appraisal
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  Appraisal No: {appraisalNo}
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs text-gray-600 dark:text-gray-300">
              <p>Are you sure you want to permanently delete this performance review record?</p>

              {(employeeName || reviewPeriod || score !== undefined) && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                  {employeeName && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Employee:</span>
                      <span className="font-bold text-gray-900 dark:text-white">{employeeName}</span>
                    </div>
                  )}
                  {reviewPeriod && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Period:</span>
                      <span className="font-semibold text-purple-600">{reviewPeriod}</span>
                    </div>
                  )}
                  {score !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Overall Score:</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-white">{score.toFixed(2)} / 5.00</span>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                This will also cancel associated merit recommendations and be recorded in the audit log.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50"
              >
                Keep Record
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
              >
                {isPending ? "Deleting..." : "Confirm Deletion"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
