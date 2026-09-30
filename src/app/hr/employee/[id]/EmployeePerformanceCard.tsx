"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  Plus,
  Printer,
  ChevronRight,
  TrendingUp,
  Scale,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import {
  PerformanceAppraisalModal,
  PerformanceAppraisalData,
} from "@/components/common/PerformanceAppraisalModal";
import { RATING_BRACKETS } from "@/lib/performanceAppraisal";
import { formatDeterministicDate } from "@/lib/dateUtils";

interface EmployeePerformanceCardProps {
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    nameAmharic?: string | null;
    department: string;
    departmentAmharic?: string | null;
    position: string;
    positionAmharic?: string | null;
    grade?: string | null;
    hireDate: string;
    basicSalary: number;
  };
  reviews: Array<{
    id: string;
    appraisalNo?: string | null;
    reviewPeriod: string;
    cycleType?: string | null;
    score: number;
    overallRating?: string | null;
    qualityScore?: number | null;
    timelinessScore?: number | null;
    safetyScore?: number | null;
    leadershipScore?: number | null;
    resourceScore?: number | null;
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
  }>;
}

export function EmployeePerformanceCard({
  employee,
  reviews,
}: EmployeePerformanceCardProps) {
  const [selectedAppraisal, setSelectedAppraisal] = useState<PerformanceAppraisalData | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = (r: (typeof reviews)[0]) => {
    const data: PerformanceAppraisalData = {
      id: r.id,
      appraisalNo: r.appraisalNo || `PR-2024-${r.id.slice(-4).toUpperCase()}`,
      employeeId: employee.id,
      employeeCode: employee.employeeCode,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      employeeNameAmharic: employee.nameAmharic,
      department: employee.department,
      departmentAmharic: employee.departmentAmharic,
      position: employee.position,
      positionAmharic: employee.positionAmharic,
      grade: employee.grade,
      hireDate: employee.hireDate,
      basicSalary: employee.basicSalary,
      reviewPeriod: r.reviewPeriod,
      cycleType: r.cycleType || "ANNUAL",
      score: r.score,
      overallRating: r.overallRating || "SATISFACTORY",
      qualityScore: r.qualityScore || r.score,
      timelinessScore: r.timelinessScore || r.score,
      safetyScore: r.safetyScore || r.score,
      leadershipScore: r.leadershipScore || r.score,
      resourceScore: r.resourceScore || r.score,
      feedback: r.feedback,
      strengths: r.strengths,
      improvements: r.improvements,
      recommendedAction: r.recommendedAction,
      incrementPercent: r.incrementPercent,
      bonusAmount: r.bonusAmount,
      proposedGrade: r.proposedGrade,
      reviewerId: r.reviewerId,
      evaluatorName: r.evaluatorName,
      evaluatorTitle: r.evaluatorTitle,
      employeeComments: r.employeeComments,
      status: r.status,
      dateConducted: r.dateConducted,
    };

    setSelectedAppraisal(data);
    setIsOpen(true);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-purple-600" />
            Performance Appraisals &amp; Merit Review (ሞዴል ፒአር 01)
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            360° Competency Scoring, official Model PR-01 certificates, and administrative merit salary increments.
          </p>
        </div>
        <Link
          href="/hr/performance"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-xs transition"
        >
          <Award className="w-3.5 h-3.5" />
          <span>Performance Hub &rarr;</span>
        </Link>
      </div>

      {reviews.length === 0 ? (
        <div className="p-6 text-center text-xs text-gray-400">
          <p>No performance appraisals logged for this employee yet.</p>
          <Link
            href="/hr/performance"
            className="mt-2 inline-block text-purple-600 font-semibold hover:underline"
          >
            + Conduct First Performance Appraisal
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
            <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 uppercase text-[10px] font-semibold">
              <tr>
                <th className="py-2.5 px-3">Appraisal No</th>
                <th className="py-2.5 px-3">Review Period</th>
                <th className="py-2.5 px-3 text-center">Score (5.0)</th>
                <th className="py-2.5 px-3 text-center">Rating Tier</th>
                <th className="py-2.5 px-3">Merit Decision</th>
                <th className="py-2.5 px-3 text-right">Model PR-01 Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {reviews.map((r) => {
                const bracket = r.overallRating ? RATING_BRACKETS[r.overallRating] : null;
                return (
                  <tr key={r.id} className="hover:bg-gray-50/50">
                    <td className="py-2.5 px-3 font-mono font-bold text-purple-700 dark:text-purple-400">
                      {r.appraisalNo || `PR-2024-${r.id.slice(-4).toUpperCase()}`}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-white">
                      {r.reviewPeriod}
                      <span className="block text-[10px] text-gray-400 font-mono">
                        {r.cycleType || "ANNUAL"} • {formatDeterministicDate(r.dateConducted)}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-black text-sm text-purple-700 dark:text-purple-400">
                      {r.score.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${
                          bracket
                            ? bracket.badgeClass
                            : "bg-purple-100 text-purple-800 border-purple-300"
                        }`}
                      >
                        {r.overallRating || "SATISFACTORY"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-semibold text-gray-800 dark:text-gray-200 block">
                        {r.recommendedAction?.replace(/_/g, " ") || "Salary Increment"}
                      </span>
                      {r.incrementPercent && (
                        <span className="text-[10px] font-mono text-emerald-600 block">
                          +{r.incrementPercent}% Increment
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => handleOpen(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-semibold hover:bg-purple-100 text-[11px] cursor-pointer"
                      >
                        <Printer className="w-3 h-3" />
                        Print Model PR-01
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PerformanceAppraisalModal
        data={selectedAppraisal}
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          setSelectedAppraisal(null);
        }}
      />
    </div>
  );
}
