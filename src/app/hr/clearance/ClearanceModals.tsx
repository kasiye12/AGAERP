"use client";

import React, { useState, useMemo } from "react";
import {
  Plus,
  Trash2,
  AlertTriangle,
  Award,
  ShieldCheck,
  Scale,
  Calendar,
  User,
  Building,
  CheckCircle2,
  DollarSign,
  Clock,
  Check,
  FileText,
  Briefcase,
} from "lucide-react";
import {
  initiateClearanceProcess,
  toggleDepartmentClearance,
  disburseTerminalBenefit,
  deleteClearanceRecord,
} from "./actions";
import {
  STATUTORY_TERMINATION_TYPES,
  CLEARANCE_DEPARTMENTS,
  calculateStatutorySeverance,
  calculateStatutoryDailyWage,
} from "@/lib/statutoryClearance";

interface EmployeeOption {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  department: string;
  position: string;
  basicSalary: number;
  hireDate: string;
}

interface ProjectOption {
  id: string;
  code: string;
  name: string;
}

export function InitiateClearanceModal({
  employees,
  projects,
}: {
  employees: EmployeeOption[];
  projects: ProjectOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || "");
  const [terminationType, setTerminationType] = useState("EXPIRY_OF_CONTRACT");
  const [terminationDateStr, setTerminationDateStr] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [unusedLeaveDays, setUnusedLeaveDays] = useState(16);
  const [noticeDays, setNoticeDays] = useState(0);
  const [deductions, setDeductions] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const selectedEmployee = employees.find((e) => e.id === selectedEmpId) || employees[0];

  const calculation = useMemo(() => {
    if (!selectedEmployee) return null;
    const hire = new Date(selectedEmployee.hireDate);
    const term = new Date(terminationDateStr);
    return calculateStatutorySeverance(
      selectedEmployee.basicSalary,
      hire,
      term,
      terminationType,
      {
        unusedLeaveDays,
        noticeDays,
        deductions,
      }
    );
  }, [selectedEmployee, terminationDateStr, terminationType, unusedLeaveDays, noticeDays, deductions]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);

    try {
      const res = await initiateClearanceProcess(formData);
      if (res.success) {
        setIsOpen(false);
      } else {
        setError(res.message || "Failed to initiate clearance order.");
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
        className="flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg shadow-sm font-semibold text-xs tracking-wide transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>Initiate Exit Clearance (Model TC-01)</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-blue-900 text-white">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-blue-800 rounded-lg">
                  <Award className="w-5 h-5 text-white" />
                </span>
                <div>
                  <h3 className="font-bold text-sm">
                    Initiate Statutory Exit Clearance &amp; Service Certificate (Model TC-01)
                  </h3>
                  <p className="text-[11px] text-blue-200 font-serif">
                    የሥራ ስንብትና ማጣሪያ ትዕዛዝ ሰነድ (አዋጅ ቁጥር 1156/2019 አንቀጽ 39፣ 40ና 45)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-blue-800"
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
                    Exiting Employee (ተሰናባች ሠራተኛ) *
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
                      Hire Date: {selectedEmployee.hireDate.slice(0, 10)} | Salary: {selectedEmployee.basicSalary.toLocaleString()} ETB
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Last Project Site Assignment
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

              {/* Row 2: Termination Date & Reason Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Effective Exit Date (የስንብት ቀን) *
                  </label>
                  <input
                    type="date"
                    name="terminationDate"
                    value={terminationDateStr}
                    onChange={(e) => setTerminationDateStr(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Statutory Exit Category (የስንብት ምክንያት) *
                  </label>
                  <select
                    name="terminationType"
                    value={terminationType}
                    onChange={(e) => setTerminationType(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-medium"
                  >
                    {Object.entries(STATUTORY_TERMINATION_TYPES).map(([key, def]) => (
                      <option key={key} value={key}>
                        {def.nameEn} ({def.nameAm})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 3: Leave Balance & Severance Parameters */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unused Annual Leave (Days) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="90"
                    name="unusedLeaveDays"
                    value={unusedLeaveDays}
                    onChange={(e) => setUnusedLeaveDays(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                  <span className="text-[10px] text-slate-500">Art. 80(2) Encashment</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Notice Pay Days (if applicable)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    name="noticeDays"
                    value={noticeDays}
                    onChange={(e) => setNoticeDays(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                  <span className="text-[10px] text-slate-500">Art. 44 Notice Indemnity</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Authorized Deductions (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    name="deductions"
                    value={deductions}
                    onChange={(e) => setDeductions(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                  <span className="text-[10px] text-slate-500">Loans, unreturned gear</span>
                </div>
              </div>

              {/* LIVE STATUTORY SEVERANCE TELEMETRY PREVIEW */}
              {calculation && (
                <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40 rounded-lg border border-blue-200 dark:border-blue-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-blue-950 dark:text-blue-300 font-bold pb-1 border-b border-blue-200 dark:border-blue-800">
                    <span className="flex items-center gap-1.5">
                      <Scale className="w-4 h-4 text-blue-700" />
                      Statutory Terminal Benefit Calculation (Articles 40 &amp; 80)
                    </span>
                    <span className="font-mono text-[11px]">
                      Tenure: {calculation.tenureYears} yrs, {calculation.tenureMonths} mos
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500 block text-[9px]">Daily Wage:</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {calculation.dailyWage.toFixed(2)} ETB
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[9px]">Severance Entitlement:</span>
                      <span className="font-mono font-bold text-blue-900 dark:text-blue-300">
                        {calculation.severanceDays} Days ({calculation.severancePay.toLocaleString()} ETB)
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[9px]">Unused Leave Pay:</span>
                      <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
                        {calculation.unusedLeavePayout.toLocaleString()} ETB
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[9px]">Net Terminal Pay:</span>
                      <span className="font-mono font-black text-emerald-950 dark:text-emerald-400 text-xs">
                        {calculation.netTerminalPay.toLocaleString()} ETB
                      </span>
                    </div>
                  </div>

                  {calculation.cappedByCeiling && (
                    <div className="p-1.5 bg-amber-100 dark:bg-amber-950/80 rounded text-[10px] text-amber-900 dark:text-amber-200">
                      Art. 40(2) Maximum 12-Month Salary Ceiling Applied.
                    </div>
                  )}
                </div>
              )}

              {/* Row 4: Certificate of Service & Conduct */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Conduct Evaluation (Art. 45 Standard) *
                    </label>
                    <select
                      name="conductGrade"
                      defaultValue="EXCELLENT"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold text-blue-900 dark:text-blue-400"
                    >
                      <option value="EXCELLENT">EXCELLENT / በጣም ከፍተኛ ውጤትና መልካም ስነምግባር</option>
                      <option value="VERY_GOOD">VERY GOOD / ከፍተኛ ውጤትና መልካም ስነምግባር</option>
                      <option value="GOOD">GOOD / አጥጋቢ የሥራ አፈጻጸምና ስነምግባር</option>
                    </select>
                    <span className="text-[10px] text-slate-500">Must not contain derogatory remarks (Art. 45(2))</span>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Duties &amp; Competency Summary (የሥራ ልምድ ማጠቃለያ)
                    </label>
                    <input
                      type="text"
                      name="jobSummary"
                      placeholder="e.g. Concrete structural inspection, material testing, laboratory supervision"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Exit &amp; Handover Administrative Remarks
                  </label>
                  <textarea
                    name="reasonDescription"
                    rows={2}
                    placeholder="Enter operational context, handover transition remarks, or site specific clearances..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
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
                  className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg shadow-sm font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loading ? (
                    <span>Initiating...</span>
                  ) : (
                    <>
                      <Award className="w-4 h-4" />
                      <span>Issue Model TC-01 Order</span>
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

export function DepartmentChecklistModal({
  clearance,
}: {
  clearance: {
    id: string;
    clearanceNo: string;
    employeeName: string;
    siteToolsCleared: boolean;
    siteToolsOfficer?: string | null;
    storeInventoryCleared: boolean;
    storeKeeperOfficer?: string | null;
    fleetTransportCleared: boolean;
    fleetOfficer?: string | null;
    financeSettled: boolean;
    financeOfficer?: string | null;
    itAccessRevoked: boolean;
    itOfficer?: string | null;
    securityPassReturned: boolean;
    securityOfficer?: string | null;
  };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [officerName, setOfficerName] = useState("Authorized Department Officer");

  const handleToggle = async (deptKey: "siteTools" | "store" | "fleet" | "finance" | "it" | "security") => {
    setLoading(true);
    try {
      await toggleDepartmentClearance(clearance.id, deptKey, officerName);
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
        className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 flex items-center gap-1"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
        <span>Handover Checklist</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  6-Department Handover Checklist – {clearance.clearanceNo}
                </h3>
                <p className="text-[11px] text-slate-500">{clearance.employeeName}</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1">
              <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                Signatory Officer Name (የሚያጣራው ኃላፊ ስም)
              </label>
              <input
                type="text"
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                className="w-full px-2.5 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded"
              />
            </div>

            <div className="space-y-2">
              {CLEARANCE_DEPARTMENTS.map((dept) => {
                const isCleared = (clearance as any)[dept.clearedField] as boolean;
                const officer = (clearance as any)[dept.officerField] as string | undefined;
                return (
                  <div
                    key={dept.key}
                    className={`p-3 rounded-lg border flex items-center justify-between ${
                      isCleared
                        ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {dept.nameEn}
                        </span>
                        <span className="text-[10px] font-serif text-slate-500">
                          {dept.nameAm}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5">{dept.descriptionEn}</p>
                      {isCleared && officer && (
                        <div className="text-[10px] font-mono text-emerald-800 dark:text-emerald-300 mt-1">
                          Cleared by: {officer}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleToggle(dept.key as any)}
                      disabled={loading}
                      className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                        isCleared
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                          : "bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {isCleared ? "CLEARED ✓" : "SIGN OFF"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 bg-blue-700 text-white font-semibold rounded-lg shadow-sm"
              >
                Close Checklist
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DisbursePaymentButton({
  clearanceId,
  clearanceNo,
  amount,
}: {
  clearanceId: string;
  clearanceNo: string;
  amount: number;
}) {
  const [loading, setLoading] = useState(false);

  const handleDisburse = async () => {
    if (
      !confirm(
        `Authorize and disburse net terminal benefit of ${amount.toLocaleString()} ETB for clearance ${clearanceNo}?`
      )
    )
      return;

    setLoading(true);
    try {
      await disburseTerminalBenefit(clearanceId, "Finance Controller / Cash Office");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDisburse}
      disabled={loading}
      className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1"
    >
      <DollarSign className="w-3.5 h-3.5" />
      <span>{loading ? "Disbursing..." : "Disburse Pay"}</span>
    </button>
  );
}

export function DeleteClearanceButton({ clearanceId }: { clearanceId: string }) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to permanently delete this clearance record?")) return;
    setLoading(true);
    try {
      await deleteClearanceRecord(clearanceId);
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
