"use client";

import { useState } from "react";
import {
  createJobPosting,
  updateJobPosting,
  deleteJobPosting,
  updateJobPostingStatus,
  createApplicant,
  updateApplicantStage,
  hireAndOnboardApplicant,
  deleteApplicant,
} from "./actions";
import {
  Plus,
  Briefcase,
  UserPlus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  UserCheck,
  ChevronRight,
  Sparkles,
  Building2,
  FileText,
  CreditCard,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { SearchableSelect } from "@/components/common/SearchableSelect";

const DEPARTMENTS = [
  "Engineering",
  "Logistics & Workshop",
  "Quality & HSE",
  "Finance & Accounts",
  "Human Resources",
  "Procurement & Supply Chain",
  "General Services & Security",
];

interface JobPostingData {
  id: string;
  title: string;
  department: string;
  location: string;
  description: string;
  requirements: string;
  status: string;
  postedDate: Date | string;
  closingDate: Date | string | null;
  applicants?: any[];
}

interface ApplicantData {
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
    title: string;
    department: string;
  };
}

export function NewJobPostingModal({
  onCreated,
}: {
  onCreated?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [status, setStatus] = useState("OPEN");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createJobPosting(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onCreated) onCreated();
    } else {
      setError(res.message || "Failed to create requisition");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all focus:ring-2 focus:ring-blue-500 focus:outline-none"
      >
        <Plus className="w-4 h-4 mr-2" />
        New Job Requisition
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Create Staff Requisition
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Draft an authorized vacancy notice adhering to Ethiopian MoLS & ERA Standards.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Job Title / Requisition Role *
                  </label>
                  <input
                    type="text"
                    name="title"
                    required
                    placeholder="e.g. Senior Highway Design Engineer"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Functional Department *
                  </label>
                  <SearchableSelect
                    name="department"
                    clearable={false}
                    allowCustom
                    required
                    searchPlaceholder="Search department..."
                    value={department}
                    onChange={setDepartment}
                    options={DEPARTMENTS.map((dept) => ({ value: dept, label: dept }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Duty Station / Location *
                  </label>
                  <input
                    type="text"
                    name="location"
                    required
                    placeholder="e.g. Modjo-Batu Expressway Site / Addis HQ"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Application Closing Deadline
                  </label>
                  <input
                    type="date"
                    name="closingDate"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Requisition Status
                  </label>
                  <SearchableSelect
                    name="status"
                    clearable={false}
                    allowCustom={false}
                    searchPlaceholder="Search status..."
                    value={status}
                    onChange={setStatus}
                    options={[
                      { value: "OPEN", label: "OPEN (Accepting Applications)" },
                      { value: "CLOSED", label: "CLOSED (Evaluation Only)" },
                    ]}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Job Description & Primary Responsibilities *
                  </label>
                  <textarea
                    name="description"
                    rows={3}
                    required
                    placeholder="Detail core operational duties, reporting lines, project deliverables, and equipment/supervisory scope..."
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Mandatory Qualifications & Minimum Requirements *
                  </label>
                  <textarea
                    name="requirements"
                    rows={3}
                    required
                    placeholder="e.g. BSc/MSc in Civil Engineering, 8+ years experience, valid PE practicing license issued by MoUI, English & Amharic fluency..."
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? "Publishing..." : "Authorize & Post Requisition"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function EditJobPostingModal({
  job,
  onUpdated,
}: {
  job: JobPostingData;
  onUpdated?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [department, setDepartment] = useState(job.department || DEPARTMENTS[0]);
  const [status, setStatus] = useState(job.status || "OPEN");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("id", job.id);
    const res = await updateJobPosting(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onUpdated) onUpdated();
    } else {
      setError(res.message || "Failed to update requisition");
    }
  }

  const defaultClosingDate = job.closingDate
    ? new Date(job.closingDate).toISOString().split("T")[0]
    : "";

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors"
        title="Edit Requisition"
      >
        <Edit2 className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Edit2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Edit Requisition: {job.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Update role specifications, requirements, or closing deadline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    name="title"
                    defaultValue={job.title}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Department *
                  </label>
                  <SearchableSelect
                    name="department"
                    clearable={false}
                    allowCustom
                    required
                    searchPlaceholder="Search department..."
                    value={department}
                    onChange={setDepartment}
                    options={DEPARTMENTS.map((dept) => ({ value: dept, label: dept }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Location / Duty Station *
                  </label>
                  <input
                    type="text"
                    name="location"
                    defaultValue={job.location}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Closing Deadline
                  </label>
                  <input
                    type="date"
                    name="closingDate"
                    defaultValue={defaultClosingDate}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <SearchableSelect
                    name="status"
                    clearable={false}
                    allowCustom={false}
                    searchPlaceholder="Search status..."
                    value={status}
                    onChange={setStatus}
                    options={[
                      { value: "OPEN", label: "OPEN (Accepting Applications)" },
                      { value: "CLOSED", label: "CLOSED (Evaluation Only)" },
                      { value: "CANCELLED", label: "CANCELLED" },
                    ]}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Job Description *
                  </label>
                  <textarea
                    name="description"
                    rows={3}
                    defaultValue={job.description}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Requirements & Qualifications *
                  </label>
                  <textarea
                    name="requirements"
                    rows={3}
                    defaultValue={job.requirements}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function NewApplicantModal({
  jobs,
  defaultJobId,
  onCreated,
}: {
  jobs: JobPostingData[];
  defaultJobId?: string;
  onCreated?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobPostingId, setJobPostingId] = useState(defaultJobId || (jobs[0] ? jobs[0].id : ""));

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createApplicant(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onCreated) onCreated();
    } else {
      setError(res.message || "Failed to register candidate");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center justify-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all focus:ring-2 focus:ring-emerald-500 focus:outline-none"
      >
        <UserPlus className="w-4 h-4 mr-2" />
        Add Candidate
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  Register Candidate Profile
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Add an applicant into the candidate tracking pipeline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Job Requisition *
                </label>
                <SearchableSelect
                  name="jobPostingId"
                  clearable={false}
                  allowCustom={false}
                  required
                  placeholder="Select job requisition..."
                  searchPlaceholder="Search requisition title or department..."
                  value={jobPostingId}
                  onChange={setJobPostingId}
                  options={jobs.map((j) => ({
                    value: j.id,
                    label: j.title,
                    subLabel: j.department,
                  }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    required
                    placeholder="e.g. Dawit"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Last Name / Grandfather *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    required
                    placeholder="e.g. Haile"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="candidate@domain.com"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number (ET)
                  </label>
                  <input
                    type="text"
                    name="phone"
                    placeholder="+251 9..."
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Resume / Portfolio URL or Vault Link
                </label>
                <input
                  type="text"
                  name="resumeUrl"
                  placeholder="https://documents.local/resumes/candidate.pdf"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Initial Pipeline Stage
                </label>
                <select
                  name="status"
                  defaultValue="NEW"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="NEW">NEW (Application Received)</option>
                  <option value="INTERVIEWING">INTERVIEWING (Shortlisted)</option>
                  <option value="OFFERED">OFFERED (Offer Extended)</option>
                </select>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? "Registering..." : "Submit Candidate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function UpdateApplicantStageModal({
  applicant,
  onUpdated,
}: {
  applicant: ApplicantData;
  onUpdated?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStageChange(newStage: string) {
    setLoading(true);
    setError(null);
    const res = await updateApplicantStage(applicant.id, newStage);
    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onUpdated) onUpdated();
    } else {
      setError(res.message || "Failed to update stage");
    }
  }

  const STAGES = [
    { key: "NEW", label: "New Application", color: "bg-blue-50 text-blue-700 border-blue-200" },
    { key: "INTERVIEWING", label: "Interview & Screening", color: "bg-amber-50 text-amber-700 border-amber-200" },
    { key: "OFFERED", label: "Offer Extended", color: "bg-purple-50 text-purple-700 border-purple-200" },
    { key: "HIRED", label: "Hired & Converted", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    { key: "REJECTED", label: "Disqualified / Archived", color: "bg-rose-50 text-rose-700 border-rose-200" },
  ];

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
      >
        Advance Stage
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md p-6 text-left">
            <div className="flex justify-between items-start pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Update Candidate Stage
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Candidate: <strong className="text-slate-700 dark:text-slate-300">{applicant.firstName} {applicant.lastName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-xs">
                {error}
              </div>
            )}

            <div className="mt-4 space-y-2">
              {STAGES.map((s) => (
                <button
                  key={s.key}
                  disabled={loading || applicant.status === s.key}
                  onClick={() => handleStageChange(s.key)}
                  className={`w-full text-left p-3 rounded-lg border text-xs font-medium flex items-center justify-between transition-all ${
                    applicant.status === s.key
                      ? "bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-400 cursor-default"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        s.key === "NEW"
                          ? "bg-blue-500"
                          : s.key === "INTERVIEWING"
                          ? "bg-amber-500"
                          : s.key === "OFFERED"
                          ? "bg-purple-500"
                          : s.key === "HIRED"
                          ? "bg-emerald-500"
                          : "bg-rose-500"
                      }`}
                    />
                    <span>{s.label}</span>
                  </div>
                  {applicant.status === s.key && (
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Current
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OnboardApplicantModal({
  applicant,
  suggestedCode,
  onOnboarded,
}: {
  applicant: ApplicantData;
  suggestedCode: string;
  onOnboarded?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onboardDept, setOnboardDept] = useState(applicant.jobPosting?.department || "Engineering");
  const [onboardEmpType, setOnboardEmpType] = useState("PERMANENT");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.append("applicantId", applicant.id);

    const res = await hireAndOnboardApplicant(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onOnboarded) onOnboarded();
    } else {
      setError(res.message || "Failed to onboard applicant to employee master");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
        title="Convert to Permanent / Temporary Employee"
      >
        <UserCheck className="w-3.5 h-3.5 mr-1.5" />
        Hire & Onboard
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-emerald-50/50 dark:bg-emerald-950/20">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  Staff Onboarding & Contract Conversion Wizard
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Onboard <strong className="text-emerald-700 dark:text-emerald-300">{applicant.firstName} {applicant.lastName}</strong> into active Enterprise personnel master.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <span>
                  Complies with Ethiopian Labour Proclamation No. 1156/2019: Mandatory employment particulars, POEPA pension registration, and CBE salary account routing.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Employee ID Code *
                  </label>
                  <input
                    type="text"
                    name="employeeCode"
                    defaultValue={suggestedCode}
                    required
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Employment Modality *
                  </label>
                  <SearchableSelect
                    name="employmentType"
                    clearable={false}
                    allowCustom={false}
                    searchPlaceholder="Search employment modality..."
                    value={onboardEmpType}
                    onChange={setOnboardEmpType}
                    options={[
                      { value: "PERMANENT", label: "PERMANENT (Indefinite Contract)" },
                      { value: "TEMPORARY", label: "TEMPORARY (Project Fixed-Term)" },
                      { value: "APPRENTICE", label: "APPRENTICE (Technical Graduate)" },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    defaultValue={applicant.firstName}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    defaultValue={applicant.lastName}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assigned Department *
                  </label>
                  <SearchableSelect
                    name="department"
                    clearable={false}
                    allowCustom
                    required
                    searchPlaceholder="Search department..."
                    value={onboardDept}
                    onChange={setOnboardDept}
                    options={DEPARTMENTS.map((dept) => ({ value: dept, label: dept }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Official Position Title *
                  </label>
                  <input
                    type="text"
                    name="position"
                    defaultValue={applicant.jobPosting?.title || "Senior Engineer"}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Contractual Basic Salary (ETB/Month) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="basicSalary"
                    defaultValue="45000"
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Effective Joining Date *
                  </label>
                  <input
                    type="date"
                    name="hireDate"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Gender
                  </label>
                  <select
                    name="gender"
                    defaultValue="MALE"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Salary Grade & Scale
                  </label>
                  <input
                    type="text"
                    name="grade"
                    placeholder="e.g. Grade IX / Step 3"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ethiopian TIN Number
                  </label>
                  <input
                    type="text"
                    name="tinNumber"
                    placeholder="0012345678"
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    POEPA Pension Number
                  </label>
                  <input
                    type="text"
                    name="pensionId"
                    placeholder="PEN-2026-..."
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bank Account (CBE / Awash / Dashen)
                  </label>
                  <input
                    type="text"
                    name="bankAccount"
                    placeholder="CBE 1000123456789"
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? "Enrolling..." : "Execute Contract & Onboard to Staff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function DeleteJobPostingButton({
  id,
  title,
  onDeleted,
}: {
  id: string;
  title: string;
  onDeleted?: () => void;
}) {
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm(`Are you sure you want to delete job requisition "${title}"? This will also remove any candidate profiles linked to this opening.`)) {
      return;
    }
    setLoading(true);
    const res = await deleteJobPosting(id);
    setLoading(false);
    if (res.success && onDeleted) {
      onDeleted();
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1.5 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md transition-colors disabled:opacity-50"
      title="Delete Requisition"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}

export function DeleteApplicantButton({
  id,
  name,
  onDeleted,
}: {
  id: string;
  name: string;
  onDeleted?: () => void;
}) {
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm(`Are you sure you want to remove applicant "${name}"?`)) {
      return;
    }
    setLoading(true);
    const res = await deleteApplicant(id);
    setLoading(false);
    if (res.success && onDeleted) {
      onDeleted();
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded transition-colors disabled:opacity-50"
      title="Delete Candidate Record"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}
