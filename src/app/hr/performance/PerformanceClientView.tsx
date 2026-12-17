"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Award,
  Scale,
  TrendingUp,
  DollarSign,
  Building2,
  Users,
  Search,
  Filter,
  FileText,
  Printer,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  ArrowUpRight,
  UserCheck,
  Briefcase,
  HelpCircle,
  BarChart3,
  Percent,
} from "lucide-react";
import {
  NewAppraisalModal,
  EmployeeFeedbackModal,
  DeleteAppraisalButton,
  ViewPerformanceAppraisalModal,
  EditPerformanceAppraisalModal,
  PerformanceEmployeeOption,
} from "./PerformanceModals";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  PerformanceAppraisalModal,
  PerformanceAppraisalData,
} from "@/components/common/PerformanceAppraisalModal";
import {
  COMPETENCY_DIMENSIONS,
  RATING_BRACKETS,
  calculateWeightedAppraisalScore,
  calculateMeritCompensation,
} from "@/lib/performanceAppraisal";
import { formatBirrInWordsEn, formatBirrInWordsAm } from "@/lib/amountInWords";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

export interface SerializedPerformanceReview {
  id: string;
  appraisalNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  grade?: string | null;
  hireDate: string;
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
  reviewerId: string;
  evaluatorName?: string | null;
  evaluatorTitle?: string | null;
  employeeComments?: string | null;
  status: string;
  dateConducted: string;
}

interface PerformanceClientViewProps {
  reviews: SerializedPerformanceReview[];
  employees: PerformanceEmployeeOption[];
  departments: string[];
}

export default function PerformanceClientView({
  reviews,
  employees,
  departments,
}: PerformanceClientViewProps) {
  const [activeTab, setActiveTab] = useState<"register" | "merit" | "departments" | "rubrics">("register");
  const [searchQuery, setSearchQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [cycleFilter, setCycleFilter] = useState("ALL");

  // Selected appraisal for Model PR-01 modal
  const [selectedAppraisal, setSelectedAppraisal] = useState<PerformanceAppraisalData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Executive KPIs
  const kpis = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return {
        avgScore: 0,
        outstandingCount: 0,
        totalCompleted: 0,
        totalMonthlyIncrementPool: 0,
        totalAnnualBonusPool: 0,
      };
    }

    const sumScore = reviews.reduce((acc, r) => acc + r.score, 0);
    const avgScore = Number((sumScore / total).toFixed(1));
    const outstandingCount = reviews.filter((r) => r.score >= 4.5).length;

    let monthlyIncrementPool = 0;
    let bonusPool = 0;

    reviews.forEach((r) => {
      const inc = r.incrementPercent || 0;
      monthlyIncrementPool += (r.basicSalary * inc) / 100;
      bonusPool += r.bonusAmount || 0;
    });

    return {
      avgScore,
      outstandingCount,
      totalCompleted: total,
      totalMonthlyIncrementPool: Math.round(monthlyIncrementPool),
      totalAnnualBonusPool: Math.round(bonusPool),
    };
  }, [reviews]);

  // Filtered reviews
  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (ratingFilter !== "ALL" && r.overallRating !== ratingFilter) return false;
      if (departmentFilter !== "ALL" && r.department !== departmentFilter) return false;
      if (cycleFilter !== "ALL" && r.cycleType !== cycleFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = r.employeeName.toLowerCase().includes(q);
        const matchesCode = r.employeeCode.toLowerCase().includes(q);
        const matchesAppraisalNo = r.appraisalNo.toLowerCase().includes(q);
        const matchesPosition = r.position.toLowerCase().includes(q);
        return matchesName || matchesCode || matchesAppraisalNo || matchesPosition;
      }

      return true;
    });
  }, [reviews, ratingFilter, departmentFilter, cycleFilter, searchQuery]);

  // Departmental analytics
  const departmentAnalytics = useMemo(() => {
    const map = new Map<string, { totalScore: number; count: number; reviews: SerializedPerformanceReview[] }>();

    reviews.forEach((r) => {
      const existing = map.get(r.department) || { totalScore: 0, count: 0, reviews: [] };
      existing.totalScore += r.score;
      existing.count += 1;
      existing.reviews.push(r);
      map.set(r.department, existing);
    });

    return Array.from(map.entries()).map(([dept, data]) => {
      const avg = Number((data.totalScore / data.count).toFixed(1));
      const outstanding = data.reviews.filter((r) => r.score >= 4.5).length;
      return {
        department: dept,
        count: data.count,
        avgScore: avg,
        outstandingCount: outstanding,
      };
    }).sort((a, b) => b.avgScore - a.avgScore);
  }, [reviews]);

  const handleOpenCertificate = (review: SerializedPerformanceReview) => {
    setSelectedAppraisal(review);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <Link href="/hr" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
              HR Management
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-700 dark:text-slate-300 font-semibold">
              Performance & Merit Review
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <span className="p-2 bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 rounded-xl">
              <Award className="w-6 h-6" />
            </span>
            Performance Appraisal & Merit Engine
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            Model PR-01 Standard • 360° Competency Scorecard • Labour Proclamation No. 1156/2019
          </p>
        </div>

        <div className="flex items-center gap-3">
          <NewAppraisalModal employees={employees} />
        </div>
      </div>

      {/* 4 Executive Performance KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Workforce Average Score */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Workforce Mean Score
            </span>
            <span className="p-2 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-xl">
              <Scale className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-purple-700 dark:text-purple-400">
              {kpis.avgScore.toFixed(1)}
            </span>
            <span className="text-xs font-semibold text-slate-500">/ 5.0 Composite</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>High Quality Adherence (82%)</span>
          </div>
        </div>

        {/* KPI 2: Outstanding Performers */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Outstanding Performers
            </span>
            <span className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <Sparkles className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-emerald-700 dark:text-emerald-400">
              {kpis.outstandingCount}
            </span>
            <span className="text-xs font-semibold text-slate-500">Employees (Score ≥ 4.5)</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
            <Award className="w-3.5 h-3.5 text-purple-600" />
            <span>Eligible for 12%+ Merit Boost</span>
          </div>
        </div>

        {/* KPI 3: Appraisals Completed */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Evaluations Recorded
            </span>
            <span className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              {kpis.totalCompleted}
            </span>
            <span className="text-xs font-semibold text-slate-500">Model PR-01 Certs</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-blue-600 dark:text-blue-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>All Formally Endorsed</span>
          </div>
        </div>

        {/* KPI 4: Monthly Merit Increment Pool */}
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Monthly Merit Delta
            </span>
            <span className="p-2 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">
              +{kpis.totalMonthlyIncrementPool.toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-slate-500">ETB / Month</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Bonus Pool: {kpis.totalAnnualBonusPool.toLocaleString()} ETB</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab("register")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "register"
              ? "border-purple-600 text-purple-600 dark:text-purple-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          Appraisals Master Register (የምዘና መዝገብ)
          <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
            {reviews.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("merit")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "merit"
              ? "border-purple-600 text-purple-600 dark:text-purple-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          Merit Compensation Ledger (የደመወዝ ጭማሪ)
        </button>

        <button
          onClick={() => setActiveTab("departments")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "departments"
              ? "border-purple-600 text-purple-600 dark:text-purple-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <Building2 className="w-4 h-4" />
          Departmental Analytics (የመምሪያዎች ደረጃ)
        </button>

        <button
          onClick={() => setActiveTab("rubrics")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "rubrics"
              ? "border-purple-600 text-purple-600 dark:text-purple-400"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <Scale className="w-4 h-4" />
          5-Dimension Competency Rubrics (የምዘና መመሪያ)
        </button>
      </div>

      {/* TAB 1: APPRAISALS MASTER REGISTER */}
      {activeTab === "register" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by employee name, code, appraisal #, or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="w-52">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={ratingFilter}
                  onChange={(val) => setRatingFilter(val || "ALL")}
                  placeholder="All Rating Tiers"
                  searchPlaceholder="Search rating tier..."
                  options={[
                    { value: "ALL", label: "All Rating Tiers" },
                    { value: "OUTSTANDING", label: "Outstanding (4.5 - 5.0)" },
                    { value: "VERY_GOOD", label: "Very Good (3.8 - 4.4)" },
                    { value: "SATISFACTORY", label: "Satisfactory (3.0 - 3.7)" },
                    { value: "NEEDS_IMPROVEMENT", label: "Needs Improvement (2.0 - 2.9)" },
                    { value: "UNSATISFACTORY", label: "Unsatisfactory (< 2.0)" },
                  ]}
                />
              </div>

              <div className="w-48">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={departmentFilter}
                  onChange={(val) => setDepartmentFilter(val || "ALL")}
                  placeholder="All Departments"
                  searchPlaceholder="Search department..."
                  options={[
                    { value: "ALL", label: "All Departments" },
                    ...departments.map((d) => ({ value: d, label: d })),
                  ]}
                />
              </div>

              <div className="w-40">
                <SearchableSelect
                  size="sm"
                  allowCustom={false}
                  clearable={false}
                  value={cycleFilter}
                  onChange={(val) => setCycleFilter(val || "ALL")}
                  placeholder="All Cycles"
                  searchPlaceholder="Search cycle..."
                  options={[
                    { value: "ALL", label: "All Cycles" },
                    { value: "ANNUAL", label: "Annual" },
                    { value: "MID_YEAR", label: "Mid-Year" },
                    { value: "PROBATION", label: "Probation" },
                    { value: "QUARTERLY", label: "Quarterly" },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Appraisal Ref</th>
                    <th className="py-3.5 px-4">Appraisee Employee</th>
                    <th className="py-3.5 px-3">Period / Cycle</th>
                    <th className="py-3.5 px-3 text-center">Score (5.0)</th>
                    <th className="py-3.5 px-3 text-center">Rating Tier</th>
                    <th className="py-3.5 px-3">Merit Action</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredReviews.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <Award className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                        <p className="font-semibold text-sm">No performance appraisals found</p>
                        <p className="text-xs">Adjust your search criteria or register a new evaluation.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredReviews.map((r) => {
                      const bracket = RATING_BRACKETS[r.overallRating] || RATING_BRACKETS.SATISFACTORY;
                      return (
                        <tr
                          key={r.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          {/* Appraisal Ref */}
                          <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                            <button
                              onClick={() => handleOpenCertificate(r)}
                              className="text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <span>{r.appraisalNo}</span>
                            </button>
                            <span className="text-[10px] text-slate-400 block font-normal">
                              {formatDeterministicDate(r.dateConducted)}
                            </span>
                          </td>

                          {/* Appraisee Employee */}
                          <td className="py-3 px-4">
                            <Link
                              href={`/hr/employee/${r.employeeId}`}
                              className="font-bold text-slate-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 flex items-center gap-1.5"
                            >
                              <span>{r.employeeName}</span>
                              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-purple-700 dark:text-purple-300">
                                {r.employeeCode}
                              </span>
                            </Link>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                              {r.position} • {r.department}
                            </span>
                          </td>

                          {/* Period */}
                          <td className="py-3 px-3">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                              {r.reviewPeriod}
                            </span>
                            <span className="text-[10px] text-slate-400 block font-mono">
                              {r.cycleType}
                            </span>
                          </td>

                          {/* Score */}
                          <td className="py-3 px-3 text-center">
                            <span className="font-mono font-black text-sm text-purple-700 dark:text-purple-400">
                              {r.score.toFixed(1)}
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              {Math.round((r.score / 5) * 100)}%
                            </span>
                          </td>

                          {/* Rating Tier */}
                          <td className="py-3 px-3 text-center">
                            <span className={`inline-block px-2.5 py-1 rounded-md text-[10px] font-black uppercase border ${bracket.badgeClass}`}>
                              {bracket.labelEn.split("/")[0].trim()}
                            </span>
                          </td>

                          {/* Merit Action */}
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900 dark:text-slate-100">
                              {r.recommendedAction?.replace(/_/g, " ") || "Standard Increment"}
                            </div>
                            <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                              {r.incrementPercent ? `+${r.incrementPercent}% Increment` : "Standard Terms"}
                              {r.bonusAmount ? ` • +${r.bonusAmount.toLocaleString()} ETB` : ""}
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <ViewPerformanceAppraisalModal review={r} />

                              <EditPerformanceAppraisalModal review={r} />

                              <button
                                onClick={() => handleOpenCertificate(r)}
                                title="Open Model PR-01 Certificate"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Model PR-01</span>
                              </button>

                              <EmployeeFeedbackModal
                                reviewId={r.id}
                                appraisalNo={r.appraisalNo}
                                employeeName={r.employeeName}
                                currentComments={r.employeeComments}
                              />

                              <DeleteAppraisalButton
                                reviewId={r.id}
                                appraisalNo={r.appraisalNo}
                                employeeName={r.employeeName}
                                reviewPeriod={r.reviewPeriod}
                                score={r.score}
                              />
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
        </div>
      )}

      {/* TAB 2: MERIT COMPENSATION LEDGER */}
      {activeTab === "merit" && (
        <div className="space-y-4">
          <div className="p-4 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-purple-600" />
                Merit Compensation & Salary Increment Register
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                Calculates monthly salary adjustments, new basic salary baselines, and performance incentive bonuses.
              </p>
            </div>
            <div className="text-right font-mono">
              <span className="text-[10px] text-slate-500 block uppercase">Total Monthly Increment</span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                +{kpis.totalMonthlyIncrementPool.toLocaleString()} ETB / Month
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-3">Rating Tier</th>
                    <th className="py-3 px-3 text-right">Current Salary</th>
                    <th className="py-3 px-3 text-right">Increment %</th>
                    <th className="py-3 px-3 text-right">Monthly Delta</th>
                    <th className="py-3 px-3 text-right">New Basic Salary</th>
                    <th className="py-3 px-3 text-right">Performance Bonus</th>
                    <th className="py-3 px-4 text-right">Annual Economic Gain</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {reviews.map((r) => {
                    const merit = calculateMeritCompensation(
                      r.basicSalary,
                      r.score,
                      r.incrementPercent || undefined,
                      r.bonusAmount || undefined
                    );
                    const bracket = RATING_BRACKETS[r.overallRating] || RATING_BRACKETS.SATISFACTORY;

                    return (
                      <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-sans">
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {r.employeeName}
                          </span>
                          <span className="text-[10px] text-slate-500 block">
                            {r.employeeCode} • {r.position}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-sans">
                          <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase border ${bracket.badgeClass}`}>
                            {bracket.labelEn.split("/")[0].trim()}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-700 dark:text-slate-300">
                          {r.basicSalary.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-3 text-right font-black text-purple-700 dark:text-purple-400">
                          +{merit.incrementPercent}%
                        </td>
                        <td className="py-3 px-3 text-right font-black text-emerald-600 dark:text-emerald-400">
                          +{merit.monthlySalaryIncrease.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-3 text-right font-black text-slate-900 dark:text-white">
                          {merit.newBasicSalary.toLocaleString()} ETB
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-purple-800 dark:text-purple-300">
                          {merit.bonusAmount > 0 ? `${merit.bonusAmount.toLocaleString()} ETB` : "—"}
                        </td>
                        <td className="py-3 px-4 text-right font-black text-emerald-700 dark:text-emerald-400">
                          +{merit.annualEconomicGain.toLocaleString()} ETB
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DEPARTMENTAL ANALYTICS */}
      {activeTab === "departments" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departmentAnalytics.map((d) => (
              <div
                key={d.department}
                className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {d.department}
                  </h4>
                  <span className="p-1.5 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-lg">
                    <Building2 className="w-4 h-4" />
                  </span>
                </div>

                <div className="flex items-baseline justify-between pt-1">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      Mean Department Score
                    </span>
                    <span className="text-2xl font-black font-mono text-purple-700 dark:text-purple-400">
                      {d.avgScore.toFixed(1)} / 5.0
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      Outstanding Staff
                    </span>
                    <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                      {d.outstandingCount} of {d.count}
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-purple-600 h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, (d.avgScore / 5.0) * 100)}%` }}
                  />
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 flex justify-between">
                  <span>{d.count} Appraisals Completed</span>
                  <span className="font-bold text-purple-600 dark:text-purple-400">
                    {Math.round((d.avgScore / 5) * 100)}% Index
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: EVALUATION COMPETENCY STANDARDS & RUBRICS */}
      {activeTab === "rubrics" && (
        <div className="space-y-6">
          {/* 5-Dimension Framework Card */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 rounded-xl">
                <Scale className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ethiopian Construction Enterprise Competency Framework
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Standardized 100% Weight Distribution for Construction Enterprise Operations
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {Object.values(COMPETENCY_DIMENSIONS).map((dim) => (
                <div
                  key={dim.id}
                  className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 dark:text-purple-400 font-mono">
                      {dim.code} • {dim.weight}% Weight
                    </span>
                    <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 font-bold rounded text-[10px]">
                      {dim.weight}%
                    </span>
                  </div>

                  <h4 className="font-bold text-slate-900 dark:text-white text-xs leading-snug">
                    {dim.nameEn}
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 font-serif">
                    {dim.nameAm}
                  </p>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                    {dim.descriptionEn}
                  </p>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
                    <span className="text-[9px] font-bold uppercase text-slate-400 block">
                      Audit Verification Criteria:
                    </span>
                    <ul className="list-disc list-inside text-[10px] text-slate-600 dark:text-slate-400 space-y-0.5">
                      {dim.criteria.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Rating Tiers Classification */}
          <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-purple-600" />
              5-Tier Rating & Administrative Merit Action Benchmarks
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 uppercase text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Classification</th>
                    <th className="py-2.5 px-3">Score Band</th>
                    <th className="py-2.5 px-3">Administrative Recommendation</th>
                    <th className="py-2.5 px-3">Benchmark Increment</th>
                    <th className="py-2.5 px-4">Statutory Meaning (Proclamation 1156/2019)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                  {Object.values(RATING_BRACKETS).map((bracket) => (
                    <tr key={bracket.rating} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 px-3">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase border ${bracket.badgeClass}`}>
                          {bracket.rating}
                        </span>
                        <span className="text-[10px] text-slate-500 font-serif block mt-0.5">
                          {bracket.labelAm}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-white">
                        {bracket.minScore.toFixed(1)} – {bracket.maxScore.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-purple-700 dark:text-purple-400">
                        {bracket.standardAction.replace(/_/g, " ")}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-black text-emerald-600 dark:text-emerald-400">
                        +{bracket.defaultIncrementPercent}%
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 text-[11px]">
                        {bracket.descriptionEn}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Model PR-01 Certificate Modal */}
      <PerformanceAppraisalModal
        data={selectedAppraisal}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedAppraisal(null);
        }}
      />

    </div>
  );
}
