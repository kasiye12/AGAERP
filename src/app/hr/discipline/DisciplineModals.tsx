"use client";

import React, { useState } from "react";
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
} from "lucide-react";
import {
  recordDisciplinaryHearing,
  updateDisciplinaryStatus,
  deleteDisciplinaryRecord,
} from "./actions";
import {
  STATUTORY_OFFENSE_CATEGORIES,
  STATUTORY_SANCTION_TIERS,
  calculateStatutoryDailyWage,
  calculateFineAmount,
} from "@/lib/statutoryDiscipline";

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
                  <select
                    name="employeeId"
                    value={selectedEmpId}
                    onChange={(e) => setSelectedEmpId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-medium"
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.firstName} {emp.lastName} ({emp.employeeCode}) – {emp.department}
                      </option>
                    ))}
                  </select>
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
                  <select
                    name="projectId"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    <option value="">Head Office / General Operations</option>
                    {projects.map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.code} – {proj.name}
                      </option>
                    ))}
                  </select>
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
                  <select
                    name="offenseCategory"
                    value={selectedCategory}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-medium"
                  >
                    {Object.entries(STATUTORY_OFFENSE_CATEGORIES).map(([key, def]) => (
                      <option key={key} value={def.category}>
                        {def.nameEn} ({def.statutoryArticle})
                      </option>
                    ))}
                  </select>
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

export function DeleteDisciplinaryButton({ recordId }: { recordId: string }) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to permanently delete this disciplinary record?")) return;
    setLoading(true);
    try {
      await deleteDisciplinaryRecord(recordId);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
      title="Delete Record"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
