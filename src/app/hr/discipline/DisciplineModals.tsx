"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  AlertTriangle,
  Gavel,
  ShieldAlert,
  Scale,
  Calendar,
  User,
  Building,
  CheckCircle2,
  DollarSign,
  Clock,
  Check,
  X,
  Eye,
  Edit3,
} from "lucide-react";
import {
  recordDisciplinaryHearing,
  updateDisciplinaryRecord,
  updateDisciplinaryStatus,
  deleteDisciplinaryRecord,
} from "./actions";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  STATUTORY_OFFENSE_CATEGORIES,
  STATUTORY_SANCTION_TIERS,
  calculateStatutoryDailyWage,
  calculateFineAmount,
} from "@/lib/statutoryDiscipline";
import { SearchableSelect } from "@/components/common/SearchableSelect";

interface EmployeeOption {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  department: string;
  position: string;
  basicSalary: number;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
  location?: string | null;
}

export function RecordHearingModal({
  employees,
  projects,
}: {
  employees: EmployeeOption[];
  projects: ProjectOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || "");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ABSENTEEISM_CONSECUTIVE");
  const [selectedSanction, setSelectedSanction] = useState("SUMMARY_DISMISSAL");
  const [statutoryArticle, setStatutoryArticle] = useState(
    STATUTORY_OFFENSE_CATEGORIES["ABSENTEEISM_CONSECUTIVE"]?.statutoryArticle || "Article 27(1)(b)"
  );
  const [fineDays, setFineDays] = useState(0);
  const [suspensionDays, setSuspensionDays] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const selectedEmployee = employees.find((e) => e.id === selectedEmpId) || employees[0];
  const dailyWage = selectedEmployee ? calculateStatutoryDailyWage(selectedEmployee.basicSalary) : 0;
  const calculatedFine = fineDays > 0 ? calculateFineAmount(selectedEmployee?.basicSalary || 0, fineDays) : 0;

  const handleCategoryChange = (catKey: string) => {
    setSelectedCategory(catKey);
    const cat = STATUTORY_OFFENSE_CATEGORIES[catKey];
    if (cat) {
      setStatutoryArticle(cat.statutoryArticle);
      setSelectedSanction(cat.recommendedSanction);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.set("statutoryArticle", statutoryArticle);

    try {
      const res = await recordDisciplinaryHearing(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to record disciplinary order.");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg shadow-sm font-semibold text-xs tracking-wide transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>Institute Disciplinary Order (Model DC-01)</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-red-900 text-white">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-red-800 rounded-lg">
                  <Gavel className="w-5 h-5 text-white" />
                </span>
                <div>
                  <h3 className="font-bold text-sm">
                    Disciplinary Hearing &amp; Penalty Order (Model DC-01)
                  </h3>
                  <p className="text-[11px] text-red-200 font-serif">
                    የዲሲፕሊን ምርመራ እና የቅጣት ውሳኔ ትዕዛዝ ሰነድ (አዋጅ ቁጥር 1156/2019)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-red-200 hover:text-white p-1 rounded-lg hover:bg-red-800"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Row 1: Employee & Project */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Employee / Appointee (ሠራተኛ) *
                  </label>
                  <SearchableSelect
                    name="employeeId"
                    required
                    size="sm"
                    allowCustom={false}
                    value={selectedEmpId}
                    onChange={(val) => setSelectedEmpId(val)}
                    placeholder="-- Search Employee --"
                    searchPlaceholder="Search name, code, department..."
                    options={employees.map((emp) => ({
                      value: emp.id,
                      label: `${emp.firstName} ${emp.lastName}`,
                      subLabel: emp.department,
                      badge: emp.employeeCode,
                      badgeColor: "blue" as const,
                    }))}
                  />
                  {selectedEmployee && (
                    <div className="mt-1 text-[11px] text-slate-500 font-mono">
                      Basic: {selectedEmployee.basicSalary.toLocaleString()} ETB | Daily Wage: {dailyWage.toFixed(2)} ETB
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Construction Project Site (ሳይት)
                  </label>
                  <SearchableSelect
                    name="projectId"
                    size="sm"
                    allowCustom={false}
                    value={selectedProjectId}
                    onChange={(val) => setSelectedProjectId(val)}
                    placeholder="Head Office / General Operations"
                    searchPlaceholder="Search project code or name..."
                    options={projects.map((proj) => ({
                      value: proj.id,
                      label: proj.name,
                      badge: proj.code,
                      badgeColor: "blue" as const,
                    }))}
                  />
                </div>
              </div>

              {/* Row 2: Incident Date & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Incident Date (የተፈጸመበት ቀን) *
                  </label>
                  <input
                    type="date"
                    name="incidentDate"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    required
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Specific Site Location (የተፈጸመበት ቦታ) *
                  </label>
                  <input
                    type="text"
                    name="location"
                    defaultValue="Awash Project Site – Workshop Yard"
                    required
                    placeholder="e.g. Batching Plant / Office / Equipment Depot"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              {/* Row 3: Statutory Offense & Proclamation Article */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Statutory Offense Category (የጥፋት ዓይነት) *
                  </label>
                  <SearchableSelect
                    name="offenseCategory"
                    required
                    size="sm"
                    allowCustom={false}
                    clearable={false}
                    value={selectedCategory}
                    onChange={(val) => handleCategoryChange(val)}
                    placeholder="Select offense category..."
                    searchPlaceholder="Search offense category or article..."
                    options={Object.entries(STATUTORY_OFFENSE_CATEGORIES).map(([, def]) => ({
                      value: def.category,
                      label: def.nameEn,
                      badge: def.statutoryArticle,
                      badgeColor: "amber" as const,
                    }))}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Labour Proclamation 1156/2019 Citation *
                  </label>
                  <input
                    type="text"
                    value={statutoryArticle}
                    onChange={(e) => setStatutoryArticle(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-mono font-bold text-red-900 dark:text-red-400"
                  />
                </div>
              </div>

              {/* Row 4: Offense Narrative & Witnesses */}
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Detailed Narrative of Alleged Infraction (የጥፋቱ ዝርዝር መግለጫ) *
                  </label>
                  <textarea
                    name="offenseDetails"
                    rows={2}
                    required
                    placeholder="Provide specific factual details of what transpired, time of day, and impacts on project operations..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Witnesses &amp; Physical Evidence (ምስክሮችና ማስረጃዎች)
                    </label>
                    <input
                      type="text"
                      name="witnesses"
                      placeholder="e.g. Site Supervisor testimony, CCTV footage, gate logs"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Employee Plea (የሠራተኛው የእምነት ቃል)
                    </label>
                    <select
                      name="plea"
                      defaultValue="DENIED"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    >
                      <option value="ADMITTED">Admitted Guilt / ጥፋቱን አምኗል</option>
                      <option value="DENIED">Denied Charges / ክሱን አስተባብሏል</option>
                      <option value="NO_RESPONSE">No Response / መልስ አልሰጠም</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Employee Written Statement of Defense (የሠራተኛው የመከላከያ መልስ)
                  </label>
                  <textarea
                    name="employeeStatement"
                    rows={2}
                    placeholder="Enter written defense or rebuttal submitted by the accused worker..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg italic"
                  />
                </div>
              </div>

              {/* Row 5: Committee Sanction & Economic Penalties */}
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800 space-y-3">
                <div className="flex items-center gap-1.5 text-amber-900 dark:text-amber-300 font-bold">
                  <Gavel className="w-4 h-4" />
                  <span>Approved Disciplinary Measure &amp; Sanction Degree (የተወሰነው ቅጣት)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Sanction Degree *
                    </label>
                    <select
                      name="sanctionType"
                      value={selectedSanction}
                      onChange={(e) => setSelectedSanction(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold text-red-900 dark:text-red-400"
                    >
                      {Object.entries(STATUTORY_SANCTION_TIERS).map(([key, tier]) => (
                        <option key={key} value={key}>
                          {tier.nameEn} ({tier.nameAm})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Fine Days (የቀን ደመወዝ ቅጣት)
                    </label>
                    <input
                      type="number"
                      name="fineDays"
                      min="0"
                      max="30"
                      value={fineDays}
                      onChange={(e) => setFineDays(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                    {calculatedFine > 0 && (
                      <span className="text-[11px] text-red-700 font-mono font-bold block mt-0.5">
                        = {calculatedFine.toLocaleString()} ETB
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Suspension Days (የእገዳ ቀናት)
                    </label>
                    <input
                      type="number"
                      name="suspensionDays"
                      min="0"
                      max="60"
                      value={suspensionDays}
                      onChange={(e) => setSuspensionDays(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-amber-200 dark:border-amber-800/60">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Committee Chairperson (የኮሚቴው ሰብሳቢ) *
                    </label>
                    <input
                      type="text"
                      name="committeeChair"
                      defaultValue="Ato Solomon Girma"
                      required
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Employee / Trade Union Representative (የማኅበር ተወካይ)
                    </label>
                    <input
                      type="text"
                      name="unionRepName"
                      defaultValue="W/ro Martha Bekele (Union Rep)"
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg shadow-sm font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loading ? (
                    <span>Issuing Order...</span>
                  ) : (
                    <>
                      <Gavel className="w-4 h-4" />
                      <span>Issue Model DC-01 Order</span>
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

export function StatusActionModal({
  recordId,
  currentStatus,
  recordNo,
}: {
  recordId: string;
  currentStatus: string;
  recordNo: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [newStatus, setNewStatus] = useState(currentStatus);
  const [remarks, setRemarks] = useState("");

  const handleUpdate = async () => {
    setLoading(true);
    try {
      await updateDisciplinaryStatus(recordId, newStatus, remarks);
      setIsOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700"
      >
        Update Status
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Update Case Status – {recordNo}
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Select New Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-semibold"
                >
                  <option value="ACTIVE">Active (In Force)</option>
                  <option value="SANCTION_APPROVED">Sanction Approved &amp; Executed</option>
                  <option value="APPEALED">Appealed to Labour Relations Board</option>
                  <option value="CLEARED_EXONERATED">Cleared / Exonerated (ጥፋተኛ አይደሉም)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Hearing / Appeal Decision Remarks
                </label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={3}
                  placeholder="Enter committee justification or appeal board verdict..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                disabled={loading}
                className="px-4 py-1.5 bg-red-700 hover:bg-red-800 text-white font-semibold rounded-lg shadow-sm"
              >
                {loading ? "Updating..." : "Save Verdict"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ViewDisciplinaryRecordModal({
  record,
}: {
  record: {
    id: string;
    recordNo: string;
    employee: {
      employeeCode: string;
      firstName: string;
      lastName: string;
      department: string;
      position: string;
      basicSalary: any;
    };
    incidentDate: Date | string;
    incidentDateEth?: string | null;
    location: string;
    offenseCategory: string;
    statutoryArticle: string;
    offenseDetails: string;
    witnesses?: string | null;
    employeeStatement?: string | null;
    plea: string;
    sanctionType: string;
    fineAmount?: any | null;
    suspensionDays?: number | null;
    committeeChair: string;
    unionRepName?: string | null;
    status: string;
    hearingDate?: Date | string | null;
    effectiveDate: Date | string;
    appealDeadline?: Date | string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const sanction = STATUTORY_SANCTION_TIERS[record.sanctionType];
  const fine = record.fineAmount ? Number(record.fineAmount) : 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
        title="View 360° Disciplinary Hearing Dossier"
      >
        <Eye className="w-4 h-4 text-red-500" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      Model DC-01 Disciplinary Order Dossier
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border ${
                        record.status === "ACTIVE"
                          ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300"
                          : record.status === "SANCTION_APPROVED"
                          ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300"
                          : record.status === "CLEARED_EXONERATED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300"
                      }`}
                    >
                      {record.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                    Order No: {record.recordNo} • Issued: {formatDeterministicDate(record.effectiveDate)}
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
              {/* Employee Summary Card */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Accused Employee</span>
                  <span className="font-bold text-gray-900 dark:text-white mt-0.5 block truncate">
                    {record.employee.firstName} {record.employee.lastName}
                  </span>
                  <span className="text-[11px] font-mono text-red-600 dark:text-red-400 block">
                    {record.employee.employeeCode}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Position & Dept</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5 block truncate">
                    {record.employee.position}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {record.employee.department}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Incident Date</span>
                  <span className="font-medium text-gray-900 dark:text-white mt-0.5 block">
                    {formatDeterministicDate(record.incidentDate)}
                  </span>
                  <span className="text-[10px] text-slate-500 block font-mono">
                    {record.incidentDateEth || ""}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Site / Location</span>
                  <span className="font-medium text-gray-900 dark:text-white mt-0.5 block truncate">
                    {record.location}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Plea: {record.plea}
                  </span>
                </div>
              </div>

              {/* Statutory Offense Card */}
              <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/20 rounded-xl border border-rose-200 dark:border-rose-900/40 space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 dark:text-rose-400">
                    Statutory Offense Classification
                  </span>
                  <span className="font-mono text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    {record.statutoryArticle}
                  </span>
                </div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {record.offenseCategory}
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed italic bg-white/70 dark:bg-slate-900/50 p-2.5 rounded-lg border border-rose-100 dark:border-rose-900/30">
                  &ldquo;{record.offenseDetails}&rdquo;
                </p>
              </div>

              {/* Sanction & Penalties Card */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Graduated Sanction & Penalties
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center font-mono">
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 block">Sanction Tier</span>
                    <span className="font-bold text-slate-900 dark:text-white text-xs mt-0.5 block">
                      {sanction?.nameEn || record.sanctionType}
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 block">Financial Fine</span>
                    <span className="font-bold text-red-600 dark:text-red-400 text-xs mt-0.5 block">
                      {fine > 0 ? `${fine.toLocaleString()} ETB` : "None"}
                    </span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 block">Suspension</span>
                    <span className="font-bold text-purple-600 dark:text-purple-400 text-xs mt-0.5 block">
                      {record.suspensionDays ? `${record.suspensionDays} Days` : "None"}
                    </span>
                  </div>
                </div>

                {record.appealDeadline && (
                  <div className="flex justify-between items-center text-[11px] text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-700 font-mono">
                    <span>Statutory Appeal Window: 30 Working Days</span>
                    <span>Appeal Deadline: {formatDeterministicDate(record.appealDeadline)}</span>
                  </div>
                )}
              </div>

              {/* Witnesses & Employee Statement */}
              {(record.witnesses || record.employeeStatement) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {record.witnesses && (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        Witnesses & Evidence
                      </span>
                      <p className="text-slate-700 dark:text-slate-300">{record.witnesses}</p>
                    </div>
                  )}
                  {record.employeeStatement && (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        Employee Defense Statement
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 italic">&ldquo;{record.employeeStatement}&rdquo;</p>
                    </div>
                  )}
                </div>
              )}

              {/* Committee & Representation */}
              <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1 border-t border-slate-200 dark:border-slate-700">
                <span>Inquiry Committee Chair: {record.committeeChair}</span>
                <span>Union Rep: {record.unionRepName || "Appointed Shop Steward"}</span>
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

export function EditDisciplinaryRecordModal({
  record,
}: {
  record: {
    id: string;
    recordNo: string;
    employee: {
      firstName: string;
      lastName: string;
      employeeCode: string;
      basicSalary: any;
    };
    incidentDate: Date | string;
    location: string;
    offenseCategory: string;
    statutoryArticle: string;
    offenseDetails: string;
    witnesses?: string | null;
    employeeStatement?: string | null;
    plea: string;
    sanctionType: string;
    fineAmount?: any | null;
    suspensionDays?: number | null;
    committeeChair: string;
    unionRepName?: string | null;
    hearingDate?: Date | string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const formattedIncidentDate = typeof record.incidentDate === "string" 
    ? record.incidentDate.slice(0, 10) 
    : new Date(record.incidentDate).toISOString().slice(0, 10);

  const formattedHearingDate = record.hearingDate 
    ? (typeof record.hearingDate === "string" 
        ? record.hearingDate.slice(0, 10) 
        : new Date(record.hearingDate).toISOString().slice(0, 10))
    : "";

  const [incidentDate, setIncidentDate] = useState(formattedIncidentDate);
  const [location, setLocation] = useState(record.location);
  const [offenseCategory, setOffenseCategory] = useState(record.offenseCategory);
  const [statutoryArticle, setStatutoryArticle] = useState(record.statutoryArticle);
  const [offenseDetails, setOffenseDetails] = useState(record.offenseDetails);
  const [witnesses, setWitnesses] = useState(record.witnesses || "");
  const [employeeStatement, setEmployeeStatement] = useState(record.employeeStatement || "");
  const [plea, setPlea] = useState<"ADMITTED" | "DENIED" | "NO_CONTEST">(
    (record.plea as any) || "DENIED"
  );
  const [sanctionType, setSanctionType] = useState(record.sanctionType);
  const [fineAmount, setFineAmount] = useState<number | string>(record.fineAmount ? Number(record.fineAmount) : "");
  const [suspensionDays, setSuspensionDays] = useState<number | string>(record.suspensionDays || "");
  const [committeeChair, setCommitteeChair] = useState(record.committeeChair);
  const [unionRepName, setUnionRepName] = useState(record.unionRepName || "");
  const [hearingDate, setHearingDate] = useState(formattedHearingDate);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.append("id", record.id);
    formData.append("incidentDate", incidentDate);
    formData.append("location", location);
    formData.append("offenseCategory", offenseCategory);
    formData.append("statutoryArticle", statutoryArticle);
    formData.append("offenseDetails", offenseDetails);
    if (witnesses) formData.append("witnesses", witnesses);
    if (employeeStatement) formData.append("employeeStatement", employeeStatement);
    formData.append("plea", plea);
    formData.append("sanctionType", sanctionType);
    if (fineAmount !== "") formData.append("fineAmount", String(fineAmount));
    if (suspensionDays !== "") formData.append("suspensionDays", String(suspensionDays));
    if (committeeChair) formData.append("committeeChair", committeeChair);
    if (unionRepName) formData.append("unionRepName", unionRepName);
    if (hearingDate) formData.append("hearingDate", hearingDate);

    startTransition(async () => {
      const res = await updateDisciplinaryRecord(formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to update disciplinary record.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition-colors cursor-pointer"
        title="Edit Disciplinary Order"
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
                    Edit Disciplinary Order
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    Order No: {record.recordNo} • {record.employee.firstName} {record.employee.lastName} ({record.employee.employeeCode})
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
                    Incident Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={incidentDate}
                    onChange={(e) => setIncidentDate(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Incident Site / Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Offense Category *
                  </label>
                  <select
                    value={offenseCategory}
                    onChange={(e) => {
                      setOffenseCategory(e.target.value);
                      const def = Object.values(STATUTORY_OFFENSE_CATEGORIES).find(
                        (c) => c.nameEn === e.target.value || c.category === e.target.value
                      );
                      if (def) {
                        setStatutoryArticle(def.statutoryArticle);
                      }
                    }}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    {Object.entries(STATUTORY_OFFENSE_CATEGORIES).map(([key, def]) => (
                      <option key={key} value={def.category}>
                        {def.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Statutory Article Reference *
                  </label>
                  <input
                    type="text"
                    required
                    value={statutoryArticle}
                    onChange={(e) => setStatutoryArticle(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Offense Particulars *
                </label>
                <textarea
                  rows={2}
                  required
                  value={offenseDetails}
                  onChange={(e) => setOffenseDetails(e.target.value)}
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Employee Plea
                  </label>
                  <select
                    value={plea}
                    onChange={(e) => setPlea(e.target.value as any)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    <option value="ADMITTED">Admitted (ጥፋቱን አምኗል)</option>
                    <option value="DENIED">Denied (አስተባብሏል)</option>
                    <option value="NO_CONTEST">No Contest (ተቃውሞ የለውም)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Sanction Tier
                  </label>
                  <select
                    value={sanctionType}
                    onChange={(e) => setSanctionType(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  >
                    {Object.entries(STATUTORY_SANCTION_TIERS).map(([key, def]) => (
                      <option key={key} value={key}>
                        {def.nameEn} (Degree {def.degree})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Fine Amount (ETB)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={fineAmount}
                    onChange={(e) => setFineAmount(e.target.value)}
                    placeholder="e.g. 500"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Suspension Days
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={suspensionDays}
                    onChange={(e) => setSuspensionDays(e.target.value)}
                    placeholder="e.g. 5"
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Hearing Date
                  </label>
                  <input
                    type="date"
                    value={hearingDate}
                    onChange={(e) => setHearingDate(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Committee Chair
                  </label>
                  <input
                    type="text"
                    value={committeeChair}
                    onChange={(e) => setCommitteeChair(e.target.value)}
                    className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Witnesses & Evidence
                </label>
                <input
                  type="text"
                  value={witnesses}
                  onChange={(e) => setWitnesses(e.target.value)}
                  placeholder="Names or badge numbers of witnesses..."
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Employee Defense Statement
                </label>
                <textarea
                  rows={2}
                  value={employeeStatement}
                  onChange={(e) => setEmployeeStatement(e.target.value)}
                  placeholder="Employee's defense or mitigating circumstances..."
                  className="w-full text-xs rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-gray-900 dark:text-white"
                />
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

export function DeleteDisciplinaryButton({
  recordId,
  recordNo,
  employeeName,
  offenseCategory,
  sanctionType,
}: {
  recordId: string;
  recordNo?: string;
  employeeName?: string;
  offenseCategory?: string;
  sanctionType?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteDisciplinaryRecord(recordId);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to delete disciplinary record.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        disabled={isPending}
        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
        title="Delete Record"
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
                  Delete Disciplinary Record
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  Order No: {recordNo || recordId.slice(0, 8)}
                </p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs text-gray-600 dark:text-gray-300">
              <p>Are you sure you want to permanently delete this disciplinary record?</p>

              {(employeeName || offenseCategory || sanctionType) && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                  {employeeName && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Employee:</span>
                      <span className="font-bold text-gray-900 dark:text-white">{employeeName}</span>
                    </div>
                  )}
                  {offenseCategory && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Offense:</span>
                      <span className="font-semibold text-rose-600">{offenseCategory}</span>
                    </div>
                  )}
                  {sanctionType && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Sanction:</span>
                      <span className="font-bold text-slate-800 dark:text-white">{sanctionType}</span>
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
                Deleting this record will decrement the employee&apos;s active disciplinary count and log an entry in the enterprise HR audit trail.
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
