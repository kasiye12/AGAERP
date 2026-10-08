"use client";

import React, { useState } from "react";
import {
  Building2,
  Users,
  DollarSign,
  Award,
  Layers,
  Search,
  Plus,
  Download,
  ShieldCheck,
  Briefcase,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import {
  NewOrgUnitModal,
  NewSalaryGradeModal,
} from "./OrganizationModals";

export function OrganizationClientView({
  units,
  grades,
  employeeCount,
}: {
  units: any[];
  grades: any[];
  employeeCount: number;
}) {
  const [activeTab, setActiveTab] = useState<"hierarchy" | "grades" | "statutory">("hierarchy");
  const [showUnitModal, setShowUnitModal] = useState(false);
  const [showGradeModal, setShowGradeModal] = useState(false);

  // Compute metrics
  const totalCapacity = units.reduce((acc, u) => acc + (u.totalStaffCount || 0), 0);
  const avgMidpoint = grades.length > 0
    ? grades.reduce((acc, g) => acc + Number(g.midpointSalary || 0), 0) / grades.length
    : 0;

  const exportGradesCsv = () => {
    const headers = [
      "Grade Code",
      "Grade Name",
      "Amharic Name",
      "Minimum Salary (ETB)",
      "Midpoint Salary (ETB)",
      "Maximum Salary (ETB)",
      "Transport Allow (ETB)",
      "Housing Allow (ETB)",
      "Telecom Allow (ETB)",
      "Min Experience (Years)",
      "Minimum Education",
    ];

    const rows = grades.map((g) => [
      g.gradeCode,
      `"${g.gradeName.replace(/"/g, '""')}"`,
      `"${g.gradeNameAmharic.replace(/"/g, '""')}"`,
      g.minimumSalary,
      g.midpointSalary,
      g.maximumSalary,
      g.transportAllowance,
      g.housingAllowance,
      g.communicationAllowance,
      g.minExperienceYears,
      `"${g.minimumEducation.replace(/"/g, '""')}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `TNT_Salary_Grade_Scales_OM02_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Org Units & Divisions
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              {units.length} Divisions
            </p>
            <span className="text-[11px] text-slate-400">Hierarchy Levels 1-4</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Salary Grade Bands
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              {grades.length} Grades
            </p>
            <span className="text-[11px] text-slate-400">Grades I through X Structure</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Workforce
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              {employeeCount} Staff
            </p>
            <span className="text-[11px] text-slate-400">Total Capacity: {totalCapacity}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Avg Midpoint Salary
            </span>
            <p className="text-xl font-black text-slate-900 dark:text-white">
              ETB {(avgMidpoint / 1000).toFixed(1)}k
            </p>
            <span className="text-[11px] text-slate-400">Monthly Compensation Base</span>
          </div>
        </div>
      </div>

      {/* Desk Switcher & Action Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setActiveTab("hierarchy")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "hierarchy"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Organizational Tree (HR-OM-002)
          </button>
          <button
            onClick={() => setActiveTab("grades")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "grades"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Salary Grade Scales (HR-OM-014) ({grades.length})
          </button>
          <button
            onClick={() => setActiveTab("statutory")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === "statutory"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            Statutory Framework (HR-OM-017)
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {activeTab === "grades" && (
            <button
              onClick={exportGradesCsv}
              title="Export Salary Scales CSV"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              <Download className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={() => setShowUnitModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Unit
          </button>

          <button
            onClick={() => setShowGradeModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Salary Band
          </button>
        </div>
      </div>

      {/* Tab 1: Organization Hierarchy Tree Desk */}
      {activeTab === "hierarchy" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-2">
              Corporate Governance & Division Structure Tree (HR-OM-002)
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Organizational hierarchy linking Board of Directors, Managing Director Executive Office, and 5 Core Operational Divisions.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {units.map((unit) => (
                <div
                  key={unit.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 transition-all bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                        {unit.code}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-slate-500">
                        {unit.unitType}
                      </span>
                    </div>

                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {unit.name}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {unit.nameAmharic}
                    </p>

                    <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500 text-[11px]">Head Position:</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 text-[11px]">
                          {unit.headPosition}
                        </span>
                      </div>
                      {unit.headEmployeeName && (
                        <div className="flex justify-between">
                          <span className="text-slate-500 text-[11px]">Incumbent:</span>
                          <span className="font-semibold text-blue-600 dark:text-blue-400 text-[11px]">
                            {unit.headEmployeeName}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
                    <span className="text-[11px] text-slate-500">Staff Allocation:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {unit.totalStaffCount} Members
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Salary Grade Scales Desk */}
      {activeTab === "grades" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Master 10-Tier Salary Grade Scale Matrix (Form Model OM-02 / HR-OM-014)
            </h3>
            <p className="text-[11px] text-slate-500">
              Statutory base salary brackets (Min / Mid / Max in ETB), allowances, educational qualifications, and competency profiles.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                  <th className="p-3.5">Grade</th>
                  <th className="p-3.5">Grade Designation</th>
                  <th className="p-3.5 text-right">Minimum</th>
                  <th className="p-3.5 text-right">Midpoint</th>
                  <th className="p-3.5 text-right">Maximum</th>
                  <th className="p-3.5 text-right">Transport</th>
                  <th className="p-3.5 text-right">Housing</th>
                  <th className="p-3.5">Min Education</th>
                  <th className="p-3.5">Min Exp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {grades.map((grade) => (
                  <tr key={grade.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                    <td className="p-3.5 font-mono font-bold text-blue-600 dark:text-blue-400">
                      {grade.gradeCode}
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900 dark:text-white">{grade.gradeName}</div>
                      <div className="text-[10px] text-slate-500">{grade.gradeNameAmharic}</div>
                    </td>
                    <td className="p-3.5 font-mono text-right text-slate-700 dark:text-slate-300">
                      {Number(grade.minimumSalary).toLocaleString()}
                    </td>
                    <td className="p-3.5 font-mono text-right font-bold text-slate-900 dark:text-white">
                      {Number(grade.midpointSalary).toLocaleString()}
                    </td>
                    <td className="p-3.5 font-mono text-right text-slate-700 dark:text-slate-300">
                      {Number(grade.maximumSalary).toLocaleString()}
                    </td>
                    <td className="p-3.5 font-mono text-right text-amber-600">
                      {Number(grade.transportAllowance).toLocaleString()}
                    </td>
                    <td className="p-3.5 font-mono text-right text-emerald-600">
                      {Number(grade.housingAllowance).toLocaleString()}
                    </td>
                    <td className="p-3.5 text-slate-700 dark:text-slate-300">
                      {grade.minimumEducation}
                    </td>
                    <td className="p-3.5 font-mono text-slate-600">
                      {grade.minExperienceYears} yrs
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Statutory Framework Desk */}
      {activeTab === "statutory" && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
            Ethiopian Statutory Labor Law & Cost-Sharing Governance (HR-OM-017)
          </h3>
          <p className="text-xs text-slate-500">
            Compliance parameters governing employment contracts, pension contributions, and salary allowances under Labour Proclamation No. 1156/2019 and Income Tax Proclamation No. 979/2016.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <span className="font-bold text-xs text-blue-700 dark:text-blue-300 block mb-1">
                1. Statutory Pension (POEPA)
              </span>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                7% employee withholding + 11% employer contribution = 18% total POEPA remittance mandated by Proclamation No. 1268/2022.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <span className="font-bold text-xs text-amber-700 dark:text-amber-300 block mb-1">
                2. Transport Allowance Exemption
              </span>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Up to 2,200 ETB/month is exempt from Employment Income Tax under Ministry of Finance Directives; excess is added to gross taxable income.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <span className="font-bold text-xs text-emerald-700 dark:text-emerald-300 block mb-1">
                3. Annual Leave Accrual Formula
              </span>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                16 working days for the first year of service, plus 1 additional working day for every additional two full years of continuous tenure (Art. 77).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showUnitModal && (
        <NewOrgUnitModal
          parentUnits={units.map((u) => ({ id: u.id, name: u.name, code: u.code }))}
          onClose={() => setShowUnitModal(false)}
        />
      )}

      {showGradeModal && (
        <NewSalaryGradeModal
          onClose={() => setShowGradeModal(false)}
        />
      )}
    </div>
  );
}
