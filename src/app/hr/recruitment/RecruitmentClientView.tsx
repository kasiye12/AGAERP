"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Briefcase,
  Users,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  Building2,
  FileText,
  UserCheck,
  ChevronRight,
  TrendingUp,
  Award,
  ShieldCheck,
  ExternalLink,
  GraduationCap,
  Sparkles,
  Phone,
  Mail,
  SlidersHorizontal,
  Layers,
  ArrowRight,
} from "lucide-react";
import {
  NewJobPostingModal,
  EditJobPostingModal,
  NewApplicantModal,
  UpdateApplicantStageModal,
  OnboardApplicantModal,
  DeleteJobPostingButton,
  DeleteApplicantButton,
} from "./RecruitmentModals";
import { updateJobPostingStatus } from "./actions";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { formatDeterministicDate } from "@/lib/dateUtils";

interface Applicant {
  id: string;
  jobPostingId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  resumeUrl: string | null;
  status: string;
  appliedAt: Date | string;
  jobPosting?: {
    id: string;
    title: string;
    department: string;
  };
}

interface JobPosting {
  id: string;
  title: string;
  department: string;
  location: string;
  description: string;
  requirements: string;
  status: string;
  postedDate: Date | string;
  closingDate: Date | string | null;
  applicants: Applicant[];
}

export function RecruitmentClientView({
  postings,
  suggestedEmployeeCode,
}: {
  postings: JobPosting[];
  suggestedEmployeeCode: string;
}) {
  const [activeTab, setActiveTab] = useState<
    "requisitions" | "pipeline" | "directory" | "compliance"
  >("requisitions");
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Flatten all applicants with job metadata
  const allApplicants = useMemo(() => {
    return postings.flatMap((job) =>
      job.applicants.map((app) => ({
        ...app,
        jobPosting: {
          id: job.id,
          title: job.title,
          department: job.department,
        },
      }))
    );
  }, [postings]);

  // Executive KPI calculations
  const totalRequisitions = postings.length;
  const activeRequisitions = postings.filter((p) => p.status === "OPEN").length;
  const totalApplicants = allApplicants.length;
  const interviewingCount = allApplicants.filter(
    (a) => a.status === "INTERVIEWING" || a.status === "OFFERED"
  ).length;
  const hiredCount = allApplicants.filter((a) => a.status === "HIRED").length;

  // Filtered requisitions
  const filteredPostings = useMemo(() => {
    return postings.filter((p) => {
      const matchesSearch =
        p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.requirements.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesDept =
        departmentFilter === "ALL" || p.department === departmentFilter;

      const matchesStatus =
        statusFilter === "ALL" || p.status === statusFilter;

      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [postings, searchTerm, departmentFilter, statusFilter]);

  // Filtered applicants for directory
  const filteredApplicants = useMemo(() => {
    return allApplicants.filter((app) => {
      const fullName = `${app.firstName} ${app.lastName}`.toLowerCase();
      const matchesSearch =
        fullName.includes(searchTerm.toLowerCase()) ||
        app.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (app.phone && app.phone.includes(searchTerm)) ||
        (app.jobPosting &&
          app.jobPosting.title.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesDept =
        departmentFilter === "ALL" ||
        (app.jobPosting && app.jobPosting.department === departmentFilter);

      return matchesSearch && matchesDept;
    });
  }, [allApplicants, searchTerm, departmentFilter]);

  const departments = Array.from(new Set(postings.map((p) => p.department)));

  const PIPELINE_COLUMNS = [
    { key: "NEW", title: "New Applications", color: "blue", border: "border-blue-200 dark:border-blue-900/60", badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300" },
    { key: "INTERVIEWING", title: "Screening & Interview", color: "amber", border: "border-amber-200 dark:border-amber-900/60", badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300" },
    { key: "OFFERED", title: "Offer Extended", color: "purple", border: "border-purple-200 dark:border-purple-900/60", badge: "bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300" },
    { key: "HIRED", title: "Hired & Converted", color: "emerald", border: "border-emerald-200 dark:border-emerald-900/60", badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300" },
    { key: "REJECTED", title: "Archived / Disqualified", color: "slate", border: "border-slate-200 dark:border-slate-800", badge: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300" },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Talent Acquisition KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Active Requisitions
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {activeRequisitions}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              / {totalRequisitions} Total Requisitions
            </span>
          </div>
          <p className="mt-1 text-xs text-blue-600 dark:text-blue-400 font-medium">
            Open vacancies for project mobilization
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Talent Pipeline
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {totalApplicants}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Candidates Registered
            </span>
          </div>
          <p className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
            Across engineering, plant & HQ
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Technical Evaluation
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {interviewingCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              In Interview / Offer
            </span>
          </div>
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
            Technical panel and background checks
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Onboarded Staff
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {hiredCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Enrolled Employees
            </span>
          </div>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            100% Labour Proclamation compliant
          </p>
        </div>
      </div>

      {/* Control Bar & Action Modals */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search roles, candidates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Department Filter */}
          <div className="flex items-center gap-1.5 text-xs min-w-[200px]">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className="flex-1">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search department..."
                value={departmentFilter}
                onChange={setDepartmentFilter}
                options={[
                  { value: "ALL", label: "All Departments" },
                  ...departments.map((dept) => ({ value: dept, label: dept })),
                ]}
              />
            </div>
          </div>

          {/* Status Filter */}
          {activeTab === "requisitions" && (
            <div className="min-w-[180px]">
              <SearchableSelect
                size="sm"
                clearable={false}
                allowCustom={false}
                searchPlaceholder="Search status..."
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "ALL", label: "All Requisition Statuses" },
                  { value: "OPEN", label: "OPEN Only" },
                  { value: "CLOSED", label: "CLOSED Only" },
                ]}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <NewJobPostingModal />
          <NewApplicantModal
            jobs={postings.map((p) => ({
              id: p.id,
              title: p.title,
              department: p.department,
              location: p.location,
              description: p.description,
              requirements: p.requirements,
              status: p.status,
              postedDate: p.postedDate,
              closingDate: p.closingDate,
            }))}
          />
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm">
        <button
          onClick={() => setActiveTab("requisitions")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "requisitions"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Briefcase className="w-4 h-4" />
          Job Requisitions Master
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {filteredPostings.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("pipeline")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "pipeline"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Layers className="w-4 h-4" />
          Applicant Pipeline (Kanban)
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {allApplicants.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("directory")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "directory"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Users className="w-4 h-4" />
          Candidate Directory
          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {filteredApplicants.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("compliance")}
          className={`pb-3 font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "compliance"
              ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Statutory Compliance & Labour Matrix
        </button>
      </div>

      {/* TAB 1: REQUISITIONS MASTER */}
      {activeTab === "requisitions" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredPostings.length} of {postings.length} published job requisitions
            </span>
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => setViewMode("grid")}
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Cards Grid
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`px-2.5 py-1 text-xs font-medium rounded ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Table View
              </button>
            </div>
          </div>

          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredPostings.length === 0 ? (
                <div className="col-span-full p-12 text-center text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                  <Briefcase className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                  <p className="font-medium text-sm">No job requisitions found matching criteria.</p>
                </div>
              ) : (
                filteredPostings.map((job) => {
                  const daysLeft = job.closingDate
                    ? Math.ceil(
                        (new Date(job.closingDate).getTime() - new Date().getTime()) /
                          (1000 * 60 * 60 * 24)
                      )
                    : null;

                  return (
                    <div
                      key={job.id}
                      className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all p-6 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                              {job.department}
                            </span>
                            <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                              {job.title}
                            </h3>
                            <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 mt-1 space-x-3">
                              <span className="flex items-center">
                                <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400" />
                                {job.location}
                              </span>
                              <span className="flex items-center">
                                <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                                Posted {formatDeterministicDate(job.postedDate)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                                job.status === "OPEN"
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400"
                              }`}
                            >
                              {job.status}
                            </span>
                            <EditJobPostingModal job={job} />
                            <DeleteJobPostingButton id={job.id} title={job.title} />
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-2 leading-relaxed">
                          {job.description}
                        </p>

                        <div className="mt-3 p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-100 dark:border-slate-800 text-xs">
                          <strong className="text-slate-700 dark:text-slate-200">Requirements:</strong>{" "}
                          <span className="text-slate-500 dark:text-slate-400 line-clamp-1">
                            {job.requirements}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center">
                            <Users className="w-4 h-4 mr-1.5 text-blue-600" />
                            <strong>{job.applicants.length}</strong> Applicants:
                          </span>
                          <div className="flex items-center gap-1.5">
                            {["NEW", "INTERVIEWING", "OFFERED", "HIRED"].map((stage) => {
                              const count = job.applicants.filter((a) => a.status === stage).length;
                              if (count === 0) return null;
                              return (
                                <span
                                  key={stage}
                                  className="text-[10px] px-1.5 py-0.5 rounded font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                                  title={`${count} in ${stage}`}
                                >
                                  {stage.slice(0, 3)}: {count}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          {job.closingDate ? (
                            <span
                              className={`flex items-center ${
                                daysLeft !== null && daysLeft <= 7
                                  ? "text-rose-600 dark:text-rose-400 font-semibold"
                                  : "text-slate-500 dark:text-slate-400"
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5 mr-1" />
                              {daysLeft !== null && daysLeft > 0
                                ? `${daysLeft} days remaining`
                                : "Deadline Expired"}
                            </span>
                          ) : (
                            <span className="text-slate-400">Open until filled</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Job Title</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Applicants</th>
                    <th className="py-3 px-4">Posted Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPostings.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {job.title}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {job.department}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                        {job.location}
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-blue-600">
                        {job.applicants.length}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                        {formatDeterministicDate(job.postedDate)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            job.status === "OPEN"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                              : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {job.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1">
                        <EditJobPostingModal job={job} />
                        <DeleteJobPostingButton id={job.id} title={job.title} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: APPLICANT PIPELINE (KANBAN BOARD) */}
      {activeTab === "pipeline" && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {PIPELINE_COLUMNS.map((col) => {
            const candidatesInStage = allApplicants.filter(
              (a) => a.status === col.key
            );

            return (
              <div
                key={col.key}
                className={`bg-slate-50/70 dark:bg-slate-900/60 border ${col.border} rounded-xl p-3 flex flex-col min-h-[500px]`}
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-slate-800 mb-3">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {col.title}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${col.badge}`}
                  >
                    {candidatesInStage.length}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto">
                  {candidatesInStage.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400 italic">
                      No candidates in this stage
                    </div>
                  ) : (
                    candidatesInStage.map((app) => (
                      <div
                        key={app.id}
                        className="bg-white dark:bg-slate-900 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow transition-all space-y-2.5 text-left"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                              {app.firstName} {app.lastName}
                            </h4>
                            <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400 line-clamp-1">
                              {app.jobPosting?.title}
                            </p>
                          </div>
                          <DeleteApplicantButton
                            id={app.id}
                            name={`${app.firstName} ${app.lastName}`}
                          />
                        </div>

                        <div className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="w-3 h-3 text-slate-400 flex-shrink-0" />
                            <span className="truncate">{app.email}</span>
                          </div>
                          {app.phone && (
                            <div className="flex items-center gap-1.5 font-mono">
                              <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                              <span>{app.phone}</span>
                            </div>
                          )}
                        </div>

                        {app.resumeUrl && (
                          <div className="pt-1">
                            <a
                              href={app.resumeUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline"
                            >
                              <FileText className="w-3 h-3 mr-1" />
                              View CV / Portfolio
                            </a>
                          </div>
                        )}

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-1.5">
                          <UpdateApplicantStageModal applicant={app} />
                          <div className="flex items-center gap-1.5">
                            {(col.key === "OFFERED" || col.key === "HIRED") && (
                              <Link
                                href={`/hr/letters?template=OFFER_LETTER&name=${encodeURIComponent(
                                  `${app.firstName} ${app.lastName}`
                                )}&position=${encodeURIComponent(
                                  app.jobPosting?.title || ""
                                )}&dept=${encodeURIComponent(
                                  app.jobPosting?.department || ""
                                )}`}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60 rounded border border-emerald-200 dark:border-emerald-800"
                                title="Issue Official Employment Offer / Contract Letter"
                              >
                                <FileText className="w-3 h-3" />
                                <span>Offer Letter</span>
                              </Link>
                            )}
                            {col.key !== "HIRED" && (
                              <OnboardApplicantModal
                                applicant={app}
                                suggestedCode={suggestedEmployeeCode}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: CANDIDATE DIRECTORY */}
      {activeTab === "directory" && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Candidate Name</th>
                <th className="py-3 px-4">Applied Requisition</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Contact Details</th>
                <th className="py-3 px-4">Applied Date</th>
                <th className="py-3 px-4">Pipeline Stage</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredApplicants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No candidates found.
                  </td>
                </tr>
              ) : (
                filteredApplicants.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      {app.firstName} {app.lastName}
                    </td>
                    <td className="py-3 px-4 font-medium text-blue-600 dark:text-blue-400">
                      {app.jobPosting?.title}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {app.jobPosting?.department}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 space-y-0.5">
                      <div className="flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-400" /> {app.email}
                      </div>
                      {app.phone && (
                        <div className="flex items-center gap-1 font-mono text-[11px]">
                          <Phone className="w-3 h-3 text-slate-400" /> {app.phone}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                      {formatDeterministicDate(app.appliedAt)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          app.status === "HIRED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : app.status === "OFFERED"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
                            : app.status === "INTERVIEWING"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            : app.status === "REJECTED"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {(app.status === "OFFERED" || app.status === "HIRED") && (
                        <Link
                          href={`/hr/letters?template=OFFER_LETTER&name=${encodeURIComponent(
                            `${app.firstName} ${app.lastName}`
                          )}&position=${encodeURIComponent(
                            app.jobPosting?.title || ""
                          )}&dept=${encodeURIComponent(
                            app.jobPosting?.department || ""
                          )}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60 rounded-lg border border-emerald-200 dark:border-emerald-800 transition-colors"
                          title="Issue Official Employment Offer / Contract Letter"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Offer Letter</span>
                        </Link>
                      )}
                      <UpdateApplicantStageModal applicant={app} />
                      {app.status !== "HIRED" && (
                        <OnboardApplicantModal
                          applicant={app}
                          suggestedCode={suggestedEmployeeCode}
                        />
                      )}
                      <DeleteApplicantButton
                        id={app.id}
                        name={`${app.firstName} ${app.lastName}`}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: ETHIOPIAN STATUTORY RECRUITMENT & LABOUR COMPLIANCE */}
      {activeTab === "compliance" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center gap-3 text-blue-600 dark:text-blue-400">
                <ShieldCheck className="w-6 h-6" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ethiopian Labour Proclamation No. 1156/2019
                </h3>
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                    Article 14 — Equal Employment Opportunity & Non-Discrimination
                  </h4>
                  <p>
                    Strictly prohibits discrimination in hiring, remuneration, or work assignment on the grounds of nationality, sex, religion, political opinion, race, or ethnic origin. The Enterprise maintains transparent merit-based scoring matrices.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                    Article 11 — Probationary Period Limitations
                  </h4>
                  <p>
                    A contract of employment may provide for a probation period not exceeding <strong>sixty (60) consecutive working days</strong>. Probation must be agreed upon in writing at the time of recruitment, followed by written confirmation upon passing.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                    Articles 4 to 8 — Contract of Employment Particulars
                  </h4>
                  <p>
                    Every engagement must specify: (a) name and address of employer, (b) employee identity and credentials, (c) place of work, (d) position & salary rate, (e) duration of contract (indefinite vs definite project term).
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center gap-3 text-indigo-600 dark:text-indigo-400">
                <Building2 className="w-6 h-6" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  MoUI & ERA Site Staffing Standards
                </h3>
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                    ERA Technical Specifications Division 1000: Key Personnel
                  </h4>
                  <p>
                    Contractual key personnel (Project Manager, Resident Highway Engineer, Materials Engineer, Plant Manager) must possess verified MoUI practicing licenses and receive formal approval from the Supervising Consultant prior to site deployment.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                    POEPA & Private Organizations Employees Pension
                  </h4>
                  <p>
                    Under Proclamation No. 1268/2022, all permanent and temporary Ethiopian nationals recruited must be registered with the Private Organizations Employees Pension Authority (POEPA) within 30 days of hiring.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                    Ministry of Labour and Skills (MoLS) Job Vacancy Directives
                  </h4>
                  <p>
                    General construction contractor job vacancies must be declared to local public employment bureaus, adhering to local labor quota guidelines and worker safety certifications.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
